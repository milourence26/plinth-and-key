import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';

const sampleOrderRow = {
  id: 3,
  order_number: 'PK-20261214-1003',
  customer_name: 'Camila Ortiz',
  customer_email: 'camila.ortiz@example.com',
  shipping_address: '75 Linden Street, Suite 200',
  shipping_city: 'Austin',
  shipping_postal_code: '78701',
  shipping_country: 'United States',
  payment_method: 'Simulated Bank Transfer (Demo)',
  subtotal_cents: 12200,
  shipping_cents: 1200,
  tax_cents: 976,
  total_cents: 14376,
  status: 'pending',
  notes: 'Weekday delivery preferred.',
  created_at: '2026-12-14T09:05:00.000Z',
  updated_at: '2026-12-14T09:05:00.000Z',
  item_count: 2,
};

const sampleOrderItems = [
  {
    id: 10,
    order_id: 3,
    product_id: 2,
    product_name_snapshot: 'Brass Weight Numpad 20',
    product_sku_snapshot: 'PK-KBD-002',
    unit_price_cents_snapshot: 8400,
    quantity: 1,
    line_total_cents: 8400,
  },
  {
    id: 11,
    order_id: 3,
    product_id: 12,
    product_name_snapshot: 'Weighted Cable Anchor & Tray',
    product_sku_snapshot: 'PK-AUD-002',
    unit_price_cents_snapshot: 3800,
    quantity: 2,
    line_total_cents: 7600,
  },
];

describe('Order Management REST endpoints', () => {
  it('GET /api/orders returns orders and summary excluding cancelled revenue', async () => {
    const pool = {
      query: vi
        .fn()
        .mockResolvedValueOnce([[sampleOrderRow]])
        .mockResolvedValueOnce([
          [
            { status: 'pending', order_count: 1, revenue_cents: 14376 },
            { status: 'delivered', order_count: 2, revenue_cents: 50000 },
            { status: 'cancelled', order_count: 1, revenue_cents: 99999 },
          ],
        ]),
    };

    const res = await request(createApp(pool)).get('/api/orders');

    expect(res.status).toBe(200);
    expect(res.body.orders).toHaveLength(1);
    expect(res.body.orders[0]).toMatchObject({
      orderNumber: 'PK-20261214-1003',
      customerName: 'Camila Ortiz',
      totalCents: 14376,
      itemCount: 2,
      status: 'pending',
    });
    expect(res.body.summary).toEqual({
      totalOrders: 4,
      grossRevenueCents: 64376,
      countsByStatus: {
        pending: 1,
        paid: 0,
        processing: 0,
        shipped: 0,
        delivered: 2,
        cancelled: 1,
      },
    });
  });

  it('GET /api/orders escapes LIKE wildcards and rejects invalid status filter with 400', async () => {
    const pool = {
      query: vi.fn().mockResolvedValueOnce([[]]).mockResolvedValueOnce([[]]),
    };

    const okRes = await request(createApp(pool))
      .get('/api/orders')
      .query({ status: 'pending', search: 'PK-2026_100%' });

    expect(okRes.status).toBe(200);
    const [sql, params] = pool.query.mock.calls[0];
    expect(sql).toMatch(/o\.status = \?/);
    expect(params).toContain('pending');
    expect(params).toContain('%PK-2026\\_100\\%%');

    const badRes = await request(createApp(pool))
      .get('/api/orders')
      .query({ status: 'hacked' });
    expect(badRes.status).toBe(400);
    expect(badRes.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('GET /api/orders/:orderNumber returns full order with items or 404 ORDER_NOT_FOUND', async () => {
    const poolFound = {
      query: vi
        .fn()
        .mockResolvedValueOnce([[sampleOrderRow]])
        .mockResolvedValueOnce([sampleOrderItems]),
    };

    const foundRes = await request(createApp(poolFound)).get('/api/orders/PK-20261214-1003');
    expect(foundRes.status).toBe(200);
    expect(foundRes.body.order.orderNumber).toBe('PK-20261214-1003');
    expect(foundRes.body.order.items).toHaveLength(2);
    expect(foundRes.body.order.items[0].productSku).toBe('PK-KBD-002');

    const poolMissing = { query: vi.fn().mockResolvedValueOnce([[]]) };
    const missingRes = await request(createApp(poolMissing)).get('/api/orders/PK-MISSING');
    expect(missingRes.status).toBe(404);
    expect(missingRes.body.error.code).toBe('ORDER_NOT_FOUND');
  });

  it('PATCH /api/orders/:orderNumber/status cancels a pending order and atomically restocks items', async () => {
    const stockUpdates = [];
    const conn = {
      beginTransaction: vi.fn().mockResolvedValue(),
      query: vi.fn(async (sql, params) => {
        if (/FROM orders WHERE order_number = \? FOR UPDATE/i.test(sql)) {
          return [[{ ...sampleOrderRow, status: 'pending' }]];
        }
        if (/FROM order_items WHERE order_id = \?/i.test(sql)) {
          return [sampleOrderItems];
        }
        if (/UPDATE products SET stock_qty = stock_qty \+ \?/i.test(sql)) {
          stockUpdates.push({ qty: params[0], productId: params[1] });
          return [{ affectedRows: 1 }];
        }
        if (/UPDATE orders SET status = \?/i.test(sql)) {
          return [{ affectedRows: 1 }];
        }
        return [[]];
      }),
      commit: vi.fn().mockResolvedValue(),
      rollback: vi.fn().mockResolvedValue(),
      release: vi.fn(),
    };
    const pool = { getConnection: vi.fn().mockResolvedValue(conn) };

    const res = await request(createApp(pool))
      .patch('/api/orders/PK-20261214-1003/status')
      .send({ status: 'cancelled' });

    expect(res.status).toBe(200);
    expect(res.body.order.status).toBe('cancelled');
    expect(stockUpdates).toEqual([
      { qty: 1, productId: 2 },
      { qty: 2, productId: 12 },
    ]);
    expect(conn.commit).toHaveBeenCalledTimes(1);
    expect(conn.release).toHaveBeenCalledTimes(1);
  });

  it('PATCH /api/orders/:orderNumber/status rejects invalid or terminal transitions without restocking', async () => {
    for (const currentStatus of ['shipped', 'delivered', 'cancelled']) {
      const restockSpy = vi.fn();
      const conn = {
        beginTransaction: vi.fn().mockResolvedValue(),
        query: vi.fn(async (sql) => {
          if (/FROM orders WHERE order_number = \? FOR UPDATE/i.test(sql)) {
            return [[{ ...sampleOrderRow, status: currentStatus }]];
          }
          if (/UPDATE products/i.test(sql)) {
            restockSpy();
          }
          return [[]];
        }),
        commit: vi.fn().mockResolvedValue(),
        rollback: vi.fn().mockResolvedValue(),
        release: vi.fn(),
      };
      const pool = { getConnection: vi.fn().mockResolvedValue(conn) };

      const res = await request(createApp(pool))
        .patch('/api/orders/PK-20261214-1003/status')
        .send({ status: 'cancelled' });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('INVALID_STATUS_TRANSITION');
      expect(restockSpy).not.toHaveBeenCalled();
      expect(conn.rollback).toHaveBeenCalledTimes(1);
      expect(conn.release).toHaveBeenCalledTimes(1);
    }
  });
});
