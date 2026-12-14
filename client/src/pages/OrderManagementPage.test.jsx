import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { api } from '../lib/api.js';
import { OrderManagementPage } from './OrderManagementPage.jsx';

const pendingOrderSummary = {
  id: 3,
  orderNumber: 'PK-20261214-1003',
  customerName: 'Camila Ortiz',
  customerEmail: 'camila.ortiz@example.com',
  shippingAddress: '75 Linden Street, Suite 200',
  shippingCity: 'Austin',
  shippingPostalCode: '78701',
  shippingCountry: 'United States',
  paymentMethod: 'Simulated Bank Transfer (Demo)',
  subtotalCents: 12200,
  shippingCents: 1200,
  taxCents: 976,
  totalCents: 14376,
  status: 'pending',
  itemCount: 2,
  createdAt: '2026-12-14T09:05:00.000Z',
};

const deliveredOrderSummary = {
  id: 1,
  orderNumber: 'PK-20261210-1001',
  customerName: 'Hannah Reyes',
  customerEmail: 'hannah.reyes@example.com',
  shippingAddress: '418 Cedar Ridge Ave',
  shippingCity: 'Portland',
  shippingPostalCode: '97205',
  shippingCountry: 'United States',
  paymentMethod: 'Simulated Card (•••• 4242)',
  subtotalCents: 25300,
  shippingCents: 0,
  taxCents: 2024,
  totalCents: 27324,
  status: 'delivered',
  itemCount: 2,
  createdAt: '2026-12-10T10:15:00.000Z',
};

const pendingOrderFull = {
  ...pendingOrderSummary,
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
};

const deliveredOrderFull = {
  ...deliveredOrderSummary,
  items: [
    {
      productId: 1,
      productName: 'Plinth 75 Mechanical Keyboard',
      productSku: 'PK-KBD-001',
      unitPriceCents: 18900,
      quantity: 1,
      lineTotalCents: 18900,
    },
  ],
};

const summaryData = {
  totalOrders: 2,
  grossRevenueCents: 41700,
  countsByStatus: {
    pending: 1,
    paid: 0,
    processing: 0,
    shipped: 0,
    delivered: 1,
    cancelled: 0,
  },
};

function renderAdmin(initialEntry = '/admin/orders') {
  return render(
    <MemoryRouter initialEntries={[initialEntry]}>
      <Routes>
        <Route path="/admin/orders" element={<OrderManagementPage />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('OrderManagementPage', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('renders KPI summary cards, lists orders, and refetches on status tab click', async () => {
    const user = userEvent.setup();
    const getOrdersSpy = vi.spyOn(api, 'getOrders').mockResolvedValue({
      orders: [pendingOrderSummary, deliveredOrderSummary],
      summary: summaryData,
    });

    renderAdmin();

    expect(await screen.findByText('PK-20261214-1003')).toBeInTheDocument();
    expect(screen.getByTestId('kpi-total-orders')).toHaveTextContent('2');
    expect(screen.getByTestId('kpi-gross-revenue')).toHaveTextContent('$417.00');

    await user.click(screen.getByRole('button', { name: /^Pending/i }));
    await waitFor(() => {
      expect(getOrdersSpy).toHaveBeenCalledWith(
        expect.objectContaining({ status: 'pending' })
      );
    });
  });

  it('auto-opens highlighted order, transitions status via PATCH, and locks terminal orders', async () => {
    const user = userEvent.setup();
    vi.spyOn(api, 'getOrders').mockResolvedValue({
      orders: [pendingOrderSummary, deliveredOrderSummary],
      summary: summaryData,
    });
    vi.spyOn(api, 'getOrder').mockImplementation(async (num) => ({
      order: num === 'PK-20261210-1001' ? deliveredOrderFull : pendingOrderFull,
    }));
    const patchSpy = vi.spyOn(api, 'updateOrderStatus').mockResolvedValue({
      order: { ...pendingOrderFull, status: 'cancelled' },
    });

    renderAdmin('/admin/orders?highlight=PK-20261214-1003');

    const dialog = await screen.findByRole('dialog');
    expect(dialog).toHaveTextContent('Brass Weight Numpad 20');
    expect(dialog).toHaveTextContent('75 Linden Street, Suite 200');

    await user.click(screen.getByRole('button', { name: /Cancel & Restock/i }));
    expect(patchSpy).toHaveBeenCalledWith('PK-20261214-1003', 'cancelled');

    await waitFor(() => {
      expect(screen.getByRole('dialog')).toHaveTextContent(/Final status/i);
    });
    expect(screen.queryByRole('button', { name: /Mark as Paid/i })).not.toBeInTheDocument();
  });

  it('keeps error visible in drawer when inspecting an order fails and hides stale orders on list error', async () => {
    const user = userEvent.setup();
    vi.spyOn(api, 'getOrders')
      .mockResolvedValueOnce({
        orders: [pendingOrderSummary],
        summary: summaryData,
      })
      .mockRejectedValueOnce(new Error('DB temporarily unavailable'));
    vi.spyOn(api, 'getOrder').mockRejectedValue(new Error('Order not found: PK-MISSING'));

    renderAdmin('/admin/orders?highlight=PK-MISSING');

    const dialog = await screen.findByRole('dialog');
    await waitFor(() => {
      expect(dialog).toHaveTextContent(/Order not found: PK-MISSING/i);
    });

    await user.click(screen.getByRole('button', { name: /Close order details/i }));
    await user.click(screen.getByRole('button', { name: /^Pending/i }));

    expect(await screen.findByText(/DB temporarily unavailable/i)).toBeInTheDocument();
    expect(screen.queryByText('PK-20261214-1003')).not.toBeInTheDocument();
  });
});
