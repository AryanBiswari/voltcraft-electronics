import { Router, type Request } from 'express';
import { env } from '../config/env';
import { pool } from '../db/pool';
import {
  fetchPhonePeTransactionStatus,
  verifyPhonePeCallbackSignature,
} from '../lib/phonepe';
import {
  fetchRazorpayPayment,
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from '../lib/razorpay';
import { AppError } from '../middleware/errorHandler';

const router = Router();

async function processVerifiedOrder(params: {
  gateway: 'PHONEPE' | 'RAZORPAY';
  gatewayOrderId: string;
  verifiedStatus: 'PAYMENT_SUCCESS' | 'PAYMENT_ERROR' | 'PAYMENT_PENDING';
  txnId: string | null;
  responseCode: string | null;
  responseMessage: string | null;
  expectedAmountPaise?: number | null;
  expectedCurrency?: string | null;
  expectedOrderId?: string | null;
  rawAuditPayload: Record<string, unknown>;
}) {
  const client = await pool.connect();
  let finalOrderCode = '';
  let finalPhone = '';
  let finalPaymentStatus = 'PENDING';
  let finalOrderStatus = 'PLACED';
  let alreadyPaid = false;

  try {
    await client.query('BEGIN');

    const orderRes = await client.query<{
      id: string;
      order_code: string;
      customer_phone: string;
      total_amount: string;
      payment_status: string;
      order_status: string;
    }>(
      `SELECT id, order_code, customer_phone, total_amount, payment_status, order_status
       FROM orders
       WHERE paytm_order_id = $1
       FOR UPDATE`,
      [params.gatewayOrderId]
    );

    if (orderRes.rowCount === 0) {
      throw new AppError('Order not found for transaction ID', 404, 'ORDER_NOT_FOUND');
    }

    const order = orderRes.rows[0];
    finalOrderCode = order.order_code;
    finalPhone = order.customer_phone;

    // Bind gateway payment amount, currency, and order ID to the DB order
    if (params.verifiedStatus === 'PAYMENT_SUCCESS') {
      const orderAmountPaise = Math.round(Number(order.total_amount) * 100);
      if (params.expectedOrderId && params.expectedOrderId !== params.gatewayOrderId) {
        throw new AppError('Payment order ID mismatch', 400, 'ORDER_ID_MISMATCH');
      }
      if (params.expectedCurrency && params.expectedCurrency.toUpperCase() !== 'INR') {
        throw new AppError('Unsupported payment currency', 400, 'CURRENCY_MISMATCH');
      }
      if (
        typeof params.expectedAmountPaise === 'number' &&
        params.expectedAmountPaise !== orderAmountPaise
      ) {
        throw new AppError('Payment amount does not match order total', 400, 'AMOUNT_MISMATCH');
      }
    }

    // Log every payment attempt in payments audit table
    await client.query(
      `INSERT INTO payments (
         order_id, gateway, paytm_order_id, paytm_txn_id, amount,
         status, response_code, response_message, raw_response
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb)`,
      [
        order.id,
        params.gateway,
        params.gatewayOrderId,
        params.txnId,
        Number(order.total_amount),
        params.verifiedStatus === 'PAYMENT_SUCCESS'
          ? 'SUCCESS'
          : params.verifiedStatus === 'PAYMENT_PENDING'
            ? 'PENDING'
            : 'FAILURE',
        params.responseCode,
        params.responseMessage,
        JSON.stringify(params.rawAuditPayload),
      ]
    );

    // Idempotency guard: if already PAID, never deduct stock twice
    if (order.payment_status === 'PAID') {
      alreadyPaid = true;
      finalPaymentStatus = order.payment_status;
      finalOrderStatus = order.order_status;
      await client.query('COMMIT');
    } else if (params.verifiedStatus === 'PAYMENT_SUCCESS') {
      // Atomic stock deduction inside DB transaction
      const itemsRes = await client.query<{
        product_id: string;
        product_name_snapshot: string;
        quantity: number;
      }>(
        `SELECT product_id, product_name_snapshot, quantity
         FROM order_items
         WHERE order_id = $1`,
        [order.id]
      );

      let conflictItem: string | null = null;
      for (const item of itemsRes.rows) {
        const updateRes = await client.query(
          `UPDATE products
           SET stock_qty = stock_qty - $1
           WHERE id = $2 AND stock_qty >= $1`,
          [item.quantity, item.product_id]
        );
        if ((updateRes.rowCount ?? 0) === 0) {
          conflictItem = item.product_name_snapshot;
          break;
        }
      }

      if (conflictItem) {
        finalPaymentStatus = 'REFUND_REVIEW';
        finalOrderStatus = 'PLACED';
        const note = `Auto-flagged: ${params.gateway} payment succeeded (${params.txnId || 'N/A'}), but "${conflictItem}" ran out of stock. Manual refund/review required.`;
        await client.query(
          `UPDATE orders
           SET payment_status = 'REFUND_REVIEW',
               paytm_txn_id = COALESCE($1, paytm_txn_id),
               admin_note = $2
           WHERE id = $3`,
          [params.txnId, note, order.id]
        );
      } else {
        finalPaymentStatus = 'PAID';
        finalOrderStatus = 'CONFIRMED';
        await client.query(
          `UPDATE orders
           SET payment_status = 'PAID',
               order_status = 'CONFIRMED',
               paytm_txn_id = COALESCE($1, paytm_txn_id)
           WHERE id = $2`,
          [params.txnId, order.id]
        );
      }
      await client.query('COMMIT');
    } else if (params.verifiedStatus === 'PAYMENT_PENDING') {
      finalPaymentStatus = 'PENDING';
      finalOrderStatus = order.order_status;
      await client.query('COMMIT');
    } else {
      finalPaymentStatus = 'FAILED';
      finalOrderStatus = 'PLACED';
      await client.query(
        `UPDATE orders
         SET payment_status = 'FAILED',
             paytm_txn_id = COALESCE($1, paytm_txn_id)
         WHERE id = $2`,
        [params.txnId, order.id]
      );
      await client.query('COMMIT');
    }

    return {
      orderCode: finalOrderCode,
      phone: finalPhone,
      paymentStatus: finalPaymentStatus,
      orderStatus: finalOrderStatus,
      merchantTransactionId: params.gatewayOrderId,
      txnId: params.txnId,
      alreadyPaid,
    };
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

// POST /api/payments/razorpay/verify — Client checkout handler verification & dev mock
router.post('/razorpay/verify', async (req, res, next) => {
  const isMockRequest = env.RAZORPAY_MOCK && req.body?.mock === true;

  try {
    if (isMockRequest) {
      const razorpayOrderId = String(req.body?.razorpayOrderId || '').trim();
      if (!razorpayOrderId) {
        throw new AppError('Missing razorpayOrderId', 400, 'MISSING_ORDER_ID');
      }
      const mockOutcome = String(req.body?.mockStatus || 'FAILURE').toUpperCase();
      const verifiedStatus =
        mockOutcome === 'SUCCESS' ? 'PAYMENT_SUCCESS' : 'PAYMENT_ERROR';
      const txnId = `pay_mock_upi_${Date.now()}`;

      const result = await processVerifiedOrder({
        gateway: 'RAZORPAY',
        gatewayOrderId: razorpayOrderId,
        verifiedStatus,
        txnId,
        responseCode: verifiedStatus === 'PAYMENT_SUCCESS' ? 'SUCCESS' : 'PAYMENT_FAILED',
        responseMessage:
          verifiedStatus === 'PAYMENT_SUCCESS'
            ? 'UPI Payment Success (Razorpay Mock)'
            : 'UPI Payment Failed (Razorpay Mock)',
        rawAuditPayload: {
          mock: true,
          method: 'upi',
          razorpay_order_id: razorpayOrderId,
          razorpay_payment_id: txnId,
          status: verifiedStatus,
        },
      });

      res.status(200).json({ success: true, data: result });
      return;
    }

    const razorpayOrderId = String(req.body?.razorpay_order_id || '').trim();
    const razorpayPaymentId = String(req.body?.razorpay_payment_id || '').trim();
    const razorpaySignature = String(req.body?.razorpay_signature || '').trim();

    if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature) {
      throw new AppError(
        'Missing Razorpay payment verification parameters',
        400,
        'MISSING_RAZORPAY_PARAMS'
      );
    }

    const isValidSignature = verifyRazorpayPaymentSignature({
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
    });

    if (!isValidSignature) {
      throw new AppError('Invalid Razorpay payment signature', 400, 'INVALID_SIGNATURE');
    }

    // Double-check authoritative payment status directly from Razorpay API
    const payment = await fetchRazorpayPayment(razorpayPaymentId);
    const verifiedStatus =
      payment.status === 'SUCCESS'
        ? 'PAYMENT_SUCCESS'
        : payment.status === 'PENDING'
          ? 'PAYMENT_PENDING'
          : 'PAYMENT_ERROR';

    const result = await processVerifiedOrder({
      gateway: 'RAZORPAY',
      gatewayOrderId: razorpayOrderId,
      verifiedStatus,
      txnId: razorpayPaymentId,
      responseCode: payment.razorpayStatus.toUpperCase(),
      responseMessage: `Razorpay payment ${payment.razorpayStatus}${payment.method ? ` via ${payment.method}` : ''}${payment.vpa ? ` (${payment.vpa})` : ''}`,
      expectedAmountPaise: payment.amountPaise,
      expectedCurrency: payment.currency,
      expectedOrderId: payment.orderId,
      rawAuditPayload: {
        source: 'checkout_verify',
        razorpay_order_id: razorpayOrderId,
        razorpay_payment_id: razorpayPaymentId,
        payment: payment.rawResponse,
      },
    });

    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

// POST /api/payments/razorpay/webhook — Server-to-server Razorpay webhook
router.post('/razorpay/webhook', async (req, res, next) => {
  try {
    const signature = String(req.headers['x-razorpay-signature'] || '');
    const rawBody = (req as Request & { rawBody?: Buffer }).rawBody;

    if (!rawBody || !verifyRazorpayWebhookSignature(rawBody, signature)) {
      throw new AppError('Invalid Razorpay webhook signature', 400, 'INVALID_SIGNATURE');
    }

    const event = String(req.body?.event || '');
    const paymentEntity = req.body?.payload?.payment?.entity as
      | {
          id?: string;
          order_id?: string;
          status?: string;
          amount?: number;
          currency?: string;
          method?: string;
          vpa?: string;
          error_description?: string;
        }
      | undefined;

    if (!paymentEntity?.order_id || !paymentEntity?.id) {
      res.status(200).json({ success: true, ignored: true });
      return;
    }

    if (event !== 'payment.captured' && event !== 'payment.failed') {
      res.status(200).json({ success: true, ignored: true });
      return;
    }

    const verifiedStatus =
      event === 'payment.captured' ? 'PAYMENT_SUCCESS' : 'PAYMENT_ERROR';

    const result = await processVerifiedOrder({
      gateway: 'RAZORPAY',
      gatewayOrderId: paymentEntity.order_id,
      verifiedStatus,
      txnId: paymentEntity.id,
      responseCode: (paymentEntity.status || event).toUpperCase(),
      responseMessage:
        event === 'payment.captured'
          ? `Razorpay webhook captured${paymentEntity.method ? ` via ${paymentEntity.method}` : ''}${paymentEntity.vpa ? ` (${paymentEntity.vpa})` : ''}`
          : paymentEntity.error_description || 'Razorpay webhook payment failed',
      expectedAmountPaise: typeof paymentEntity.amount === 'number' ? paymentEntity.amount : null,
      expectedCurrency: typeof paymentEntity.currency === 'string' ? paymentEntity.currency : null,
      expectedOrderId: paymentEntity.order_id,
      rawAuditPayload: {
        source: 'webhook',
        event,
        paymentEntity,
      },
    });

    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

// POST /api/payments/phonepe/callback — Server-to-server callback & local mock endpoint
router.post('/phonepe/callback', async (req, res, next) => {
  const isMockRequest = env.PHONEPE_MOCK && req.body?.mock === true;

  try {
    if (isMockRequest) {
      const merchantTransactionId = String(req.body?.merchantTransactionId || '').trim();
      if (!merchantTransactionId) {
        throw new AppError('Missing merchantTransactionId', 400, 'MISSING_TXN_ID');
      }
      const mockOutcome = String(req.body?.mockStatus || 'FAILURE').toUpperCase();
      const verifiedStatus =
        mockOutcome === 'SUCCESS' ? 'PAYMENT_SUCCESS' : 'PAYMENT_ERROR';
      const txnId = `T-MOCK-${Date.now()}`;

      const result = await processVerifiedOrder({
        gateway: 'PHONEPE',
        gatewayOrderId: merchantTransactionId,
        verifiedStatus,
        txnId,
        responseCode: verifiedStatus === 'PAYMENT_SUCCESS' ? 'SUCCESS' : 'PAYMENT_ERROR',
        responseMessage:
          verifiedStatus === 'PAYMENT_SUCCESS'
            ? 'Payment Success (PhonePe Mock)'
            : 'Payment Failed (PhonePe Mock)',
        rawAuditPayload: {
          mock: true,
          merchantTransactionId,
          transactionId: txnId,
          status: verifiedStatus,
        },
      });

      res.status(200).json({ success: true, data: result });
      return;
    }

    // Real PhonePe S2S callback: verify X-VERIFY signature, then double-check via Status API
    const base64Response = String(req.body?.response || '');
    const xVerifyHeader = String(req.headers['x-verify'] || '');

    if (!base64Response || !verifyPhonePeCallbackSignature(base64Response, xVerifyHeader)) {
      throw new AppError('Invalid PhonePe callback signature', 400, 'INVALID_SIGNATURE');
    }

    const decoded = JSON.parse(
      Buffer.from(base64Response, 'base64').toString('utf-8')
    ) as { data?: { merchantTransactionId?: string } };
    const merchantTransactionId = decoded?.data?.merchantTransactionId;

    if (!merchantTransactionId) {
      throw new AppError('Missing merchantTransactionId in callback', 400, 'MISSING_TXN_ID');
    }

    const s2s = await fetchPhonePeTransactionStatus(merchantTransactionId);
    const result = await processVerifiedOrder({
      gateway: 'PHONEPE',
      gatewayOrderId: merchantTransactionId,
      verifiedStatus: s2s.resultStatus,
      txnId: s2s.txnId,
      responseCode: s2s.responseCode,
      responseMessage: s2s.responseMessage,
      rawAuditPayload: {
        callbackDecoded: decoded,
        serverToServerStatus: s2s.rawResponse,
      },
    });

    res.status(200).json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
});

// GET /api/payments/phonepe/redirect?merchantTransactionId=...
// Browser return URL from PhonePe hosted payment page
router.get('/phonepe/redirect', async (req, res) => {
  const merchantTransactionId = String(req.query?.merchantTransactionId || '').trim();
  const resultUrl = new URL(`${env.FRONTEND_URL}/order-result`);

  try {
    if (!merchantTransactionId) {
      throw new Error('Missing merchantTransactionId');
    }

    const s2s = await fetchPhonePeTransactionStatus(merchantTransactionId);
    const outcome = await processVerifiedOrder({
      gateway: 'PHONEPE',
      gatewayOrderId: merchantTransactionId,
      verifiedStatus: s2s.resultStatus,
      txnId: s2s.txnId,
      responseCode: s2s.responseCode,
      responseMessage: s2s.responseMessage,
      rawAuditPayload: {
        source: 'redirect_return',
        serverToServerStatus: s2s.rawResponse,
      },
    });

    resultUrl.searchParams.set('orderCode', outcome.orderCode);
    resultUrl.searchParams.set('phone', outcome.phone);
    resultUrl.searchParams.set('status', outcome.paymentStatus);
    if (outcome.txnId) resultUrl.searchParams.set('txnId', outcome.txnId);
  } catch {
    resultUrl.searchParams.set('status', 'FAILED');
  }

  res.redirect(303, resultUrl.toString());
});

export default router;
