import { describe, it, expect, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';

describe('GET /api/health & error envelope', () => {
  it('returns 200 when PostgreSQL responds to SELECT 1', async () => {
    const pool = { query: vi.fn().mockResolvedValue({ rows: [{ ok: 1 }] }) };
    const res = await request(createApp(pool)).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok', database: 'connected' });
    expect(pool.query).toHaveBeenCalledWith('SELECT 1 AS ok');
  });

  it('returns 503 with uniform error envelope when DB is unreachable', async () => {
    const pool = { query: vi.fn().mockRejectedValue(new Error('ECONNREFUSED')) };
    const res = await request(createApp(pool)).get('/api/health');

    expect(res.status).toBe(503);
    expect(res.body).toEqual({
      error: {
        code: 'DB_UNAVAILABLE',
        message: 'Database connection failed',
        details: [],
      },
    });
  });

  it('returns 404 NOT_FOUND with uniform envelope for unknown API routes', async () => {
    const pool = { query: vi.fn() };
    const res = await request(createApp(pool)).get('/api/does-not-exist');

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
    expect(Array.isArray(res.body.error.details)).toBe(true);
  });

  it('returns 400 INVALID_JSON when request body has malformed JSON', async () => {
    const pool = { query: vi.fn() };
    const res = await request(createApp(pool))
      .post('/api/health')
      .set('Content-Type', 'application/json')
      .send('{"broken":');

    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });
});
