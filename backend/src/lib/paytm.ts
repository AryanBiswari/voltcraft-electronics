import https from 'https';
import PaytmChecksum from 'paytmchecksum';
import { env } from '../config/env';

export interface InitiatePaytmResult {
  mode: 'MOCK' | 'PAYTM';
  txnToken: string;
  paytmHost: string;
  mid: string;
  callbackUrl: string;
  rawResponse: Record<string, unknown>;
}

export interface PaytmStatusResult {
  resultStatus: 'TXN_SUCCESS' | 'TXN_FAILURE' | 'PENDING';
  txnId: string | null;
  responseCode: string | null;
  responseMessage: string | null;
  txnAmount: string | null;
  rawResponse: Record<string, unknown>;
}

function getPaytmHost(): string {
  return env.PAYTM_ENV === 'production'
    ? 'securegw.paytm.in'
    : 'securegw-stage.paytm.in';
}

function postJson(hostname: string, path: string, body: string): Promise<Record<string, unknown>> {
  return new Promise((resolve, reject) => {
    const req = https.request(
      {
        hostname,
        port: 443,
        path,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(body),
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
            resolve(JSON.parse(data) as Record<string, unknown>);
          } catch {
            reject(new Error(`Invalid JSON from Paytm API: ${data.slice(0, 200)}`));
          }
        });
      }
    );

    req.on('timeout', () => {
      req.destroy(new Error('Paytm API request timed out'));
    });
    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

export async function initiatePaytmTransaction(params: {
  paytmOrderId: string;
  amount: number;
  customerId: string;
  customerPhone: string;
  customerEmail?: string | null;
}): Promise<InitiatePaytmResult> {
  const host = getPaytmHost();

  if (env.PAYTM_MOCK) {
    const mockToken = `MOCK_TXN_${Date.now()}_${params.paytmOrderId}`;
    return {
      mode: 'MOCK',
      txnToken: mockToken,
      paytmHost: host,
      mid: 'MOCK_MID',
      callbackUrl: env.PAYTM_CALLBACK_URL,
      rawResponse: {
        mock: true,
        resultInfo: { resultStatus: 'S', resultCode: '0000', resultMsg: 'Success (Mock Mode)' },
        txnToken: mockToken,
      },
    };
  }

  if (!env.PAYTM_MID || !env.PAYTM_MERCHANT_KEY) {
    throw new Error('PAYTM_MID and PAYTM_MERCHANT_KEY must be configured when PAYTM_MOCK=false');
  }

  const bodyObj = {
    requestType: 'Payment',
    mid: env.PAYTM_MID,
    websiteName: env.PAYTM_WEBSITE,
    orderId: params.paytmOrderId,
    callbackUrl: env.PAYTM_CALLBACK_URL,
    txnAmount: {
      value: params.amount.toFixed(2),
      currency: 'INR',
    },
    userInfo: {
      custId: params.customerId,
      mobile: params.customerPhone,
      ...(params.customerEmail ? { email: params.customerEmail } : {}),
    },
  };

  const signature = await PaytmChecksum.generateSignature(
    JSON.stringify(bodyObj),
    env.PAYTM_MERCHANT_KEY
  );

  const payload = JSON.stringify({
    body: bodyObj,
    head: { signature },
  });

  const apiPath = `/theia/api/v1/initiateTransaction?mid=${encodeURIComponent(env.PAYTM_MID)}&orderId=${encodeURIComponent(params.paytmOrderId)}`;
  const rawResponse = await postJson(host, apiPath, payload);

  const bodyResp = rawResponse.body as {
    resultInfo?: { resultStatus?: string; resultMsg?: string };
    txnToken?: string;
  };

  if (!bodyResp?.txnToken) {
    throw new Error(bodyResp?.resultInfo?.resultMsg || 'Paytm failed to return a txnToken');
  }

  return {
    mode: 'PAYTM',
    txnToken: bodyResp.txnToken,
    paytmHost: host,
    mid: env.PAYTM_MID,
    callbackUrl: env.PAYTM_CALLBACK_URL,
    rawResponse,
  };
}

export async function verifyPaytmChecksum(
  payload: Record<string, string>,
  checksum: string
): Promise<boolean> {
  if (env.PAYTM_MOCK) return true;
  if (!env.PAYTM_MERCHANT_KEY) return false;
  return PaytmChecksum.verifySignature(payload, env.PAYTM_MERCHANT_KEY, checksum);
}

export async function fetchPaytmTransactionStatus(
  paytmOrderId: string
): Promise<PaytmStatusResult> {
  const host = getPaytmHost();

  const bodyObj = {
    mid: env.PAYTM_MID,
    orderId: paytmOrderId,
  };

  const signature = await PaytmChecksum.generateSignature(
    JSON.stringify(bodyObj),
    env.PAYTM_MERCHANT_KEY
  );

  const payload = JSON.stringify({
    body: bodyObj,
    head: { signature },
  });

  const rawResponse = await postJson(host, '/v3/order/status', payload);
  const bodyResp = (rawResponse.body ?? {}) as {
    resultInfo?: { resultStatus?: string; resultCode?: string; resultMsg?: string };
    txnId?: string;
    txnAmount?: string;
  };

  const rawStatus = bodyResp.resultInfo?.resultStatus;
  const resultStatus: PaytmStatusResult['resultStatus'] =
    rawStatus === 'TXN_SUCCESS'
      ? 'TXN_SUCCESS'
      : rawStatus === 'PENDING'
        ? 'PENDING'
        : 'TXN_FAILURE';

  return {
    resultStatus,
    txnId: bodyResp.txnId ?? null,
    responseCode: bodyResp.resultInfo?.resultCode ?? null,
    responseMessage: bodyResp.resultInfo?.resultMsg ?? null,
    txnAmount: bodyResp.txnAmount ?? null,
    rawResponse,
  };
}
