import { Router } from 'express';
import { env } from '../config/env';
import { checkDbConnection } from '../db/pool';

const router = Router();

router.get('/', async (_req, res) => {
  const dbConnected = await checkDbConnection();

  res.status(200).json({
    success: true,
    status: 'ok',
    service: 'voltcraft-electronics-api',
    environment: env.NODE_ENV,
    database: dbConnected ? 'connected' : 'disconnected',
    razorpayMode: env.RAZORPAY_MOCK ? 'mock' : 'live',
    paytmMode: env.PAYTM_MOCK ? 'mock' : env.PAYTM_ENV,
    phonepeMode: env.PHONEPE_MOCK ? 'mock' : env.PHONEPE_ENV,
    timestamp: new Date().toISOString(),
  });
});

export default router;
