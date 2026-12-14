export class ApiError extends Error {
  constructor(status, code, message, details = []) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

function buildQuery(params = {}) {
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '' || value === false) {
      continue;
    }
    searchParams.set(key, String(value));
  }
  const qs = searchParams.toString();
  return qs ? `?${qs}` : '';
}

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  let body = null;
  try {
    body = await res.json();
  } catch {
    body = null;
  }

  if (!res.ok) {
    const err = body?.error;
    throw new ApiError(
      res.status,
      err?.code || 'REQUEST_FAILED',
      err?.message || `Request failed with status ${res.status}`,
      err?.details || []
    );
  }

  return body;
}

export const api = {
  getHealth: () => request('/api/health'),
  getCategories: () => request('/api/categories'),
  getProducts: (params = {}) => request(`/api/products${buildQuery(params)}`),
  getProduct: (slug) => request(`/api/products/${encodeURIComponent(slug)}`),
  createOrder: (payload) =>
    request('/api/orders', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  getOrders: (params = {}) => request(`/api/orders${buildQuery(params)}`),
  getOrder: (orderNumber) => request(`/api/orders/${encodeURIComponent(orderNumber)}`),
  updateOrderStatus: (orderNumber, status) =>
    request(`/api/orders/${encodeURIComponent(orderNumber)}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    }),
};
