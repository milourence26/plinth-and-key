import { describe, it, expect, vi, afterEach } from 'vitest';
import { formatCents, formatDate } from './format.js';
import { api, ApiError } from './api.js';

describe('format helpers & API client', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('formats integer cents into USD strings', () => {
    expect(formatCents(0)).toBe('$0.00');
    expect(formatCents(14999)).toBe('$149.99');
    expect(formatCents(18900)).toBe('$189.00');
  });

  it('formats ISO date strings cleanly', () => {
    expect(formatDate('2026-12-14T09:05:00.000Z')).toMatch(/Dec 14, 2026/);
  });

  it('api.getProducts builds query string from non-empty params', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: true,
      json: async () => ({ products: [] }),
    });

    await api.getProducts({ category: 'keyboards', search: 'brass', inStock: true, sort: '' });

    expect(fetchSpy).toHaveBeenCalledWith(
      '/api/products?category=keyboards&search=brass&inStock=true',
      expect.objectContaining({ headers: expect.any(Object) })
    );
  });

  it('throws ApiError preserving status, code, message, and details on non-2xx responses', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({
      ok: false,
      status: 409,
      json: async () => ({
        error: {
          code: 'INSUFFICIENT_STOCK',
          message: 'Some items exceed stock',
          details: [{ productId: 1, productName: 'Plinth 75', requested: 4, available: 2 }],
        },
      }),
    });

    await expect(api.createOrder({ items: [] })).rejects.toMatchObject({
      name: 'ApiError',
      status: 409,
      code: 'INSUFFICIENT_STOCK',
      message: 'Some items exceed stock',
      details: [{ productId: 1, productName: 'Plinth 75', requested: 4, available: 2 }],
    });
    expect(new ApiError(400, 'VALIDATION_ERROR', 'Bad')).toBeInstanceOf(Error);
  });
});
