import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import { pool } from '../db/pool';
import { AppError } from './errorHandler';

export const USER_COOKIE_NAME = 'user_token';

export interface UserJwtPayload {
  sub: string;
  phone: string;
  name: string;
  type: 'USER';
}

declare global {
  namespace Express {
    interface Request {
      user?: UserJwtPayload;
    }
  }
}

export function signUserToken(payload: Omit<UserJwtPayload, 'type'>): string {
  const fullPayload: UserJwtPayload = { ...payload, type: 'USER' };
  return jwt.sign(fullPayload, env.userJwtSecret, {
    algorithm: 'HS256',
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });
}

export function setUserAuthCookie(res: Response, token: string): void {
  res.cookie(USER_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: env.COOKIE_SAMESITE,
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    path: '/',
  });
}

export function clearUserAuthCookie(res: Response): void {
  res.clearCookie(USER_COOKIE_NAME, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: env.COOKIE_SAMESITE,
    path: '/',
  });
}

export async function requireUserAuth(
  req: Request,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const token = req.cookies?.[USER_COOKIE_NAME];
  if (!token) {
    next(new AppError('Please sign in to continue', 401, 'AUTH_REQUIRED'));
    return;
  }

  try {
    const decoded = jwt.verify(token, env.userJwtSecret, {
      algorithms: ['HS256'],
    }) as UserJwtPayload;
    if (decoded.type !== 'USER' || !decoded.sub) {
      next(new AppError('Invalid authentication session', 401, 'INVALID_TOKEN'));
      return;
    }

    const result = await pool.query<{ is_active: boolean }>(
      'SELECT is_active FROM users WHERE id = $1 LIMIT 1',
      [decoded.sub]
    );
    if (!result.rows[0] || !result.rows[0].is_active) {
      next(new AppError('Account is inactive or no longer exists', 401, 'ACCOUNT_INACTIVE'));
      return;
    }

    req.user = decoded;
    next();
  } catch {
    next(new AppError('Session expired. Please sign in again', 401, 'TOKEN_EXPIRED'));
  }
}
