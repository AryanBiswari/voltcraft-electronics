import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  FRONTEND_URL: z
    .string()
    .url()
    .default('http://localhost:5173')
    .transform((url) => url.replace(/\/+$/, '')),
  TRUST_PROXY: z
    .string()
    .default('false')
    .transform((val) => val.toLowerCase() === 'true'),
  DATABASE_URL: z.string().min(1).default('postgresql://postgres:postgres@localhost:5432/voltcraft_electronics'),
  JWT_SECRET: z.string().min(16).default('dev_only_change_this_secret_min_32_characters'),
  USER_JWT_SECRET: z.string().optional(),
  ADMIN_JWT_SECRET: z.string().optional(),
  COOKIE_SAMESITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  ADMIN_EMAIL: z.string().email().default('admin@voltcraft.local'),
  ADMIN_NAME: z.string().min(1).default('Store Admin'),
  ADMIN_PASSWORD: z.string().min(8).default('ChangeMe@12345'),
  ALLOWED_PINCODES: z.string().default('110001,110002,110003,110005,110006,110007,110008,110009'),
  DELIVERY_FEE: z.coerce.number().nonnegative().default(49),
  FREE_DELIVERY_THRESHOLD: z.coerce.number().nonnegative().default(999),
  PAYTM_ENV: z.enum(['staging', 'production']).default('staging'),
  PAYTM_MOCK: z
    .string()
    .default('true')
    .transform((val) => val.toLowerCase() === 'true'),
  PAYTM_MID: z.string().default(''),
  PAYTM_MERCHANT_KEY: z.string().default(''),
  PAYTM_WEBSITE: z.string().default('WEBSTAGING'),
  PAYTM_CALLBACK_URL: z.string().default('http://localhost:5000/api/payments/paytm/callback'),
  OTP_MOCK: z
    .string()
    .default('true')
    .transform((val) => val.toLowerCase() === 'true'),
  OTP_EXPIRY_MINUTES: z.coerce.number().int().min(1).max(30).default(10),
  PHONEPE_ENV: z.enum(['sandbox', 'production']).default('sandbox'),
  PHONEPE_MOCK: z
    .string()
    .default('true')
    .transform((val) => val.toLowerCase() === 'true'),
  PHONEPE_MERCHANT_ID: z.string().default(''),
  PHONEPE_SALT_KEY: z.string().default(''),
  PHONEPE_SALT_INDEX: z.string().default('1'),
  PHONEPE_CALLBACK_URL: z
    .string()
    .default('http://localhost:5000/api/payments/phonepe/callback'),
  RAZORPAY_MOCK: z
    .string()
    .default('true')
    .transform((val) => val.toLowerCase() === 'true'),
  RAZORPAY_KEY_ID: z.string().default(''),
  RAZORPAY_KEY_SECRET: z.string().default(''),
  RAZORPAY_WEBHOOK_SECRET: z.string().default(''),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const KNOWN_PLACEHOLDER_SECRETS = new Set([
  'dev_only_change_this_secret_min_32_characters',
  'replace_with_a_long_random_secret_at_least_32_chars',
]);

if (
  parsed.data.NODE_ENV === 'production' &&
  (parsed.data.JWT_SECRET.length < 32 || KNOWN_PLACEHOLDER_SECRETS.has(parsed.data.JWT_SECRET))
) {
  console.error('SECURITY ERROR: Set a strong, unique JWT_SECRET (>= 32 chars) in production.');
  process.exit(1);
}

export const env = {
  ...parsed.data,
  // Distinct signing keys for customer vs admin JWTs
  userJwtSecret:
    parsed.data.USER_JWT_SECRET && parsed.data.USER_JWT_SECRET.length >= 16
      ? parsed.data.USER_JWT_SECRET
      : `${parsed.data.JWT_SECRET}:user`,
  adminJwtSecret:
    parsed.data.ADMIN_JWT_SECRET && parsed.data.ADMIN_JWT_SECRET.length >= 16
      ? parsed.data.ADMIN_JWT_SECRET
      : `${parsed.data.JWT_SECRET}:admin`,
  // Strictly disable mock payment & OTP modes in production
  PAYTM_MOCK: parsed.data.NODE_ENV === 'production' ? false : parsed.data.PAYTM_MOCK,
  PHONEPE_MOCK: parsed.data.NODE_ENV === 'production' ? false : parsed.data.PHONEPE_MOCK,
  RAZORPAY_MOCK: parsed.data.NODE_ENV === 'production' ? false : parsed.data.RAZORPAY_MOCK,
  OTP_MOCK: parsed.data.NODE_ENV === 'production' ? false : parsed.data.OTP_MOCK,
  allowedPincodes: parsed.data.ALLOWED_PINCODES.split(',')
    .map((p) => p.trim())
    .filter(Boolean),
};
