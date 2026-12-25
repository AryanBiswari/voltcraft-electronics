import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { pool } from '../db/pool';
import { AppError } from './errorHandler';

export const ADMIN_COOKIE_NAME = 'admin_token';

export interface AdminJwtPayload {
  sub: string;
  email: string;
  name: string;
  role: string;
  type: 'ADMIN';
}

declare global {
  namespace Express {
    interface Request {
      admin?: AdminJwtPayload;
    }
  }
}

export function signAdminToken(payload: Omit<AdminJwtPayload, 'type'>): string {
  const fullPayload: AdminJwtPayload = { ...payload, type: 'ADMIN' };
  return jwt.sign(fullPayload, env.adminJwtSecret, {
    algorithm: 'HS256',
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

export function setAdminAuthCookie(res: Response, token: string): void {
  res.cookie(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: env.COOKIE_SAMESITE,
    maxAge: 7 * 24 * 60 * 60 * 1000,
    path: '/',
  });
}

export function clearAdminAuthCookie(res: Response): void {
  res.clearCookie(ADMIN_COOKIE_NAME, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: env.COOKIE_SAMESITE,
    path: '/',
  });
}

export async function requireAdminAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const token = req.cookies?.[ADMIN_COOKIE_NAME];
  if (!token) {
    next(new AppError('Admin authentication required', 401, 'ADMIN_AUTH_REQUIRED'));
    return;
  }

  try {
    const decoded = jwt.verify(token, env.adminJwtSecret, {
      algorithms: ['HS256'],
    }) as AdminJwtPayload;
    if (decoded.type !== 'ADMIN' || !decoded.sub) {
      next(new AppError('Invalid admin session', 401, 'INVALID_ADMIN_TOKEN'));
      return;
    }

    const result = await pool.query<{ is_active: boolean }>(
      'SELECT is_active FROM admins WHERE id = $1 LIMIT 1',
      [decoded.sub]
    );
    if (!result.rows[0] || !result.rows[0].is_active) {
      next(new AppError('Admin account is inactive', 401, 'ADMIN_INACTIVE'));
      return;
    }

    req.admin = decoded;
    next();
  } catch {
    next(new AppError('Admin session expired. Please sign in again.', 401, 'ADMIN_TOKEN_EXPIRED'));
  }
}
