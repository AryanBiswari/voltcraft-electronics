import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { env } from '../config/env';
import { pool, query } from '../db/pool';
import {
  clearUserAuthCookie,
  requireUserAuth,
  setUserAuthCookie,
  signUserToken,
} from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many authentication attempts. Please try again in a few minutes.',
    },
  },
});

const otpLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'OTP_RATE_LIMITED',
      message: 'Too many OTP requests. Please wait before requesting another code.',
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

const otpCodeSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/, 'OTP must be a 6-digit code');

const sendOtpSchema = z.object({
  phone: phoneSchema,
  purpose: z.enum(['REGISTER', 'RESET_PASSWORD']),
});

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
  phone: phoneSchema,
  email: z
    .string()
    .trim()
    .email('Enter a valid email address')
    .optional()
    .or(z.literal('')),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters')
    .max(100),
  // Temporarily optional while OTP verification on registration is disabled
  otp: otpCodeSchema.optional(),
});

const loginSchema = z.object({
  phone: phoneSchema,
  password: z.string().min(1, 'Password is required').max(100),
});

const resetPasswordSchema = z.object({
  phone: phoneSchema,
  otp: otpCodeSchema,
  newPassword: z
    .string()
    .min(6, 'New password must be at least 6 characters')
    .max(100),
});

function generateOtp(): string {
  return String(crypto.randomInt(100000, 1000000));
}

async function verifyAndConsumeOtp(
  phone: string,
  purpose: 'REGISTER' | 'RESET_PASSWORD',
  otp: string
): Promise<void> {
  const client = await pool.connect();
  let committed = false;
  try {
    await client.query('BEGIN');

    const result = await client.query<{
      id: string;
      otp_hash: string;
      attempts: number;
      max_attempts: number;
      expires_at: string;
    }>(
      `SELECT id, otp_hash, attempts, max_attempts, expires_at
       FROM otp_verifications
       WHERE phone = $1 AND purpose = $2 AND is_used = FALSE
       ORDER BY created_at DESC
       LIMIT 1
       FOR UPDATE`,
      [phone, purpose]
    );

    if (result.rowCount === 0) {
      throw new AppError('No active OTP found. Please request a new OTP.', 400, 'OTP_NOT_FOUND');
    }

    const record = result.rows[0];

    if (new Date(record.expires_at).getTime() < Date.now()) {
      await client.query('UPDATE otp_verifications SET is_used = TRUE WHERE id = $1', [record.id]);
      await client.query('COMMIT');
      committed = true;
      throw new AppError('OTP has expired. Please request a new one.', 400, 'OTP_EXPIRED');
    }

    if (record.attempts >= record.max_attempts) {
      await client.query('UPDATE otp_verifications SET is_used = TRUE WHERE id = $1', [record.id]);
      await client.query('COMMIT');
      committed = true;
      throw new AppError(
        'Maximum verification attempts exceeded. Please request a new OTP.',
        400,
        'OTP_MAX_ATTEMPTS'
      );
    }

    const isMatch = await bcrypt.compare(otp, record.otp_hash);
    if (!isMatch) {
      await client.query(
        'UPDATE otp_verifications SET attempts = attempts + 1 WHERE id = $1',
        [record.id]
      );
      await client.query('COMMIT');
      committed = true;
      throw new AppError('Invalid OTP code. Please try again.', 400, 'INVALID_OTP');
    }

    await client.query('UPDATE otp_verifications SET is_used = TRUE WHERE id = $1', [record.id]);
    await client.query('COMMIT');
    committed = true;
  } catch (err) {
    if (!committed) {
      await client.query('ROLLBACK').catch(() => {});
    }
    throw err;
  } finally {
    client.release();
  }
}

// POST /api/auth/send-otp
router.post('/send-otp', otpLimiter, async (req, res, next) => {
  try {
    const { phone, purpose } = sendOtpSchema.parse(req.body);

    const existing = await query<{ id: string }>(
      'SELECT id FROM users WHERE phone = $1 LIMIT 1',
      [phone]
    );

    if (purpose === 'REGISTER' && (existing.rowCount ?? 0) > 0) {
      throw new AppError(
        'This mobile number is already registered. Please sign in instead.',
        409,
        'PHONE_EXISTS'
      );
    }

    if (purpose === 'RESET_PASSWORD' && (existing.rowCount ?? 0) === 0) {
      throw new AppError(
        'No account found with this mobile number. Please register first.',
        404,
        'USER_NOT_FOUND'
      );
    }

    // Invalidate any previous unused OTPs for this phone + purpose
    await query(
      `UPDATE otp_verifications
       SET is_used = TRUE
       WHERE phone = $1 AND purpose = $2 AND is_used = FALSE`,
      [phone, purpose]
    );

    const otp = generateOtp();
    const otpHash = await bcrypt.hash(otp, 10);
    const expiresAt = new Date(Date.now() + env.OTP_EXPIRY_MINUTES * 60 * 1000);

    await query(
      `INSERT INTO otp_verifications (phone, purpose, otp_hash, expires_at)
       VALUES ($1, $2, $3, $4)`,
      [phone, purpose, otpHash, expiresAt.toISOString()]
    );

    if (env.OTP_MOCK) {
      console.log(`[MOCK OTP] Phone: ${phone} | Purpose: ${purpose} | OTP: ${otp}`);
    } else {
      // TODO: Plug in SMS provider (Fast2SMS / MSG91 / Twilio) when OTP_MOCK=false
      console.warn(
        `OTP_MOCK is disabled, but no SMS provider is configured yet for phone ${phone}.`
      );
    }

    res.status(200).json({
      success: true,
      message: `A 6-digit OTP has been sent to +91 ${phone}.`,
      expiresInMinutes: env.OTP_EXPIRY_MINUTES,
      ...(env.OTP_MOCK && env.NODE_ENV !== 'production' ? { devOtp: otp } : {}),
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/register
router.post('/register', authLimiter, async (req, res, next) => {
  try {
    const data = registerSchema.parse(req.body);
    const emailNormalized = data.email ? data.email.toLowerCase() : null;

    const existingPhone = await query<{ id: string }>(
      'SELECT id FROM users WHERE phone = $1 LIMIT 1',
      [data.phone]
    );
    if ((existingPhone.rowCount ?? 0) > 0) {
      throw new AppError(
        'Mobile number is already registered. Please sign in.',
        409,
        'PHONE_EXISTS'
      );
    }

    if (emailNormalized) {
      const existingEmail = await query<{ id: string }>(
        'SELECT id FROM users WHERE email = $1 LIMIT 1',
        [emailNormalized]
      );
      if ((existingEmail.rowCount ?? 0) > 0) {
        throw new AppError('Email address is already in use.', 409, 'EMAIL_EXISTS');
      }
    }

    // OTP verification for registration is temporarily disabled.
    // To re-enable, require `otp` in registerSchema, uncomment verifyAndConsumeOtp below,
    // and set is_phone_verified back to TRUE in the INSERT query.
    // await verifyAndConsumeOtp(data.phone, 'REGISTER', data.otp);

    const passwordHash = await bcrypt.hash(data.password, 12);

    const inserted = await query<{
      id: string;
      name: string;
      phone: string;
      email: string | null;
      is_phone_verified: boolean;
      created_at: string;
    }>(
      `INSERT INTO users (name, phone, email, password_hash, is_phone_verified, last_login_at)
       VALUES ($1, $2, $3, $4, FALSE, NOW())
       RETURNING id, name, phone, email, is_phone_verified, created_at`,
      [data.name, data.phone, emailNormalized, passwordHash]
    );

    const user = inserted.rows[0];
    const token = signUserToken({ sub: user.id, phone: user.phone, name: user.name });
    setUserAuthCookie(res, token);

    res.status(201).json({
      success: true,
      data: user,
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login
router.post('/login', authLimiter, async (req, res, next) => {
  try {
    const data = loginSchema.parse(req.body);

    const result = await query<{
      id: string;
      name: string;
      phone: string;
      email: string | null;
      password_hash: string;
      is_phone_verified: boolean;
      is_active: boolean;
      created_at: string;
    }>(
      `SELECT id, name, phone, email, password_hash, is_phone_verified, is_active, created_at
       FROM users
       WHERE phone = $1
       LIMIT 1`,
      [data.phone]
    );

    if (result.rowCount === 0) {
      throw new AppError('Invalid mobile number or password.', 401, 'INVALID_CREDENTIALS');
    }

    const user = result.rows[0];
    if (!user.is_active) {
      throw new AppError('This account has been deactivated.', 403, 'ACCOUNT_DISABLED');
    }

    const valid = await bcrypt.compare(data.password, user.password_hash);
    if (!valid) {
      throw new AppError('Invalid mobile number or password.', 401, 'INVALID_CREDENTIALS');
    }

    await query('UPDATE users SET last_login_at = NOW() WHERE id = $1', [user.id]);

    const token = signUserToken({ sub: user.id, phone: user.phone, name: user.name });
    setUserAuthCookie(res, token);

    res.status(200).json({
      success: true,
      data: {
        id: user.id,
        name: user.name,
        phone: user.phone,
        email: user.email,
        is_phone_verified: user.is_phone_verified,
        created_at: user.created_at,
      },
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/forgot-password/reset
router.post('/forgot-password/reset', authLimiter, async (req, res, next) => {
  try {
    const data = resetPasswordSchema.parse(req.body);

    const existing = await query<{ id: string }>(
      'SELECT id FROM users WHERE phone = $1 AND is_active = TRUE LIMIT 1',
      [data.phone]
    );
    if (existing.rowCount === 0) {
      throw new AppError('Account not found for this mobile number.', 404, 'USER_NOT_FOUND');
    }

    await verifyAndConsumeOtp(data.phone, 'RESET_PASSWORD', data.otp);

    const passwordHash = await bcrypt.hash(data.newPassword, 12);
    await query('UPDATE users SET password_hash = $1 WHERE id = $2', [
      passwordHash,
      existing.rows[0].id,
    ]);

    res.status(200).json({
      success: true,
      message: 'Password reset successfully. You can now sign in with your new password.',
    });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/logout
router.post('/logout', (_req, res) => {
  clearUserAuthCookie(res);
  res.status(200).json({
    success: true,
    message: 'Signed out successfully.',
  });
});

// GET /api/auth/me
router.get('/me', requireUserAuth, async (req, res, next) => {
  try {
    const result = await query<{
      id: string;
      name: string;
      phone: string;
      email: string | null;
      is_phone_verified: boolean;
      created_at: string;
    }>(
      `SELECT id, name, phone, email, is_phone_verified, created_at
       FROM users
       WHERE id = $1 AND is_active = TRUE
       LIMIT 1`,
      [req.user!.sub]
    );

    if (result.rowCount === 0) {
      clearUserAuthCookie(res);
      throw new AppError('User account not found', 401, 'AUTH_REQUIRED');
    }

    res.status(200).json({
      success: true,
      data: result.rows[0],
    });
  } catch (err) {
    next(err);
  }
});

export default router;
