import path from 'path';
import cookieParser from 'cookie-parser';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import { env } from './config/env';
import { subscribeRealtimeEvents } from './lib/realtime';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import adminRoutes from './routes/admin.routes';
import authRoutes from './routes/auth.routes';
import healthRoutes from './routes/health.routes';
import ordersRoutes from './routes/orders.routes';
import paymentsRoutes from './routes/payments.routes';
import productsRoutes from './routes/products.routes';
import servicesRoutes from './routes/services.routes';

const app = express();

// Trust reverse proxy headers only when explicitly deployed behind a proxy
if (env.TRUST_PROXY) {
  app.set('trust proxy', 1);
}

// Security headers (allow cross-origin image loading for /uploads)
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Strict CORS restricted to FRONTEND_URL
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow server-to-server requests (e.g., Paytm callbacks, curl) with no Origin header
      if (!origin || origin === env.FRONTEND_URL) {
        callback(null, true);
        return;
      }
      callback(new Error('CORS_NOT_ALLOWED'));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  })
);

// Allow up to 8MB JSON payload exclusively for admin image uploads (base64)
app.use('/api/admin/upload-image', express.json({ limit: '8mb' }));

// Body parsers & cookies (preserve rawBody for Razorpay webhook HMAC verification)
app.use(
  express.json({
    limit: '1mb',
    verify: (req, _res, buf) => {
      (req as express.Request & { rawBody?: Buffer }).rawBody = buf;
    },
  })
);
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(cookieParser());

// Serve uploaded product images statically
app.use('/uploads', express.static(path.resolve(process.cwd(), 'uploads')));

// API Routes
app.get('/api/events', subscribeRealtimeEvents);
app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/products', productsRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/payments', paymentsRoutes);
app.use('/api/services', servicesRoutes);
app.use('/api/admin', adminRoutes);

// 404 & global error handler
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
