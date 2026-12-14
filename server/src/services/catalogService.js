import { AppError } from '../middleware/errorHandler.js';

const SORT_MAP = Object.assign(Object.create(null), {
  featured: 'p.featured DESC, p.id ASC',
  price_asc: 'p.price_cents ASC, p.id ASC',
  price_desc: 'p.price_cents DESC, p.id ASC',
  newest: 'p.created_at DESC, p.id DESC',
});

export function escapeLikePattern(value) {
  return String(value).replace(/[\\%_]/g, (ch) => `\\${ch}`);
}

function parseSpecs(rawSpecs) {
  if (!rawSpecs) return {};
  if (typeof rawSpecs === 'object') return rawSpecs;
  try {
    return JSON.parse(rawSpecs);
  } catch {
    return {};
  }
}

function mapProductRow(row) {
  return {
    id: Number(row.id),
    sku: row.sku,
    slug: row.slug,
    name: row.name,
    tagline: row.tagline,
    description: row.description,
    specs: parseSpecs(row.specs_json),
    priceCents: Number(row.price_cents),
    stockQty: Number(row.stock_qty),
    imageUrl: row.image_url,
    featured: Boolean(row.featured),
    categoryId: Number(row.category_id),
    categorySlug: row.category_slug,
    categoryName: row.category_name,
  };
}

export async function listCategories(pool) {
  const { rows } = await pool.query(`
    SELECT
      c.id,
      c.slug,
      c.name,
      c.description,
      c.sort_order,
      COUNT(p.id)::int AS product_count
    FROM categories c
    LEFT JOIN products p ON p.category_id = c.id
    GROUP BY c.id, c.slug, c.name, c.description, c.sort_order
    ORDER BY c.sort_order ASC, c.id ASC
  `);

  return rows.map((row) => ({
    id: Number(row.id),
    slug: row.slug,
    name: row.name,
    description: row.description,
    sortOrder: Number(row.sort_order),
    productCount: Number(row.product_count),
  }));
}

export async function listProducts(pool, filters = {}) {
  const conditions = [];
  const params = [];

  if (typeof filters.category === 'string' && filters.category.trim() !== '') {
    params.push(filters.category.trim());
    conditions.push(`c.slug = $${params.length}`);
  }

  if (typeof filters.search === 'string' && filters.search.trim() !== '') {
    params.push(`%${escapeLikePattern(filters.search.trim())}%`);
    const idx = params.length;
    conditions.push(
      `(p.name ILIKE $${idx} ESCAPE '\\' OR p.tagline ILIKE $${idx} ESCAPE '\\' OR p.description ILIKE $${idx} ESCAPE '\\')`
    );
  }

  if (String(filters.inStock).toLowerCase() === 'true') {
    conditions.push('p.stock_qty > 0');
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const sortKey =
    typeof filters.sort === 'string' && Object.hasOwn(SORT_MAP, filters.sort)
      ? filters.sort
      : 'featured';
  const orderBy = SORT_MAP[sortKey];

  const { rows } = await pool.query(
    `
    SELECT
      p.id,
      p.sku,
      p.slug,
      p.name,
      p.tagline,
      p.description,
      p.specs_json,
      p.price_cents,
      p.stock_qty,
      p.image_url,
      p.featured,
      p.category_id,
      c.slug AS category_slug,
      c.name AS category_name
    FROM products p
    INNER JOIN categories c ON c.id = p.category_id
    ${whereClause}
    ORDER BY ${orderBy}
    `,
    params
  );

  return rows.map(mapProductRow);
}

export async function getProductBySlug(pool, slug) {
  const { rows } = await pool.query(
    `
    SELECT
      p.id,
      p.sku,
      p.slug,
      p.name,
      p.tagline,
      p.description,
      p.specs_json,
      p.price_cents,
      p.stock_qty,
      p.image_url,
      p.featured,
      p.category_id,
      c.slug AS category_slug,
      c.name AS category_name
    FROM products p
    INNER JOIN categories c ON c.id = p.category_id
    WHERE p.slug = $1
    LIMIT 1
    `,
    [slug]
  );

  if (rows.length === 0) {
    throw new AppError(404, 'PRODUCT_NOT_FOUND', `Product not found: ${slug}`);
  }

  return mapProductRow(rows[0]);
}
