import crypto from 'crypto';
import https from 'https';
import { env } from '../config/env';

export interface InitiatePhonePeResult {
  mode: 'MOCK' | 'PHONEPE';
  merchantTransactionId: string;
  redirectUrl: string | null;
  rawResponse: Record<string, unknown>;
}

export interface PhonePeStatusResult {
  resultStatus: 'PAYMENT_SUCCESS' | 'PAYMENT_ERROR' | 'PAYMENT_PENDING';
  txnId: string | null;
  responseCode: string | null;
  responseMessage: string | null;
  amountPaise: number | null;
  rawResponse: Record<string, unknown>;
}

function getPhonePeConfig() {
  const isProd = env.PHONEPE_ENV === 'production';
  return {
    hostname: isProd ? 'api.phonepe.com' : 'api-preprod.phonepe.com',
    basePath: isProd ? '/apis/hermes' : '/apis/pg-sandbox',
  };
}

function sha256Hex(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

export function buildXVerify(data: string): string {
  return `${sha256Hex(data + env.PHONEPE_SALT_KEY)}###${env.PHONEPE_SALT_INDEX}`;
}

function httpsRequestJson(options: {
  hostname: string;
  path: string;
  method: 'GET' | 'POST';
  headers: Record<string, string>;
  body?: string;
}): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        hostname: options.hostname,
        port: 443,
        path: options.path,
        method: options.method,
        headers: options.headers,
        timeout: 15000,
      },
      (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => {
          try {
            resolve(JSON.parse(data) as Record<string, unknown>);
          } catch {
            reject(new Error(`Invalid JSON from PhonePe API: ${data.slice(0, 200)}`));
          }
        });
      }
    );

    req.on('timeout', () => {
      req.destroy(new Error('PhonePe API request timed out'));
    });
    req.on('error', reject);
    if (options.body) req.write(options.body);
    req.end();
  });
}

export async function initiatePhonePePayment(params: {
  merchantTransactionId: string;
  amount: number;
  customerId: string;
  customerPhone: string;
  redirectUrl: string;
}): Promise<InitiatePhonePeResult> {
  if (env.PHONEPE_MOCK) {
    return {
      mode: 'MOCK',
      merchantTransactionId: params.merchantTransactionId,
      redirectUrl: null,
      rawResponse: {
        mock: true,
        success: true,
        code: 'PAYMENT_INITIATED',
        message: 'Mock PhonePe payment initiated',
        merchantTransactionId: params.merchantTransactionId,
      },
    };
  }

  if (!env.PHONEPE_MERCHANT_ID || !env.PHONEPE_SALT_KEY) {
    throw new Error(
      'PHONEPE_MERCHANT_ID and PHONEPE_SALT_KEY must be configured when PHONEPE_MOCK=false'
    );
  }

  const { hostname, basePath } = getPhonePeConfig();
  const payloadObj = {
    merchantId: env.PHONEPE_MERCHANT_ID,
    merchantTransactionId: params.merchantTransactionId,
    merchantUserId: params.customerId.slice(0, 36),
    amount: Math.round(params.amount * 100), // paise
    redirectUrl: params.redirectUrl,
    redirectMode: 'REDIRECT',
    callbackUrl: env.PHONEPE_CALLBACK_URL,
    mobileNumber: params.customerPhone,
    paymentInstrument: {
      type: 'PAY_PAGE',
    },
  };

  const base64Payload = Buffer.from(JSON.stringify(payloadObj)).toString('base64');
  const xVerify = buildXVerify(`${base64Payload}/pg/v1/pay`);
  const body = JSON.stringify({ request: base64Payload });

  const rawResponse = await httpsRequestJson({
    hostname,
    path: `${basePath}/pg/v1/pay`,
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-VERIFY': xVerify,
      'Content-Length': String(Buffer.byteLength(body)),
    },
    body,
  });

  const data = rawResponse.data as
    | { instrumentResponse?: { redirectInfo?: { url?: string } } }
    | undefined;
  const redirectUrl = data?.instrumentResponse?.redirectInfo?.url;

  if (!rawResponse.success || !redirectUrl) {
    const message =
      typeof rawResponse.message === 'string'
        ? rawResponse.message
        : 'PhonePe failed to initiate payment';
    throw new Error(message);
  }

  return {
    mode: 'PHONEPE',
    merchantTransactionId: params.merchantTransactionId,
    redirectUrl,
    rawResponse,
  };
}

export function verifyPhonePeCallbackSignature(
  base64Response: string,
  receivedXVerify: string
): boolean {
  if (env.PHONEPE_MOCK) return true;
  if (!env.PHONEPE_SALT_KEY || !receivedXVerify) return false;
  const expected = buildXVerify(base64Response);
  const a = Buffer.from(expected, 'utf-8');
  const b = Buffer.from(receivedXVerify, 'utf-8');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export async function fetchPhonePeTransactionStatus(
  merchantTransactionId: string
): Promise<PhonePeStatusResult> {
  const { hostname, basePath } = getPhonePeConfig();
  const statusEndpoint = `/pg/v1/status/${encodeURIComponent(env.PHONEPE_MERCHANT_ID)}/${encodeURIComponent(merchantTransactionId)}`;
  const xVerify = buildXVerify(statusEndpoint);

  const rawResponse = await httpsRequestJson({
    hostname,
    path: `${basePath}${statusEndpoint}`,
    method: 'GET',
    headers: {
      'Content-Type': 'application/json',
      'X-VERIFY': xVerify,
      'X-MERCHANT-ID': env.PHONEPE_MERCHANT_ID,
    },
  });

  const code = typeof rawResponse.code === 'string' ? rawResponse.code : 'PAYMENT_ERROR';
  const data = (rawResponse.data ?? {}) as {
    transactionId?: string;
    amount?: number;
    responseCode?: string;
  };

  const resultStatus: PhonePeStatusResult['resultStatus'] =
    code === 'PAYMENT_SUCCESS'
      ? 'PAYMENT_SUCCESS'
      : code === 'PAYMENT_PENDING'
        ? 'PAYMENT_PENDING'
        : 'PAYMENT_ERROR';

  return {
    resultStatus,
    txnId: data.transactionId ?? null,
    responseCode: data.responseCode ?? code,
    responseMessage: typeof rawResponse.message === 'string' ? rawResponse.message : null,
    amountPaise: typeof data.amount === 'number' ? data.amount : null,
    rawResponse,
  };
}
