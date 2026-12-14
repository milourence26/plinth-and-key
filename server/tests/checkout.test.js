import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import { calculateOrderTotals } from '../src/lib/pricing.js';
import { createApp } from '../src/app.js';

const validCheckoutBody = {
  customerName: 'Jordan Vance',
  customerEmail: 'jordan.vance@example.com',
  shippingAddress: '304 Alder Lane',
  shippingCity: 'Portland',
  shippingPostalCode: '97205',
  shippingCountry: 'United States',
  paymentMethod: 'Simulated Card (•••• 4242)',
  notes: 'Ring doorbell on arrival.',
  items: [{ productId: 1, quantity: 1 }],
};

function createTransactionalPgPool(initialProducts) {
  const products = new Map(initialProducts.map((p) => [p.id, { ...p }]));
  let lockChain = Promise.resolve();
  let nextOrderId = 50;

  return {
    products,
    async connect() {
      let releaseLock;
      const myTurn = lockChain;
      let locked = false;
      let snapshot = null;

      const client = {
        query: vi.fn(async (sql, params = []) => {
          if (/^BEGIN$/i.test(sql.trim())) {
            snapshot = new Map([...products.entries()].map(([k, v]) => [k, { ...v }]));
            return { rows: [] };
          }

          if (/^COMMIT$/i.test(sql.trim())) {
            snapshot = null;
            if (releaseLock) {
              releaseLock();
              releaseLock = null;
            }
            return { rows: [] };
          }

          if (/^ROLLBACK$/i.test(sql.trim())) {
            if (snapshot) {
              products.clear();
              for (const [k, v] of snapshot.entries()) {
                products.set(k, v);
              }
              snapshot = null;
            }
            if (releaseLock) {
              releaseLock();
              releaseLock = null;
            }
            return { rows: [] };
          }

          if (/FOR UPDATE/i.test(sql)) {
            await myTurn;
            if (!locked) {
              locked = true;
              lockChain = new Promise((resolve) => {
                releaseLock = resolve;
              });
            }
            const ids = Array.isArray(params[0]) ? params[0] : [];
            const rows = ids
              .map((id) => products.get(Number(id)))
              .filter(Boolean)
              .map((p) => ({ ...p }));
            return { rows };
          }

          if (/UPDATE products SET stock_qty = stock_qty - \$1/i.test(sql)) {
            const [qty, id] = params;
            const p = products.get(Number(id));
            p.stock_qty -= Number(qty);
            return { rowCount: 1, rows: [] };
          }

          if (/INSERT INTO orders/i.test(sql)) {
            const id = nextOrderId++;
            const now = new Date().toISOString();
            return { rows: [{ id, created_at: now, updated_at: now }] };
          }

          if (/INSERT INTO order_items/i.test(sql)) {
            return { rowCount: 1, rows: [] };
          }

          return { rows: [] };
        }),
        release: vi.fn(() => {
          if (releaseLock) {
            releaseLock();
            releaseLock = null;
          }
        }),
      };

      return client;
    },
  };
}

describe('Pricing & transactional checkout (POST /api/orders)', () => {
  it('calculates shipping threshold ($150 free, $12 below) and 8% rounded tax in integer cents', () => {
    expect(calculateOrderTotals([{ unitPriceCents: 14999, quantity: 1 }])).toEqual({
      subtotalCents: 14999,
      shippingCents: 1200,
      taxCents: 1200,
      totalCents: 17399,
    });

    expect(calculateOrderTotals([{ unitPriceCents: 15000, quantity: 1 }])).toEqual({
      subtotalCents: 15000,
      shippingCents: 0,
      taxCents: 1200,
      totalCents: 16200,
    });
  });

  it('creates an order atomically, decrements stock, and returns 201 with orderNumber & snapshots', async () => {
    const pool = createTransactionalPgPool([
      {
        id: 1,
        sku: 'PK-KBD-001',
        name: 'Plinth 75 Mechanical Keyboard',
        price_cents: 18900,
        stock_qty: 10,
      },
    ]);

    const res = await request(createApp(pool))
      .post('/api/orders')
      .send({ ...validCheckoutBody, items: [{ productId: 1, quantity: 2 }] });

    expect(res.status).toBe(201);
    expect(res.body.order.orderNumber).toMatch(/^PK-\d{8}-[A-Z0-9]{4}$/);
    expect(res.body.order.status).toBe('pending');
    expect(res.body.order.subtotalCents).toBe(37800);
    expect(res.body.order.shippingCents).toBe(0);
    expect(res.body.order.taxCents).toBe(3024);
    expect(res.body.order.totalCents).toBe(40824);
    expect(res.body.order.items).toEqual([
      {
        productId: 1,
        productName: 'Plinth 75 Mechanical Keyboard',
        productSku: 'PK-KBD-001',
        unitPriceCents: 18900,
        quantity: 2,
        lineTotalCents: 37800,
      },
    ]);
    expect(pool.products.get(1).stock_qty).toBe(8);
  });

  it('merges duplicate productId entries before checking stock and rejects with 409 INSUFFICIENT_STOCK', async () => {
    const pool = createTransactionalPgPool([
      {
        id: 1,
        sku: 'PK-KBD-001',
        name: 'Plinth 75 Mechanical Keyboard',
        price_cents: 18900,
        stock_qty: 4,
      },
    ]);

    const res = await request(createApp(pool))
      .post('/api/orders')
      .send({
        ...validCheckoutBody,
        items: [
          { productId: 1, quantity: 2 },
          { productId: 1, quantity: 3 },
        ],
      });

    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('INSUFFICIENT_STOCK');
    expect(res.body.error.details).toEqual([
      {
        productId: 1,
        productName: 'Plinth 75 Mechanical Keyboard',
        requested: 5,
        available: 4,
      },
    ]);
    expect(pool.products.get(1).stock_qty).toBe(4);
  });

  it('handles concurrent checkout on the last unit in stock with one 201 and one 409', async () => {
    const pool = createTransactionalPgPool([
      {
        id: 2,
        sku: 'PK-KBD-002',
        name: 'Brass Weight Numpad 20',
        price_cents: 8400,
        stock_qty: 1,
      },
    ]);
    const app = createApp(pool);

    const [resA, resB] = await Promise.all([
      request(app)
        .post('/api/orders')
        .send({ ...validCheckoutBody, items: [{ productId: 2, quantity: 1 }] }),
      request(app)
        .post('/api/orders')
        .send({ ...validCheckoutBody, items: [{ productId: 2, quantity: 1 }] }),
    ]);

    const statuses = [resA.status, resB.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);
    expect(pool.products.get(2).stock_qty).toBe(0);
  });

  it('returns 400 VALIDATION_ERROR before touching PostgreSQL on invalid checkout input', async () => {
    const pool = { connect: vi.fn() };
    const res = await request(createApp(pool))
      .post('/api/orders')
      .send({ ...validCheckoutBody, customerEmail: 'not-an-email', items: [] });

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('VALIDATION_ERROR');
    expect(res.body.error.details.length).toBeGreaterThan(0);
    expect(pool.connect).not.toHaveBeenCalled();
  });
});
