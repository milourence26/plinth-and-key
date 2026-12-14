import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';

const sampleProductRow = {
  id: 1,
  sku: 'PK-KBD-001',
  slug: 'plinth-75-mechanical-keyboard',
  name: 'Plinth 75 Mechanical Keyboard',
  tagline: 'CNC-milled 75% gasket-mount keyboard.',
  description: 'Full keyboard description.',
  specs_json: { Layout: '75%', Weight: '1.62 kg' },
  price_cents: 18900,
  stock_qty: 14,
  image_url: '/images/products/plinth-75-mechanical-keyboard.jpg',
  featured: true,
  category_id: 1,
  category_slug: 'keyboards',
  category_name: 'Keyboards',
};

describe('Catalog REST endpoints', () => {
  it('GET /api/categories returns mapped categories with numeric productCount', async () => {
    const pool = {
      query: vi.fn().mockResolvedValue({
        rows: [
          {
            id: 1,
            slug: 'keyboards',
            name: 'Keyboards',
            description: 'Machined mechanical boards.',
            sort_order: 1,
            product_count: 3,
          },
        ],
      }),
    };

    const res = await request(createApp(pool)).get('/api/categories');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      categories: [
        {
          id: 1,
          slug: 'keyboards',
          name: 'Keyboards',
          description: 'Machined mechanical boards.',
          sortOrder: 1,
          productCount: 3,
        },
      ],
    });
  });

  it('GET /api/products filters by category, search, sort, and inStock using parameterized PostgreSQL', async () => {
    const pool = { query: vi.fn().mockResolvedValue({ rows: [sampleProductRow] }) };

    const res = await request(createApp(pool))
      .get('/api/products')
      .query({ category: 'keyboards', search: 'tactile', sort: 'price_asc', inStock: 'true' });

    expect(res.status).toBe(200);
    expect(res.body.products).toHaveLength(1);
    expect(res.body.products[0]).toMatchObject({
      id: 1,
      sku: 'PK-KBD-001',
      slug: 'plinth-75-mechanical-keyboard',
      priceCents: 18900,
      stockQty: 14,
      featured: true,
      categorySlug: 'keyboards',
      specs: { Layout: '75%', Weight: '1.62 kg' },
    });

    const [sql, params] = pool.query.mock.calls[0];
    expect(sql).toMatch(/c\.slug = \$1/);
    expect(sql).toMatch(/ILIKE \$2/i);
    expect(sql).toMatch(/p\.stock_qty > 0/);
    expect(sql).toMatch(/ORDER BY p\.price_cents ASC/i);
    expect(params).toEqual(['keyboards', '%tactile%']);
  });

  it('GET /api/products falls back to default sort on untrusted sort and escapes LIKE wildcards', async () => {
    const pool = { query: vi.fn().mockResolvedValue({ rows: [] }) };

    const res = await request(createApp(pool))
      .get('/api/products')
      .query({ sort: 'DROP TABLE products;--', search: '100%_desk' });

    expect(res.status).toBe(200);
    const [sql, params] = pool.query.mock.calls[0];
    expect(sql).not.toMatch(/DROP TABLE/i);
    expect(sql).toMatch(/ORDER BY p\.featured DESC, p\.id ASC/i);
    expect(params).toContain('%100\\%\\_desk%');
  });

  it('GET /api/products ignores Object.prototype keys like toString and constructor in sort param', async () => {
    for (const protoSort of ['toString', 'constructor', 'valueOf', 'hasOwnProperty']) {
      const pool = { query: vi.fn().mockResolvedValue({ rows: [] }) };
      const res = await request(createApp(pool))
        .get('/api/products')
        .query({ sort: protoSort });

      expect(res.status).toBe(200);
      const [sql] = pool.query.mock.calls[0];
      expect(sql).not.toMatch(/native code/i);
      expect(sql).toMatch(/ORDER BY p\.featured DESC, p\.id ASC/i);
    }
  });

  it('GET /api/products/:slug returns single product DTO or 404 PRODUCT_NOT_FOUND', async () => {
    const poolFound = { query: vi.fn().mockResolvedValue({ rows: [sampleProductRow] }) };
    const foundRes = await request(createApp(poolFound)).get(
      '/api/products/plinth-75-mechanical-keyboard'
    );
    expect(foundRes.status).toBe(200);
    expect(foundRes.body.product.slug).toBe('plinth-75-mechanical-keyboard');
    expect(foundRes.body.product.specs).toEqual({ Layout: '75%', Weight: '1.62 kg' });

    const poolMissing = { query: vi.fn().mockResolvedValue({ rows: [] }) };
    const missingRes = await request(createApp(poolMissing)).get('/api/products/nonexistent');
    expect(missingRes.status).toBe(404);
    expect(missingRes.body.error.code).toBe('PRODUCT_NOT_FOUND');
  });
});
