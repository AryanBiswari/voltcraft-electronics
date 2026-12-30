import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db/pool';
import { AppError } from '../middleware/errorHandler';

const router = Router();

const listProductsQuerySchema = z.object({
  category: z.string().trim().max(80).optional(),
  search: z.string().trim().max(120).optional(),
  inStock: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
  featured: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
  sort: z
    .enum(['featured', 'price_asc', 'price_desc', 'newest', 'name_asc'])
    .default('featured'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(24),
});

interface ProductRow {
  id: string;
  name: string;
  slug: string;
  category: string;
  brand: string;
  sku: string;
  description: string;
  specs: Record<string, string>;
  price: string;
  mrp: string;
  stock_qty: number;
  low_stock_threshold: number;
  image_url: string;
  image_urls?: string[] | null;
  is_featured: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

function normalizeImageUrls(primaryUrl: string, extras?: unknown): string[] {
  const list: string[] = [];
  if (primaryUrl && typeof primaryUrl === 'string') {
    list.push(primaryUrl.trim());
  }
  if (Array.isArray(extras)) {
    for (const item of extras) {
      if (typeof item === 'string') {
        const trimmed = item.trim();
        if (trimmed && /^https?:\/\//i.test(trimmed) && !list.includes(trimmed)) {
          list.push(trimmed);
        }
      }
    }
  }
  return list;
}

function serializeProduct(row: ProductRow) {
  const stockStatus =
    row.stock_qty <= 0
      ? 'OUT_OF_STOCK'
      : row.stock_qty <= row.low_stock_threshold
        ? 'LOW_STOCK'
        : 'IN_STOCK';

  const imageUrls = normalizeImageUrls(row.image_url, row.image_urls);

  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    category: row.category,
    brand: row.brand,
    sku: row.sku,
    description: row.description,
    specs: row.specs ?? {},
    price: Number(row.price),
    mrp: Number(row.mrp),
    stock_qty: row.stock_qty,
    low_stock_threshold: row.low_stock_threshold,
    stock_status: stockStatus,
    image_url: row.image_url,
    image_urls: imageUrls,
    is_featured: row.is_featured,
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

// GET /api/products/categories — distinct active categories with counts
router.get('/categories', async (_req, res, next) => {
  try {
    const result = await query<{ category: string; product_count: string }>(
      `SELECT category, COUNT(*)::text AS product_count
       FROM products
       WHERE is_active = TRUE
       GROUP BY category
       ORDER BY category ASC`
    );

    res.status(200).json({
      success: true,
      data: result.rows.map((r) => ({
        name: r.category,
        count: Number(r.product_count),
      })),
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/products — filter, search, in-stock, sort, paginate
router.get('/', async (req, res, next) => {
  try {
    const parsed = listProductsQuerySchema.parse(req.query);

    const conditions: string[] = ['is_active = TRUE'];
    const params: unknown[] = [];

    if (parsed.category && parsed.category.toLowerCase() !== 'all') {
      params.push(parsed.category);
      conditions.push(`LOWER(category) = LOWER($${params.length})`);
    }

    if (parsed.search) {
      params.push(`%${parsed.search}%`);
      const idx = params.length;
      conditions.push(
        `(name ILIKE $${idx} OR brand ILIKE $${idx} OR category ILIKE $${idx} OR description ILIKE $${idx})`
      );
    }

    if (parsed.inStock) {
      conditions.push('stock_qty > 0');
    }

    if (parsed.featured) {
      conditions.push('is_featured = TRUE');
    }

    const whereClause = conditions.join(' AND ');

    const sortMap: Record<typeof parsed.sort, string> = {
      featured: 'is_featured DESC, created_at DESC',
      price_asc: 'price ASC, name ASC',
      price_desc: 'price DESC, name ASC',
      newest: 'created_at DESC',
      name_asc: 'name ASC',
    };
    const orderBy = sortMap[parsed.sort];

    const countResult = await query<{ total: string }>(
      `SELECT COUNT(*)::text AS total FROM products WHERE ${whereClause}`,
      params
    );
    const total = Number(countResult.rows[0]?.total ?? 0);

    const offset = (parsed.page - 1) * parsed.limit;
    const dataParams = [...params, parsed.limit, offset];

    const rowsResult = await query<ProductRow>(
      `SELECT id, name, slug, category, brand, sku, description, specs,
              price, mrp, stock_qty, low_stock_threshold, image_url, image_urls,
              is_featured, is_active, created_at, updated_at
       FROM products
       WHERE ${whereClause}
       ORDER BY ${orderBy}
       LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
      dataParams
    );

    res.status(200).json({
      success: true,
      data: rowsResult.rows.map(serializeProduct),
      meta: {
        total,
        page: parsed.page,
        limit: parsed.limit,
        totalPages: Math.max(1, Math.ceil(total / parsed.limit)),
      },
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/products/:slug — single active product detail
router.get('/:slug', async (req, res, next) => {
  try {
    const slugSchema = z.string().trim().min(1).max(200);
    const slug = slugSchema.parse(req.params.slug);

    const result = await query<ProductRow>(
      `SELECT id, name, slug, category, brand, sku, description, specs,
              price, mrp, stock_qty, low_stock_threshold, image_url, image_urls,
              is_featured, is_active, created_at, updated_at
       FROM products
       WHERE slug = $1 AND is_active = TRUE
       LIMIT 1`,
      [slug]
    );

    if (result.rowCount === 0) {
      throw new AppError('Product not found', 404, 'PRODUCT_NOT_FOUND');
    }

    res.status(200).json({
      success: true,
      data: serializeProduct(result.rows[0]),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
