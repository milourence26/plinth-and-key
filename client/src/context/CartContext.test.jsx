import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CartProvider, useCart, CART_STORAGE_KEY } from './CartContext.jsx';

const kb = {
  id: 1,
  slug: 'plinth-75-mechanical-keyboard',
  name: 'Plinth 75 Mechanical Keyboard',
  priceCents: 18900,
  stockQty: 3,
  imageUrl: '/images/products/plinth-75-mechanical-keyboard.jpg',
};

const tray = {
  id: 2,
  slug: 'weighted-cable-anchor-tray',
  name: 'Weighted Cable Anchor & Tray',
  priceCents: 3800,
  stockQty: 5,
  imageUrl: '/images/products/weighted-cable-anchor-tray.jpg',
};

function CartHarness() {
  const cart = useCart();
  return (
    <div>
      <div data-testid="count">{cart.itemCount}</div>
      <div data-testid="subtotal">{cart.subtotalCents}</div>
      <div data-testid="items">{JSON.stringify(cart.items.map((i) => [i.productId, i.quantity]))}</div>
      <button onClick={() => cart.addItem(kb, 2)}>add-kb-2</button>
      <button onClick={() => cart.addItem(kb, 5)}>add-kb-5</button>
      <button onClick={() => cart.addItem(tray, 1)}>add-tray-1</button>
      <button
        onClick={() =>
          cart.syncWithShortages([
            { productId: 1, available: 2 },
            { productId: 2, available: 0 },
          ])
        }
      >
        sync-shortages
      </button>
      <button onClick={() => cart.clearCart()}>clear</button>
    </div>
  );
}

describe('CartContext', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('adds items, caps quantity at stockQty, persists to localStorage, and computes totals', async () => {
    const user = userEvent.setup();
    render(
      <CartProvider>
        <CartHarness />
      </CartProvider>
    );

    await user.click(screen.getByText('add-kb-2'));
    expect(screen.getByTestId('count')).toHaveTextContent('2');
    expect(screen.getByTestId('subtotal')).toHaveTextContent('37800');

    await user.click(screen.getByText('add-kb-5'));
    expect(screen.getByTestId('count')).toHaveTextContent('3');

    const stored = JSON.parse(localStorage.getItem(CART_STORAGE_KEY));
    expect(stored).toHaveLength(1);
    expect(stored[0].quantity).toBe(3);
  });

  it('recovers safely to an empty cart when localStorage contains corrupt JSON', () => {
    localStorage.setItem(CART_STORAGE_KEY, '{corrupt-json');

    render(
      <CartProvider>
        <CartHarness />
      </CartProvider>
    );

    expect(screen.getByTestId('count')).toHaveTextContent('0');
    expect(screen.getByTestId('items')).toHaveTextContent('[]');
  });

  it('sanitizes tampered localStorage entries (bad stockQty, negative priceCents, duplicate IDs) without NaN', async () => {
    const user = userEvent.setup();
    localStorage.setItem(
      CART_STORAGE_KEY,
      JSON.stringify([
        { productId: 1, slug: 'a', name: 'Valid A', priceCents: 5000, stockQty: 'bad', quantity: 2 },
        { productId: 1, slug: 'a', name: 'Valid A dup', priceCents: 5000, stockQty: 5, quantity: 1 },
        { productId: 2, slug: 'b', name: 'Negative', priceCents: -100, stockQty: 5, quantity: 1 },
        { productId: 3, slug: 'c', name: 'Zero stock', priceCents: 4000, stockQty: 0, quantity: 1 },
      ])
    );

    function SanitizedHarness() {
      const cart = useCart();
      return (
        <div>
          <div data-testid="items">{JSON.stringify(cart.items.map((i) => [i.productId, i.quantity, i.stockQty]))}</div>
          <div data-testid="subtotal">{cart.subtotalCents}</div>
          <button onClick={() => cart.updateQuantity(1, 4)}>bump-1</button>
        </div>
      );
    }

    render(
      <CartProvider>
        <SanitizedHarness />
      </CartProvider>
    );

    // Product 1 merged to qty 3 with finite sanitized stockQty (<=20); negative priceCents & zero stockQty rejected
    expect(screen.getByTestId('items')).toHaveTextContent('[[1,3,20]]');
    expect(screen.getByTestId('subtotal')).toHaveTextContent('15000');

    await user.click(screen.getByText('bump-1'));
    expect(screen.getByTestId('subtotal')).toHaveTextContent('20000');
  });

  it('clamps or removes cart items via syncWithShortages', async () => {
    const user = userEvent.setup();
    render(
      <CartProvider>
        <CartHarness />
      </CartProvider>
    );

    await user.click(screen.getByText('add-kb-5'));
    await user.click(screen.getByText('add-tray-1'));
    expect(screen.getByTestId('items')).toHaveTextContent('[[1,3],[2,1]]');

    await user.click(screen.getByText('sync-shortages'));
    expect(screen.getByTestId('items')).toHaveTextContent('[[1,2]]');
    expect(screen.getByTestId('subtotal')).toHaveTextContent('37800');
  });
});
