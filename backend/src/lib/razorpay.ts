import crypto from 'crypto';
import https from 'https';
import { env } from '../config/env';

export interface CreateRazorpayOrderResult {
  mode: 'MOCK' | 'RAZORPAY';
  keyId: string;
  razorpayOrderId: string;
  amountPaise: number;
  currency: 'INR';
  rawResponse: Record<string, unknown>;
}

export interface RazorpayPaymentStatusResult {
  status: 'SUCCESS' | 'FAILED' | 'PENDING';
  razorpayStatus: string;
  orderId: string | null;
  currency: string | null;
  method: string | null;
  vpa: string | null;
  amountPaise: number | null;
  rawResponse: Record<string, unknown>;
}

function razorpayRequest(options: {
  path: string;
  method: 'GET' | 'POST';
  body?: string;
}): Promise<Record<string, unknown>> {
  const auth = Buffer.from(`${env.RAZORPAY_KEY_ID}:${env.RAZORPAY_KEY_SECRET}`).toString('base64');

  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        hostname: 'api.razorpay.com',
        port: 443,
        path: options.path,
        method: options.method,
        headers: {
          Authorization: `Basic ${auth}`,
          'Content-Type': 'application/json',
          ...(options.body ? { 'Content-Length': String(Buffer.byteLength(options.body)) } : {}),
        },
        timeout: 15000,
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          try {
            const parsed = JSON.parse(data) as Record<string, unknown>;
            const statusCode = res.statusCode ?? 500;
            if (statusCode >= 400) {
              const errObj = parsed.error as { description?: string } | undefined;
              reject(new Error(errObj?.description || `Razorpay API error (${statusCode})`));
              return;
            }
            resolve(parsed);
          } catch {
            reject(new Error(`Invalid JSON from Razorpay API: ${data.slice(0, 200)}`));
          }
        });
      }
    );

    req.on('timeout', () => {
      req.destroy(new Error('Razorpay API request timed out'));
    });
    req.on('error', reject);
    if (options.body) req.write(options.body);
    req.end();
  });
}

export async function createRazorpayOrder(params: {
  orderCode: string;
  amount: number;
  customerPhone: string;
  customerName: string;
}): Promise<CreateRazorpayOrderResult> {
  const amountPaise = Math.round(params.amount * 100);

  if (env.RAZORPAY_MOCK) {
    const mockOrderId = `order_mock_${crypto.randomBytes(6).toString('hex')}`;
    return {
      mode: 'MOCK',
      keyId: env.RAZORPAY_KEY_ID || 'rzp_test_mock_key',
      razorpayOrderId: mockOrderId,
      amountPaise,
      currency: 'INR',
      rawResponse: {
        mock: true,
        id: mockOrderId,
        entity: 'order',
        amount: amountPaise,
        currency: 'INR',
        receipt: params.orderCode,
        status: 'created',
      },
    };
  }

  if (!env.RAZORPAY_KEY_ID || !env.RAZORPAY_KEY_SECRET) {
    throw new Error(
      'RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET must be configured when RAZORPAY_MOCK=false'
    );
  }

  const body = JSON.stringify({
    amount: amountPaise,
    currency: 'INR',
    receipt: params.orderCode.slice(0, 40),
    notes: {
      order_code: params.orderCode,
      customer_phone: params.customerPhone,
      customer_name: params.customerName,
    },
  });

  const rawResponse = await razorpayRequest({
    path: '/v1/orders',
    method: 'POST',
    body,
  });

  const razorpayOrderId = typeof rawResponse.id === 'string' ? rawResponse.id : '';
  if (!razorpayOrderId) {
    throw new Error('Razorpay failed to create an order ID');
  }

  return {
    mode: 'RAZORPAY',
    keyId: env.RAZORPAY_KEY_ID,
    razorpayOrderId,
    amountPaise,
    currency: 'INR',
    rawResponse,
  };
}

function safeHexEqual(expected: string, received: string): boolean {
  const a = Buffer.from(expected, 'utf-8');
  const b = Buffer.from(received, 'utf-8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function verifyRazorpayPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): boolean {
  if (!env.RAZORPAY_KEY_SECRET || !params.razorpaySignature) return false;
  const expected = crypto
    .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
    .update(`${params.razorpayOrderId}|${params.razorpayPaymentId}`)
    .digest('hex');
  return safeHexEqual(expected, params.razorpaySignature);
}

export function verifyRazorpayWebhookSignature(
  rawBody: string | Buffer,
  receivedSignature: string
): boolean {
  if (!env.RAZORPAY_WEBHOOK_SECRET || !receivedSignature) return false;
  const expected = crypto
    .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest('hex');
  return safeHexEqual(expected, receivedSignature);
}

export async function fetchRazorpayPayment(
  razorpayPaymentId: string
): Promise<RazorpayPaymentStatusResult> {
  const rawResponse = await razorpayRequest({
    path: `/v1/payments/${encodeURIComponent(razorpayPaymentId)}`,
    method: 'GET',
  });

  const razorpayStatus =
    typeof rawResponse.status === 'string' ? rawResponse.status.toLowerCase() : 'failed';

  let status: RazorpayPaymentStatusResult['status'] = 'FAILED';
  if (razorpayStatus === 'captured') {
    status = 'SUCCESS';
  } else if (razorpayStatus === 'authorized' || razorpayStatus === 'created') {
    status = 'PENDING';
  }

  return {
    status,
    razorpayStatus,
    orderId: typeof rawResponse.order_id === 'string' ? rawResponse.order_id : null,
    currency: typeof rawResponse.currency === 'string' ? rawResponse.currency.toUpperCase() : null,
    method: typeof rawResponse.method === 'string' ? rawResponse.method : null,
    vpa: typeof rawResponse.vpa === 'string' ? rawResponse.vpa : null,
    amountPaise: typeof rawResponse.amount === 'number' ? rawResponse.amount : null,
    rawResponse,
  };
}
