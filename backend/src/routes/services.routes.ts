import crypto from 'crypto';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { query } from '../db/pool';
import { requireUserAuth } from '../middleware/auth';
import { AppError } from '../middleware/errorHandler';

const router = Router();

const trackLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many tracking requests. Please try again in a few minutes.',
    },
  },
});

const bookLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    error: {
      code: 'RATE_LIMITED',
      message: 'Too many booking requests. Please wait a few minutes and try again.',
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

const bookServiceSchema = z
  .object({
    customer_name: z.string().trim().min(2, 'Name must be at least 2 characters').max(120),
    customer_phone: phoneSchema,
    device_type: z.string().trim().min(2, 'Select or enter a device type').max(80),
    brand_model: z.string().trim().min(2, 'Enter brand and model').max(140),
    issue_description: z
      .string()
      .trim()
      .min(10, 'Please describe the issue in at least 10 characters')
      .max(1000),
    service_mode: z.enum(['PICKUP', 'DROP_OFF']),
    pickup_address: z.string().trim().max(400).optional().or(z.literal('')),
    pincode: z.string().trim().max(10).optional().or(z.literal('')),
  })
  .superRefine((data, ctx) => {
    if (data.service_mode === 'PICKUP') {
      if (!data.pickup_address || data.pickup_address.trim().length < 8) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['pickup_address'],
          message: 'Please provide a complete pickup address (at least 8 characters)',
        });
      }
      if (!data.pincode || !/^\d{6}$/.test(data.pincode.trim())) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['pincode'],
          message: 'Enter a valid 6-digit pincode for pickup',
        });
      }
    }
  });

const trackQuerySchema = z.object({
  ticketCode: z
    .string()
    .trim()
    .min(4, 'Enter a valid ticket code')
    .max(32)
    .transform((v) => v.toUpperCase()),
  phone: phoneSchema,
});

function generateTicketCode(): string {
  const year = new Date().getFullYear();
  const suffix = crypto.randomInt(1000, 10000);
  return `REP-${year}-${suffix}`;
}

interface ServiceRow {
  id: string;
  ticket_code: string;
  customer_name: string;
  customer_phone: string;
  device_type: string;
  brand_model: string;
  issue_description: string;
  service_mode: 'PICKUP' | 'DROP_OFF';
  pickup_address: string | null;
  pincode: string | null;
  status: string;
  estimated_cost: string | null;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
}

function serializeTicket(row: ServiceRow) {
  return {
    ticket_code: row.ticket_code,
    customer_name: row.customer_name,
    customer_phone: row.customer_phone,
    device_type: row.device_type,
    brand_model: row.brand_model,
    issue_description: row.issue_description,
    service_mode: row.service_mode,
    pickup_address: row.pickup_address,
    pincode: row.pincode,
    status: row.status,
    estimated_cost: row.estimated_cost !== null ? Number(row.estimated_cost) : null,
    admin_note: row.admin_note,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

// POST /api/services/book — Create a public repair booking
router.post('/book', bookLimiter, async (req, res, next) => {
  try {
    const data = bookServiceSchema.parse(req.body);

    const pickupAddress =
      data.service_mode === 'PICKUP' ? data.pickup_address?.trim() || null : null;
    const pincode = data.service_mode === 'PICKUP' ? data.pincode?.trim() || null : null;

    // Retry briefly in the rare event of a random ticket code collision
    let created: ServiceRow | null = null;
    for (let attempt = 0; attempt < 5; attempt++) {
      const ticketCode = generateTicketCode();
      try {
        const result = await query<ServiceRow>(
          `INSERT INTO service_bookings (
             ticket_code, customer_name, customer_phone, device_type, brand_model,
             issue_description, service_mode, pickup_address, pincode, status
           )
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'RECEIVED')
           RETURNING *`,
          [
            ticketCode,
            data.customer_name,
            data.customer_phone,
            data.device_type,
            data.brand_model,
            data.issue_description,
            data.service_mode,
            pickupAddress,
            pincode,
          ]
        );
        created = result.rows[0];
        break;
      } catch (err: unknown) {
        const pgErr = err as { code?: string };
        if (pgErr?.code === '23505' && attempt < 4) {
          continue;
        }
        throw err;
      }
    }

    if (!created) {
      throw new AppError('Could not generate ticket code. Please try again.', 500, 'TICKET_ERROR');
    }

    res.status(201).json({
      success: true,
      data: serializeTicket(created),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/services/my-tickets — All repair tickets for the logged-in user (irrespective of status)
router.get('/my-tickets', requireUserAuth, async (req, res, next) => {
  try {
    const userPhone = req.user?.phone?.replace(/\D/g, '') ?? '';
    if (!userPhone) {
      throw new AppError('Unable to determine user mobile number.', 400, 'INVALID_USER');
    }

    const result = await query<ServiceRow>(
      `SELECT *
       FROM service_bookings
       WHERE customer_phone = $1
       ORDER BY created_at DESC`,
      [userPhone]
    );

    res.status(200).json({
      success: true,
      data: result.rows.map(serializeTicket),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/services/track?ticketCode=...&phone=...
router.get('/track', trackLimiter, async (req, res, next) => {
  try {
    const { ticketCode, phone } = trackQuerySchema.parse(req.query);

    const result = await query<ServiceRow>(
      `SELECT *
       FROM service_bookings
       WHERE UPPER(ticket_code) = $1 AND customer_phone = $2
       LIMIT 1`,
      [ticketCode, phone]
    );

    if (result.rowCount === 0) {
      throw new AppError(
        'No repair ticket found matching that ticket code and mobile number.',
        404,
        'TICKET_NOT_FOUND'
      );
    }

    res.status(200).json({
      success: true,
      data: serializeTicket(result.rows[0]),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
