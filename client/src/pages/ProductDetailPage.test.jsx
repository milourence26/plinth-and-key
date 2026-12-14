import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { CartProvider } from '../context/CartContext.jsx';
import { CartDrawer } from '../components/CartDrawer.jsx';
import { api, ApiError } from '../lib/api.js';
import { ProductDetailPage } from './ProductDetailPage.jsx';

const detailProduct = {
  id: 2,
  sku: 'PK-KBD-002',
  slug: 'brass-weight-numpad-20',
  name: 'Brass Weight Numpad 20',
  tagline: 'Compact 20-key wireless numpad anchored by solid brass.',
  description: 'Engineered for spreadsheets and CAD shortcuts.',
  specs: {
    Keys: '20 keys + Rotary Encoder',
    Weight: '540 g',
  },
  priceCents: 8400,
  stockQty: 2,
  imageUrl: '/images/products/brass-weight-numpad-20.jpg',
  featured: true,
  categorySlug: 'keyboards',
  categoryName: 'Keyboards',
};

describe('ProductDetailPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('renders product specs, caps quantity at stockQty, and adds chosen qty to cart drawer', async () => {
    const user = userEvent.setup();
    vi.spyOn(api, 'getProduct').mockResolvedValue({ product: detailProduct });

    render(
      <MemoryRouter initialEntries={['/products/brass-weight-numpad-20']}>
        <CartProvider>
          <Routes>
            <Route path="/products/:slug" element={<ProductDetailPage />} />
          </Routes>
          <CartDrawer />
        </CartProvider>
      </MemoryRouter>
    );

    expect(await screen.findByRole('heading', { name: 'Brass Weight Numpad 20' })).toBeInTheDocument();
    expect(screen.getByText('20 keys + Rotary Encoder')).toBeInTheDocument();
    expect(screen.getByText('540 g')).toBeInTheDocument();

    const plusBtn = screen.getByRole('button', { name: /Increase quantity/i });
    await user.click(plusBtn);
    expect(screen.getByTestId('detail-qty')).toHaveTextContent('2');
    expect(plusBtn).toBeDisabled();

    await user.click(screen.getByRole('button', { name: /Add to Cart/i }));
    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveTextContent('$168.00');
  });

  it('shows a clean not-found state when product does not exist', async () => {
    vi.spyOn(api, 'getProduct').mockRejectedValue(
      new ApiError(404, 'PRODUCT_NOT_FOUND', 'Product not found')
    );

    render(
      <MemoryRouter initialEntries={['/products/missing-item']}>
        <CartProvider>
          <Routes>
            <Route path="/products/:slug" element={<ProductDetailPage />} />
          </Routes>
        </CartProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText(/Product not found/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Back to Catalog/i })).toHaveAttribute('href', '/');
  });
});
