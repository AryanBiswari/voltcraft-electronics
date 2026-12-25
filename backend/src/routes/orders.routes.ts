import crypto from 'crypto';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { env } from '../config/env';
import { pool, query } from '../db/pool';
import { createRazorpayOrder } from '../lib/razorpay';
import { requireUserAuth } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

const trackLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many order tracking requests. Please try again shortly.',
    },
  },
});

const phoneSchema = z
  .string()
  .trim()
  .transform((v) => v.replace(/\D/g, ''))
  .refine((v) => /^[6-9]\d{9}$/.test(v), {
    message: 'Enter a valid 10-digit Indian mobile number',
  });

const checkoutSchema = z.object({
  customer_name: z.string().trim().min(2, 'Full name is required').max(120),
  customer_phone: phoneSchema,
  customer_email: z
    .string()
    .trim()
    .email('Enter a valid email address')
    .optional()
    .or(z.literal('')),
  address_line: z
    .string()
    .trim()
    .min(8, 'Enter a complete delivery address')
    .max(400),
  city: z.string().trim().min(2).max(80).default('New Delhi'),
  pincode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter a valid 6-digit pincode'),
  items: z
    .array(
      z.object({
        productId: z.string().uuid('Invalid product ID'),
        quantity: z.number().int().min(1).max(20),
      })
    )
    .min(1, 'Cart cannot be empty')
    .max(30),
});

const trackOrderSchema = z.object({
  orderCode: z
    .string()
    .trim()
    .min(4, 'Enter a valid order code')
    .max(32)
    .transform((v) => v.toUpperCase()),
  phone: phoneSchema,
});

function generateOrderCode(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomInt(1000, 10000);
  return `ORD-${year}-${suffix}`;
}

// GET /api/orders/delivery-config — Public delivery fee & allowed pincodes
router.get('/delivery-config', (_req, res) => {
  res.status(200).json({
    success: true,
    data: {
      allowedPincodes: env.allowedPincodes,
      deliveryFee: env.DELIVERY_FEE,
      freeDeliveryThreshold: env.FREE_DELIVERY_THRESHOLD,
      razorpayMode: env.RAZORPAY_MOCK ? 'MOCK' : 'RAZORPAY',
    },
  });
});

// POST /api/orders/checkout — Protected by customer login (Amazon-style gate)
router.post('/checkout', requireUserAuth, async (req, res, next) => {
  const client = await pool.connect();
  try {
    const data = checkoutSchema.parse(req.body);

    // 1. Validate local pincode
    if (!env.allowedPincodes.includes(data.pincode)) {
      throw new AppError(
        `Sorry, home delivery is currently unavailable for pincode ${data.pincode}. Eligible local pincodes: ${env.allowedPincodes.join(', ')}.`,
        400,
        'PINCODE_NOT_SERVICEABLE'
      );
    }

    const qtyMap = new Map<string, number>();
    for (const item of data.items) {
      const nextQty = (qtyMap.get(item.productId) ?? 0) + item.quantity;
      if (nextQty > 20) {
        throw new AppError(
          'Maximum 20 units allowed per product per order.',
          400,
          'QUANTITY_LIMIT_EXCEEDED'
        );
      }
      qtyMap.set(item.productId, nextQty);
    }
    const productIds = Array.from(qtyMap.keys());

    await client.query('BEGIN');

    // 2. Fetch authoritative prices & stock from PostgreSQL (NEVER trust client prices)
    const productsResult = await client.query<{
      id: string;
      name: string;
      price: string;
      stock_qty: number;
      is_active: boolean;
    }>(
      `SELECT id, name, price, stock_qty, is_active
       FROM products
       WHERE id = ANY($1::uuid[])
       FOR SHARE`,
      [productIds]
    );

    if (productsResult.rows.length !== productIds.length) {
      throw new AppError('One or more products in your cart no longer exist.', 400, 'INVALID_PRODUCT');
    }

    let subtotal = 0;
    const orderItemsToInsert: {
      productId: string;
      name: string;
      unitPrice: number;
      quantity: number;
      lineTotal: number;
    }[] = [];

    for (const product of productsResult.rows) {
      const requestedQty = qtyMap.get(product.id) ?? 0;
      if (!product.is_active) {
        throw new AppError(`"${product.name}" is no longer available.`, 400, 'PRODUCT_INACTIVE');
      }
      if (product.stock_qty < requestedQty) {
        throw new AppError(
          `Insufficient stock for "${product.name}". Only ${product.stock_qty} available.`,
          409,
          'INSUFFICIENT_STOCK'
        );
      }

      const unitPrice = Number(product.price);
      const lineTotal = Number((unitPrice * requestedQty).toFixed(2));
      subtotal += lineTotal;

      orderItemsToInsert.push({
        productId: product.id,
        name: product.name,
        unitPrice,
        quantity: requestedQty,
        lineTotal,
      });
    }

    subtotal = Number(subtotal.toFixed(2));
    const deliveryFee = subtotal >= env.FREE_DELIVERY_THRESHOLD ? 0 : env.DELIVERY_FEE;
    const totalAmount = Number((subtotal + deliveryFee).toFixed(2));

    // 3. Create PENDING order with collision-safe order_code
    let createdOrder: { id: string; order_code: string } | null = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      const orderCode = generateOrderCode();
      try {
        const orderRes = await client.query<{ id: string; order_code: string }>(
          `INSERT INTO orders (
             order_code, customer_name, customer_phone, customer_email,
             address_line, city, pincode, subtotal, delivery_fee, total_amount,
             payment_status, order_status
           )
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,'PENDING','PLACED')
           RETURNING id, order_code`,
          [
            orderCode,
            data.customer_name,
            req.user!.phone,
            data.customer_email || null,
            data.address_line,
            data.city,
            data.pincode,
            subtotal,
            deliveryFee,
            totalAmount,
          ]
        );
        createdOrder = orderRes.rows[0];
        break;
      } catch (err: unknown) {
        const pgErr = err as { code?: string };
        if (pgErr?.code === '23505' && attempt < 4) {
          continue;
        }
        throw err;
      }
    }

    if (!createdOrder) {
      throw new AppError('Could not create order code. Please try again.', 500, 'ORDER_CODE_ERROR');
    }

    // 4. Insert order_items snapshot
    for (const item of orderItemsToInsert) {
      await client.query(
        `INSERT INTO order_items (
           order_id, product_id, product_name_snapshot, unit_price_snapshot, quantity, line_total
         )
         VALUES ($1,$2,$3,$4,$5,$6)`,
        [createdOrder.id, item.productId, item.name, item.unitPrice, item.quantity, item.lineTotal]
      );
    }

    await client.query('COMMIT');

    // 5. Create Razorpay Order (supports UPI Intent/Collect/QR, Cards, NetBanking)
    const razorpay = await createRazorpayOrder({
      orderCode: createdOrder.order_code,
      amount: totalAmount,
      customerPhone: data.customer_phone,
      customerName: data.customer_name,
    });

    // Store Razorpay order ID in existing orders.paytm_order_id column for seamless compatibility
    await query(
      `UPDATE orders SET paytm_order_id = $1 WHERE id = $2`,
      [razorpay.razorpayOrderId, createdOrder.id]
    );

    // 6. Log INITIATED payment attempt
    await query(
      `INSERT INTO payments (
         order_id, gateway, paytm_order_id, amount, status, response_message, raw_response
       )
       VALUES ($1,'RAZORPAY',$2,$3,'INITIATED','Razorpay order created',$4::jsonb)`,
      [
        createdOrder.id,
        razorpay.razorpayOrderId,
        totalAmount,
        JSON.stringify(razorpay.rawResponse),
      ]
    );

    res.status(201).json({
      success: true,
      data: {
        orderId: createdOrder.id,
        orderCode: createdOrder.order_code,
        razorpayOrderId: razorpay.razorpayOrderId,
        subtotal,
        deliveryFee,
        totalAmount,
        customerName: data.customer_name,
        customerEmail: data.customer_email || undefined,
        customerPhone: data.customer_phone,
        razorpay: {
          mode: razorpay.mode,
          keyId: razorpay.keyId,
          orderId: razorpay.razorpayOrderId,
          amountPaise: razorpay.amountPaise,
          currency: razorpay.currency,
        },
      },
    });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    next(err);
  } finally {
    client.release();
  }
});

// GET /api/orders/my-orders — All past orders for the logged-in user (irrespective of status)
router.get('/my-orders', requireUserAuth, async (req, res, next) => {
  try {
    const userPhone = req.user?.phone?.replace(/\D/g, '') ?? '';
    if (!userPhone) {
      throw new AppError('Unable to determine user mobile number.', 400, 'INVALID_USER');
    }

    const ordersRes = await query<{
      id: string;
      order_code: string;
      customer_name: string;
      customer_phone: string;
      address_line: string;
      city: string;
      pincode: string;
      subtotal: string;
      delivery_fee: string;
      total_amount: string;
      payment_status: string;
      order_status: string;
      paytm_order_id: string | null;
      paytm_txn_id: string | null;
      admin_note: string | null;
      created_at: string;
      updated_at: string;
    }>(
      `SELECT id, order_code, customer_name, customer_phone, address_line, city, pincode,
              subtotal, delivery_fee, total_amount, payment_status, order_status,
              paytm_order_id, paytm_txn_id, admin_note, created_at, updated_at
       FROM orders
       WHERE customer_phone = $1
       ORDER BY created_at DESC`,
      [userPhone]
    );

    const orderIds = ordersRes.rows.map((o) => o.id);
    const itemsByOrderId = new Map<
      string,
      {
        product_id: string;
        name: string;
        unit_price: number;
        quantity: number;
        line_total: number;
      }[]
    >();

    if (orderIds.length > 0) {
      const itemsRes = await query<{
        order_id: string;
        product_id: string;
        product_name_snapshot: string;
        unit_price_snapshot: string;
        quantity: number;
        line_total: string;
      }>(
        `SELECT order_id, product_id, product_name_snapshot, unit_price_snapshot, quantity, line_total
         FROM order_items
         WHERE order_id = ANY($1::uuid[])`,
        [orderIds]
      );

      for (const item of itemsRes.rows) {
        const list = itemsByOrderId.get(item.order_id) ?? [];
        list.push({
          product_id: item.product_id,
          name: item.product_name_snapshot,
          unit_price: Number(item.unit_price_snapshot),
          quantity: item.quantity,
          line_total: Number(item.line_total),
        });
        itemsByOrderId.set(item.order_id, list);
      }
    }

    const orders = ordersRes.rows.map((order) => ({
      order_code: order.order_code,
      customer_name: order.customer_name,
      customer_phone: order.customer_phone,
      address_line: order.address_line,
      city: order.city,
      pincode: order.pincode,
      subtotal: Number(order.subtotal),
      delivery_fee: Number(order.delivery_fee),
      total_amount: Number(order.total_amount),
      payment_status: order.payment_status,
      order_status: order.order_status,
      paytm_order_id: order.paytm_order_id,
      paytm_txn_id: order.paytm_txn_id,
      admin_note: order.admin_note,
      created_at: order.created_at,
      updated_at: order.updated_at,
      items: itemsByOrderId.get(order.id) ?? [],
    }));

    res.status(200).json({
      success: true,
      data: orders,
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/orders/track?orderCode=...&phone=... (rate-limited)
router.get('/track', trackLimiter, async (req, res, next) => {
  try {
    const { orderCode, phone } = trackOrderSchema.parse(req.query);

    const orderRes = await query<{
      id: string;
      order_code: string;
      customer_name: string;
      customer_phone: string;
      address_line: string;
      city: string;
      pincode: string;
      subtotal: string;
      delivery_fee: string;
      total_amount: string;
      payment_status: string;
      order_status: string;
      paytm_order_id: string | null;
      paytm_txn_id: string | null;
      admin_note: string | null;
      created_at: string;
      updated_at: string;
    }>(
      `SELECT id, order_code, customer_name, customer_phone, address_line, city, pincode,
              subtotal, delivery_fee, total_amount, payment_status, order_status,
              paytm_order_id, paytm_txn_id, admin_note, created_at, updated_at
       FROM orders
       WHERE UPPER(order_code) = $1 AND customer_phone = $2
       LIMIT 1`,
      [orderCode, phone]
    );

    if (orderRes.rowCount === 0) {
      throw new AppError(
        'No order found matching that order code and mobile number.',
        404,
        'ORDER_NOT_FOUND'
      );
    }

    const order = orderRes.rows[0];
    const itemsRes = await query<{
      product_id: string;
      product_name_snapshot: string;
      unit_price_snapshot: string;
      quantity: number;
      line_total: string;
    }>(
      `SELECT product_id, product_name_snapshot, unit_price_snapshot, quantity, line_total
       FROM order_items
       WHERE order_id = $1`,
      [order.id]
    );

    res.status(200).json({
      success: true,
      data: {
        order_code: order.order_code,
        customer_name: order.customer_name,
        customer_phone: order.customer_phone,
        address_line: order.address_line,
        city: order.city,
        pincode: order.pincode,
        subtotal: Number(order.subtotal),
        delivery_fee: Number(order.delivery_fee),
        total_amount: Number(order.total_amount),
        payment_status: order.payment_status,
        order_status: order.order_status,
        paytm_order_id: order.paytm_order_id,
        paytm_txn_id: order.paytm_txn_id,
        admin_note: order.admin_note,
        created_at: order.created_at,
        updated_at: order.updated_at,
        items: itemsRes.rows.map((item) => ({
          product_id: item.product_id,
          name: item.product_name_snapshot,
          unit_price: Number(item.unit_price_snapshot),
          quantity: item.quantity,
          line_total: Number(item.line_total),
        })),
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
