import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { env } from '../config/env';
import { pool, query } from '../db/pool';
import { emitRealtimeEvent } from '../lib/realtime';
import {
  ADMIN_COOKIE_NAME,
  type AdminJwtPayload,
  clearAdminAuthCookie,
  requireAdminAuth,
  setAdminAuthCookie,
  signAdminToken,
} from '../middleware/adminAuth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

const adminLoginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many login attempts. Please try again in 15 minutes.',
    },
  },
});

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required').max(100),
});

const createProductSchema = z.object({
  name: z.string().trim().min(2).max(180),
  slug: z.string().trim().min(2).max(200).optional(),
  category: z.string().trim().min(2).max(80),
  brand: z.string().trim().min(1).max(80),
  sku: z.string().trim().min(2).max(60),
  description: z.string().trim().min(5).max(3000),
  specs: z.record(z.string()).default({}),
  price: z.coerce.number().nonnegative(),
  mrp: z.coerce.number().nonnegative(),
  stock_qty: z.coerce.number().int().min(0),
  low_stock_threshold: z.coerce.number().int().min(0).default(5),
  image_url: z
    .string()
    .trim()
    .url('Enter a valid image URL')
    .refine(
      (url) => /^https?:\/\//i.test(url),
      'Image URL must use http:// or https://'
    ),
  image_urls: z
    .array(
      z
        .string()
        .trim()
        .url('Enter a valid image URL')
        .refine(
          (url) => /^https?:\/\//i.test(url),
          'Image URL must use http:// or https://'
        )
    )
    .max(10)
    .default([]),
  is_featured: z.boolean().default(false),
  is_active: z.boolean().default(true),
});

const updateProductSchema = createProductSchema.partial();

const orderStatusSchema = z.object({
  order_status: z.enum([
    'PLACED',
    'CONFIRMED',
    'PACKED',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'CANCELLED',
  ]),
  admin_note: z.string().trim().max(1000).optional().nullable(),
});

const updateServiceSchema = z.object({
  status: z
    .enum([
      'RECEIVED',
      'DIAGNOSING',
      'WAITING_PARTS',
      'REPAIRING',
      'READY',
      'DELIVERED',
      'CANCELLED',
    ])
    .optional(),
  estimated_cost: z.coerce.number().nonnegative().nullable().optional(),
  admin_note: z.string().trim().max(1000).nullable().optional(),
});

const uuidSchema = z.string().uuid('Invalid ID format');

function slugify(text: string): string {
  const base = text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 180);
  return base || `product-${crypto.randomBytes(3).toString('hex')}`;
}

// ============================================================
// Admin Auth
// ============================================================

router.post('/login', adminLoginLimiter, async (req, res, next) => {
  try {
    const { email, password } = loginSchema.parse(req.body);

    const result = await query<{
      id: string;
      email: string;
      name: string;
      password_hash: string;
      role: string;
      is_active: boolean;
    }>(
      `SELECT id, email, name, password_hash, role, is_active
       FROM admins
       WHERE LOWER(email) = LOWER($1)
       LIMIT 1`,
      [email]
    );

    if (result.rowCount === 0) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    const admin = result.rows[0];
    if (!admin.is_active) {
      throw new AppError('Admin account is disabled', 403, 'ADMIN_DISABLED');
    }

    const valid = await bcrypt.compare(password, admin.password_hash);
    if (!valid) {
      throw new AppError('Invalid email or password', 401, 'INVALID_CREDENTIALS');
    }

    await query('UPDATE admins SET last_login_at = NOW() WHERE id = $1', [admin.id]);

    const token = signAdminToken({
      sub: admin.id,
      email: admin.email,
      name: admin.name,
      role: admin.role,
    });
    setAdminAuthCookie(res, token);

    res.status(200).json({
      success: true,
      data: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
        role: admin.role,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (_req, res) => {
  clearAdminAuthCookie(res);
  res.status(200).json({ success: true, message: 'Signed out' });
});

router.get('/me', async (req, res, next) => {
  try {
    const token = req.cookies?.[ADMIN_COOKIE_NAME];
    if (!token) {
      res.status(200).json({ success: true, data: null });
      return;
    }

    let decoded: AdminJwtPayload;
    try {
      decoded = jwt.verify(token, env.adminJwtSecret, {
        algorithms: ['HS256'],
      }) as AdminJwtPayload;
      if (decoded.type !== 'ADMIN' || !decoded.sub) {
        clearAdminAuthCookie(res);
        res.status(200).json({ success: true, data: null });
        return;
      }
    } catch {
      clearAdminAuthCookie(res);
      res.status(200).json({ success: true, data: null });
      return;
    }

    const result = await query<{ id: string; email: string; name: string; role: string }>(
      `SELECT id, email, name, role
       FROM admins
       WHERE id = $1 AND is_active = TRUE
       LIMIT 1`,
      [decoded.sub]
    );
    if (result.rowCount === 0) {
      clearAdminAuthCookie(res);
      res.status(200).json({ success: true, data: null });
      return;
    }
    res.status(200).json({ success: true, data: result.rows[0] });
  } catch (err) {
    next(err);
  }
});

// All routes below require admin authentication
router.use(requireAdminAuth);

// ============================================================
// Dashboard Summary
// ============================================================

router.get('/dashboard', async (_req, res, next) => {
  try {
    const [statsRes, lowStockRes] = await Promise.all([
      query<{
        today_orders: string;
        total_paid_revenue: string;
        low_stock_count: string;
        pending_repairs: string;
      }>(
        `SELECT
           (SELECT COUNT(*) FROM orders WHERE created_at::date = CURRENT_DATE)::text AS today_orders,
           (SELECT COALESCE(SUM(total_amount), 0) FROM orders WHERE payment_status = 'PAID')::text AS total_paid_revenue,
           (SELECT COUNT(*) FROM products WHERE is_active = TRUE AND stock_qty <= low_stock_threshold)::text AS low_stock_count,
           (SELECT COUNT(*) FROM service_bookings WHERE status NOT IN ('DELIVERED', 'CANCELLED'))::text AS pending_repairs`
      ),
      query<{
        id: string;
        name: string;
        sku: string;
        category: string;
        stock_qty: number;
        low_stock_threshold: number;
        price: string;
      }>(
        `SELECT id, name, sku, category, stock_qty, low_stock_threshold, price
         FROM products
         WHERE is_active = TRUE AND stock_qty <= low_stock_threshold
         ORDER BY stock_qty ASC, name ASC
         LIMIT 20`
      ),
    ]);

    const s = statsRes.rows[0];
    res.status(200).json({
      success: true,
      data: {
        stats: {
          today_orders: Number(s.today_orders),
          total_paid_revenue: Number(s.total_paid_revenue),
          low_stock_count: Number(s.low_stock_count),
          pending_repairs: Number(s.pending_repairs),
        },
        low_stock_products: lowStockRes.rows.map((p) => ({
          ...p,
          price: Number(p.price),
        })),
      },
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// Product Image Upload (Base64 Data URL -> /uploads/products/*)
// ============================================================

const ALLOWED_IMAGE_EXT: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/jpg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

router.post('/upload-image', async (req, res, next) => {
  try {
    const schema = z.object({
      dataUrl: z.string().min(20, 'Invalid image data'),
    });
    const { dataUrl } = schema.parse(req.body);

    const match = /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/.exec(dataUrl);
    if (!match) {
      throw new AppError('Please upload a valid JPG, PNG, WebP, or GIF image.', 400, 'INVALID_IMAGE');
    }

    const mime = match[1].toLowerCase();
    const ext = ALLOWED_IMAGE_EXT[mime];
    if (!ext) {
      throw new AppError('Only JPG, PNG, WebP, and GIF images are supported.', 400, 'UNSUPPORTED_IMAGE_TYPE');
    }

    const buffer = Buffer.from(match[2], 'base64');
    if (buffer.length === 0 || buffer.length > MAX_UPLOAD_BYTES) {
      throw new AppError('Image must be smaller than 5 MB.', 400, 'IMAGE_TOO_LARGE');
    }

    const uploadDir = path.resolve(process.cwd(), 'uploads', 'products');
    await fs.mkdir(uploadDir, { recursive: true });

    const filename = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}.${ext}`;
    await fs.writeFile(path.join(uploadDir, filename), buffer);

    const host = req.get('host') || `localhost:${env.PORT}`;
    const url = `${req.protocol}://${host}/uploads/products/${filename}`;

    res.status(201).json({
      success: true,
      data: { url, filename },
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// Products & Stock CRUD
// ============================================================

router.get('/products', async (req, res, next) => {
  try {
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const lowStockOnly = req.query.lowStock === 'true';
    const includeInactive = req.query.includeInactive !== 'false';

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (!includeInactive) {
      conditions.push('is_active = TRUE');
    }
    if (lowStockOnly) {
      conditions.push('stock_qty <= low_stock_threshold');
    }
    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      conditions.push(`(name ILIKE $${idx} OR sku ILIKE $${idx} OR brand ILIKE $${idx} OR category ILIKE $${idx})`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await query<{
      id: string;
      name: string;
      slug: string;
      category: string;
      brand: string;
      sku: string;
      description: string;
      specs: Record<string, string>;
      price: string;
      mrp: string;
      stock_qty: number;
      low_stock_threshold: number;
      image_url: string;
      is_featured: boolean;
      is_active: boolean;
      created_at: string;
      updated_at: string;
    }>(
      `SELECT * FROM products ${where} ORDER BY is_active DESC, stock_qty ASC, updated_at DESC`,
      params
    );

    res.status(200).json({
      success: true,
      data: result.rows.map((p) => ({
        ...p,
        price: Number(p.price),
        mrp: Number(p.mrp),
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.post('/products', async (req, res, next) => {
  try {
    const data = createProductSchema.parse(req.body);
    if (data.mrp < data.price) {
      throw new AppError('MRP must be greater than or equal to selling price', 400, 'INVALID_PRICE');
    }

    const slug = data.slug ? slugify(data.slug) : slugify(data.name);

    const inserted = await query<{
      id: string;
      price: string;
      mrp: string;
      [key: string]: unknown;
    }>(
      `INSERT INTO products (
         name, slug, category, brand, sku, description, specs,
         price, mrp, stock_qty, low_stock_threshold, image_url, image_urls, is_featured, is_active
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9,$10,$11,$12,$13::jsonb,$14,$15)
       RETURNING *`,
      [
        data.name,
        slug,
        data.category,
        data.brand,
        data.sku,
        data.description,
        JSON.stringify(data.specs),
        data.price,
        data.mrp,
        data.stock_qty,
        data.low_stock_threshold,
        data.image_url,
        JSON.stringify(data.image_urls),
        data.is_featured,
        data.is_active,
      ]
    );

    const row = inserted.rows[0];
    emitRealtimeEvent('product_updated', { action: 'created', id: String(row.id) });
    res.status(201).json({
      success: true,
      data: { ...row, price: Number(row.price), mrp: Number(row.mrp) },
    });
  } catch (err: unknown) {
    const pgErr = err as { code?: string };
    if (pgErr?.code === '23505') {
      next(new AppError('A product with this slug or SKU already exists', 409, 'DUPLICATE_PRODUCT'));
      return;
    }
    next(err);
  }
});

router.patch('/products/:id', async (req, res, next) => {
  try {
    const id = uuidSchema.parse(req.params.id);
    const data = updateProductSchema.parse(req.body);

    const updates: string[] = [];
    const params: unknown[] = [];

    const addField = (col: string, val: unknown, cast = '') => {
      params.push(val);
      updates.push(`${col} = $${params.length}${cast}`);
    };

    if (data.name !== undefined) addField('name', data.name);
    if (data.slug !== undefined) addField('slug', slugify(data.slug));
    if (data.category !== undefined) addField('category', data.category);
    if (data.brand !== undefined) addField('brand', data.brand);
    if (data.sku !== undefined) addField('sku', data.sku);
    if (data.description !== undefined) addField('description', data.description);
    if (data.specs !== undefined) addField('specs', JSON.stringify(data.specs), '::jsonb');
    if (data.price !== undefined) addField('price', data.price);
    if (data.mrp !== undefined) addField('mrp', data.mrp);
    if (data.stock_qty !== undefined) addField('stock_qty', data.stock_qty);
    if (data.low_stock_threshold !== undefined) addField('low_stock_threshold', data.low_stock_threshold);
    if (data.image_url !== undefined) addField('image_url', data.image_url);
    if (data.image_urls !== undefined) addField('image_urls', JSON.stringify(data.image_urls), '::jsonb');
    if (data.is_featured !== undefined) addField('is_featured', data.is_featured);
    if (data.is_active !== undefined) addField('is_active', data.is_active);

    if (updates.length === 0) {
      throw new AppError('No fields provided to update', 400, 'EMPTY_UPDATE');
    }

    params.push(id);
    const updated = await query<{
      price: string;
      mrp: string;
      [key: string]: unknown;
    }>(
      `UPDATE products SET ${updates.join(', ')} WHERE id = $${params.length} RETURNING *`,
      params
    );

    if (updated.rowCount === 0) {
      throw new AppError('Product not found', 404, 'PRODUCT_NOT_FOUND');
    }

    const row = updated.rows[0];
    emitRealtimeEvent('product_updated', { action: 'updated', id });
    res.status(200).json({
      success: true,
      data: { ...row, price: Number(row.price), mrp: Number(row.mrp) },
    });
  } catch (err: unknown) {
    const pgErr = err as { code?: string };
    if (pgErr?.code === '23505') {
      next(new AppError('Duplicate slug or SKU', 409, 'DUPLICATE_PRODUCT'));
      return;
    }
    if (pgErr?.code === '23514') {
      next(new AppError('Check constraint failed (e.g. MRP must be >= price and stock >= 0)', 400, 'INVALID_VALUES'));
      return;
    }
    next(err);
  }
});

// Soft-delete: sets is_active = false
router.delete('/products/:id', async (req, res, next) => {
  try {
    const id = uuidSchema.parse(req.params.id);
    const result = await query(
      `UPDATE products SET is_active = FALSE WHERE id = $1 RETURNING id`,
      [id]
    );
    if (result.rowCount === 0) {
      throw new AppError('Product not found', 404, 'PRODUCT_NOT_FOUND');
    }
    emitRealtimeEvent('product_updated', { action: 'deleted', id });
    res.status(200).json({
      success: true,
      message: 'Product deactivated (soft-deleted)',
    });
  } catch (err) {
    next(err);
  }
});

// ============================================================
// Orders Management
// ============================================================

router.get('/orders', async (req, res, next) => {
  try {
    const orderStatus = typeof req.query.orderStatus === 'string' ? req.query.orderStatus.trim() : '';
    const paymentStatus = typeof req.query.paymentStatus === 'string' ? req.query.paymentStatus.trim() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (orderStatus && orderStatus !== 'ALL') {
      params.push(orderStatus);
      conditions.push(`o.order_status = $${params.length}`);
    }
    if (paymentStatus && paymentStatus !== 'ALL') {
      params.push(paymentStatus);
      conditions.push(`o.payment_status = $${params.length}`);
    }
    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      conditions.push(
        `(o.order_code ILIKE $${idx} OR o.customer_name ILIKE $${idx} OR o.customer_phone ILIKE $${idx})`
      );
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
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
      item_count: string;
    }>(
      `SELECT o.*,
              (SELECT COALESCE(SUM(oi.quantity), 0) FROM order_items oi WHERE oi.order_id = o.id)::text AS item_count
       FROM orders o
       ${where}
       ORDER BY o.created_at DESC
       LIMIT 100`,
      params
    );

    res.status(200).json({
      success: true,
      data: ordersRes.rows.map((o) => ({
        ...o,
        subtotal: Number(o.subtotal),
        delivery_fee: Number(o.delivery_fee),
        total_amount: Number(o.total_amount),
        item_count: Number(o.item_count),
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/orders/:id/status', async (req, res, next) => {
  const client = await pool.connect();
  try {
    const id = uuidSchema.parse(req.params.id);
    const data = orderStatusSchema.parse(req.body);

    await client.query('BEGIN');

    const prevRes = await client.query<{
      order_status: string;
      payment_status: string;
    }>(
      'SELECT order_status, payment_status FROM orders WHERE id = $1 FOR UPDATE',
      [id]
    );

    if (prevRes.rowCount === 0) {
      throw new AppError('Order not found', 404, 'ORDER_NOT_FOUND');
    }

    const prev = prevRes.rows[0];

    const updated = await client.query(
      `UPDATE orders
       SET order_status = $1,
           admin_note = COALESCE($2, admin_note)
       WHERE id = $3
       RETURNING id, order_code, order_status, payment_status, admin_note, updated_at`,
      [data.order_status, data.admin_note ?? null, id]
    );

    // Restore inventory when cancelling a PAID order for the first time
    if (
      prev.payment_status === 'PAID' &&
      prev.order_status !== 'CANCELLED' &&
      data.order_status === 'CANCELLED'
    ) {
      const itemsRes = await client.query<{ product_id: string; quantity: number }>(
        'SELECT product_id, quantity FROM order_items WHERE order_id = $1',
        [id]
      );
      for (const item of itemsRes.rows) {
        await client.query(
          'UPDATE products SET stock_qty = stock_qty + $1 WHERE id = $2',
          [item.quantity, item.product_id]
        );
      }
    }

    await client.query('COMMIT');

    emitRealtimeEvent('order_updated');
    res.status(200).json({ success: true, data: updated.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    next(err);
  } finally {
    client.release();
  }
});

// ============================================================
// Service Bookings Management
// ============================================================

router.get('/services', async (req, res, next) => {
  try {
    const status = typeof req.query.status === 'string' ? req.query.status.trim() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';

    const conditions: string[] = [];
    const params: unknown[] = [];

    if (status && status !== 'ALL') {
      params.push(status);
      conditions.push(`status = $${params.length}`);
    }
    if (search) {
      params.push(`%${search}%`);
      const idx = params.length;
      conditions.push(
        `(ticket_code ILIKE $${idx} OR customer_name ILIKE $${idx} OR customer_phone ILIKE $${idx} OR brand_model ILIKE $${idx})`
      );
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const result = await query<{
      estimated_cost: string | null;
      [key: string]: unknown;
    }>(
      `SELECT * FROM service_bookings ${where} ORDER BY created_at DESC LIMIT 100`,
      params
    );

    res.status(200).json({
      success: true,
      data: result.rows.map((r) => ({
        ...r,
        estimated_cost: r.estimated_cost !== null ? Number(r.estimated_cost) : null,
      })),
    });
  } catch (err) {
    next(err);
  }
});

router.patch('/services/:id', async (req, res, next) => {
  try {
    const id = uuidSchema.parse(req.params.id);
    const data = updateServiceSchema.parse(req.body);

    const updates: string[] = [];
    const params: unknown[] = [];

    if (data.status !== undefined) {
      params.push(data.status);
      updates.push(`status = $${params.length}`);
    }
    if (data.estimated_cost !== undefined) {
      params.push(data.estimated_cost);
      updates.push(`estimated_cost = $${params.length}`);
    }
    if (data.admin_note !== undefined) {
      params.push(data.admin_note);
      updates.push(`admin_note = $${params.length}`);
    }

    if (updates.length === 0) {
      throw new AppError('No fields provided to update', 400, 'EMPTY_UPDATE');
    }

    params.push(id);
    const updated = await query<{
      estimated_cost: string | null;
      [key: string]: unknown;
    }>(
      `UPDATE service_bookings SET ${updates.join(', ')} WHERE id = $${params.length} RETURNING *`,
      params
    );

    if (updated.rowCount === 0) {
      throw new AppError('Repair ticket not found', 404, 'TICKET_NOT_FOUND');
    }

    const row = updated.rows[0];
    emitRealtimeEvent('repair_updated', {
      ticket_code: String(row.ticket_code ?? ''),
    });
    res.status(200).json({
      success: true,
      data: {
        ...row,
        estimated_cost: row.estimated_cost !== null ? Number(row.estimated_cost) : null,
      },
    });
  } catch (err) {
    next(err);
  }
});

export default router;
