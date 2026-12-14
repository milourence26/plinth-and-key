import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { CartProvider, useCart } from '../context/CartContext.jsx';
import { CartDrawer } from './CartDrawer.jsx';

const numpad = {
  id: 2,
  slug: 'brass-weight-numpad-20',
  name: 'Brass Weight Numpad 20',
  priceCents: 8400,
  stockQty: 3,
  imageUrl: '/images/products/brass-weight-numpad-20.jpg',
};

function DrawerHarness() {
  const { addItem, openDrawer } = useCart();
  return (
    <>
      <button
        onClick={() => {
          addItem(numpad, 1);
          openDrawer();
        }}
      >
        seed-and-open
      </button>
      <CartDrawer />
    </>
  );
}

describe('CartDrawer', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('displays free-shipping progress, updates qty, unlocks free shipping at $150, and links to checkout', async () => {
    const user = userEvent.setup();
    render(
      <MemoryRouter>
        <CartProvider>
          <DrawerHarness />
        </CartProvider>
      </MemoryRouter>
    );

    await user.click(screen.getByText('seed-and-open'));

    const dialog = screen.getByRole('dialog');
    expect(dialog).toBeInTheDocument();
    expect(dialog).toHaveTextContent(/Add \$66\.00 more for free shipping/i);
    expect(screen.getByRole('link', { name: /Proceed to Checkout/i })).toHaveAttribute(
      'href',
      '/checkout'
    );

    await user.click(screen.getByRole('button', { name: /Increase quantity/i }));
    expect(screen.getByText(/Free shipping unlocked/i)).toBeInTheDocument();
    expect(screen.getAllByText('$168.00').length).toBeGreaterThan(0);

    await user.click(screen.getByRole('button', { name: /Remove Brass Weight Numpad 20/i }));
    expect(screen.getByText(/Your cart is empty/i)).toBeInTheDocument();
  });
});
