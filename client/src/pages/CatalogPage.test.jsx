import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { CartProvider } from '../context/CartContext.jsx';
import { api } from '../lib/api.js';
import { CatalogPage } from './CatalogPage.jsx';

const mockCategories = [
  { id: 1, slug: 'keyboards', name: 'Keyboards', description: 'Boards', sortOrder: 1, productCount: 2 },
  { id: 2, slug: 'monitor-risers', name: 'Monitor Risers', description: 'Risers', sortOrder: 2, productCount: 1 },
];

const mockProducts = [
  {
    id: 1,
    sku: 'PK-KBD-001',
    slug: 'plinth-75-mechanical-keyboard',
    name: 'Plinth 75 Mechanical Keyboard',
    tagline: 'CNC-milled 75% gasket-mount keyboard.',
    priceCents: 18900,
    stockQty: 14,
    imageUrl: '/images/products/plinth-75-mechanical-keyboard.jpg',
    featured: true,
    categorySlug: 'keyboards',
    categoryName: 'Keyboards',
  },
  {
    id: 2,
    sku: 'PK-KBD-002',
    slug: 'brass-weight-numpad-20',
    name: 'Brass Weight Numpad 20',
    tagline: 'Compact 20-key wireless numpad.',
    priceCents: 8400,
    stockQty: 3,
    imageUrl: '/images/products/brass-weight-numpad-20.jpg',
    featured: true,
    categorySlug: 'keyboards',
    categoryName: 'Keyboards',
  },
  {
    id: 7,
    sku: 'PK-RSR-002',
    slug: 'anodized-single-display-riser',
    name: 'Anodized Single Display Riser',
    tagline: 'Bent 5mm aluminum monitor riser.',
    priceCents: 13800,
    stockQty: 0,
    imageUrl: '/images/products/anodized-single-display-riser.jpg',
    featured: false,
    categorySlug: 'monitor-risers',
    categoryName: 'Monitor Risers',
  },
];

describe('CatalogPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('renders products with stock pills and disables Add to Cart for out-of-stock items', async () => {
    vi.spyOn(api, 'getCategories').mockResolvedValue({ categories: mockCategories });
    vi.spyOn(api, 'getProducts').mockResolvedValue({ products: mockProducts });

    render(
      <MemoryRouter>
        <CartProvider>
          <CatalogPage />
        </CartProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('Plinth 75 Mechanical Keyboard')).toBeInTheDocument();
    expect(screen.getByText('In stock')).toBeInTheDocument();
    expect(screen.getByText('Only 3 left')).toBeInTheDocument();
    expect(screen.getByText('Out of stock')).toBeInTheDocument();

    expect(
      screen.getByRole('button', { name: /Out of stock — Anodized Single Display Riser/i })
    ).toBeDisabled();
  });

  it('refetches products when category, sort, in-stock toggle, or search changes', async () => {
    const user = userEvent.setup();
    vi.spyOn(api, 'getCategories').mockResolvedValue({ categories: mockCategories });
    const getProductsSpy = vi.spyOn(api, 'getProducts').mockResolvedValue({ products: mockProducts });

    render(
      <MemoryRouter>
        <CartProvider>
          <CatalogPage />
        </CartProvider>
      </MemoryRouter>
    );

    await screen.findByText('Plinth 75 Mechanical Keyboard');

    await user.click(screen.getByRole('button', { name: /Keyboards/i }));
    await waitFor(() => {
      expect(getProductsSpy).toHaveBeenCalledWith(
        expect.objectContaining({ category: 'keyboards' })
      );
    });

    await user.selectOptions(screen.getByLabelText(/Sort products/i), 'price_asc');
    await waitFor(() => {
      expect(getProductsSpy).toHaveBeenCalledWith(
        expect.objectContaining({ category: 'keyboards', sort: 'price_asc' })
      );
    });

    await user.click(screen.getByLabelText(/In stock only/i));
    await waitFor(() => {
      expect(getProductsSpy).toHaveBeenCalledWith(
        expect.objectContaining({ category: 'keyboards', sort: 'price_asc', inStock: true })
      );
    });

    await user.type(screen.getByPlaceholderText(/Search hardware/i), 'brass');
    await waitFor(
      () => {
        expect(getProductsSpy).toHaveBeenCalledWith(
          expect.objectContaining({ search: 'brass' })
        );
      },
      { timeout: 2000 }
    );
  });

  it('hides stale products when a subsequent filter refetch fails', async () => {
    const user = userEvent.setup();
    vi.spyOn(api, 'getCategories').mockResolvedValue({ categories: mockCategories });
    vi.spyOn(api, 'getProducts')
      .mockResolvedValueOnce({ products: mockProducts })
      .mockRejectedValueOnce(new Error('Network offline'));

    render(
      <MemoryRouter>
        <CartProvider>
          <CatalogPage />
        </CartProvider>
      </MemoryRouter>
    );

    expect(await screen.findByText('Plinth 75 Mechanical Keyboard')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /Keyboards/i }));

    expect(await screen.findByText(/Could not load the catalog/i)).toBeInTheDocument();
    expect(screen.queryByText('Plinth 75 Mechanical Keyboard')).not.toBeInTheDocument();
  });
});
