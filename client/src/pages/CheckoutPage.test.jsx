import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { CartProvider, CART_STORAGE_KEY } from '../context/CartContext.jsx';
import { api, ApiError } from '../lib/api.js';
import { CheckoutPage } from './CheckoutPage.jsx';
import { OrderConfirmationPage } from './OrderConfirmationPage.jsx';

function seedCart(items) {
  localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
}

function renderCheckout() {
  return render(
    <MemoryRouter initialEntries={['/checkout']}>
      <CartProvider>
        <Routes>
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/orders/:orderNumber" element={<OrderConfirmationPage />} />
          <Route path="/" element={<div>Storefront Home</div>} />
        </Routes>
      </CartProvider>
    </MemoryRouter>
  );
}

describe('CheckoutPage & OrderConfirmationPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('shows an empty cart message with link back to shop when cart has no items', () => {
    renderCheckout();
    expect(screen.getByText(/Your cart is empty/i)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Browse Catalog/i })).toHaveAttribute('href', '/');
  });

  it('displays accurate pricing, disables submit while pending, clears cart, and navigates to receipt', async () => {
    const user = userEvent.setup();
    seedCart([
      {
        productId: 2,
        slug: 'brass-weight-numpad-20',
        name: 'Brass Weight Numpad 20',
        priceCents: 8400,
        stockQty: 3,
        imageUrl: '/images/products/brass-weight-numpad-20.jpg',
        quantity: 1,
      },
    ]);

    let resolveOrder;
    const createOrderSpy = vi.spyOn(api, 'createOrder').mockImplementation(
      () =>
        new Promise((resolve) => {
          resolveOrder = resolve;
        })
    );

    renderCheckout();

    // $84.00 subtotal + $12.00 shipping + $6.72 tax = $102.72
    expect(screen.getByTestId('summary-subtotal')).toHaveTextContent('$84.00');
    expect(screen.getByTestId('summary-shipping')).toHaveTextContent('$12.00');
    expect(screen.getByTestId('summary-tax')).toHaveTextContent('$6.72');
    expect(screen.getByTestId('summary-total')).toHaveTextContent('$102.72');

    await user.type(screen.getByLabelText(/Full name/i), 'Jordan Vance');
    await user.type(screen.getByLabelText(/Email address/i), 'jordan@example.com');
    await user.type(screen.getByLabelText(/Street address/i), '304 Alder Lane');
    await user.type(screen.getByLabelText(/City/i), 'Portland');
    await user.type(screen.getByLabelText(/Postal code/i), '97205');

    const submitBtn = screen.getByRole('button', { name: /Place Simulated Order/i });
    await user.click(submitBtn);

    expect(submitBtn).toBeDisabled();
    expect(createOrderSpy).toHaveBeenCalledTimes(1);

    resolveOrder({
      order: {
        orderNumber: 'PK-20261214-ABCD',
        customerName: 'Jordan Vance',
        customerEmail: 'jordan@example.com',
        shippingAddress: '304 Alder Lane',
        shippingCity: 'Portland',
        shippingPostalCode: '97205',
        shippingCountry: 'United States',
        paymentMethod: 'Simulated Card (•••• 4242)',
        subtotalCents: 8400,
        shippingCents: 1200,
        taxCents: 672,
        totalCents: 10272,
        status: 'pending',
        createdAt: '2026-12-14T10:00:00.000Z',
        items: [
          {
            productId: 2,
            productName: 'Brass Weight Numpad 20',
            productSku: 'PK-KBD-002',
            unitPriceCents: 8400,
            quantity: 1,
            lineTotalCents: 8400,
          },
        ],
      },
    });

    expect(await screen.findByText('PK-20261214-ABCD')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Manage This Order/i })).toHaveAttribute(
      'href',
      '/admin/orders?highlight=PK-20261214-ABCD'
    );
    expect(JSON.parse(localStorage.getItem(CART_STORAGE_KEY))).toEqual([]);
  });

  it('displays 409 INSUFFICIENT_STOCK shortages and syncs cart quantities in one click', async () => {
    const user = userEvent.setup();
    seedCart([
      {
        productId: 1,
        slug: 'plinth-75-mechanical-keyboard',
        name: 'Plinth 75 Mechanical Keyboard',
        priceCents: 18900,
        stockQty: 4,
        imageUrl: '/images/products/plinth-75-mechanical-keyboard.jpg',
        quantity: 4,
      },
    ]);

    vi.spyOn(api, 'createOrder').mockRejectedValue(
      new ApiError(409, 'INSUFFICIENT_STOCK', 'Some items exceed stock', [
        {
          productId: 1,
          productName: 'Plinth 75 Mechanical Keyboard',
          requested: 4,
          available: 2,
        },
      ])
    );

    renderCheckout();

    await user.type(screen.getByLabelText(/Full name/i), 'Jordan Vance');
    await user.type(screen.getByLabelText(/Email address/i), 'jordan@example.com');
    await user.type(screen.getByLabelText(/Street address/i), '304 Alder Lane');
    await user.type(screen.getByLabelText(/City/i), 'Portland');
    await user.type(screen.getByLabelText(/Postal code/i), '97205');

    await user.click(screen.getByRole('button', { name: /Place Simulated Order/i }));

    expect(await screen.findByText(/only 2 left/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Sync Cart to Available Stock/i }));

    await waitFor(() => {
      expect(screen.getByTestId('summary-subtotal')).toHaveTextContent('$378.00');
    });
    expect(screen.queryByText(/Sync Cart to Available Stock/i)).not.toBeInTheDocument();
  });
});
