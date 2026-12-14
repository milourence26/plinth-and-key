import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ClipboardList, Store } from 'lucide-react';
import { api } from '../lib/api.js';
import { formatCents, formatDate } from '../lib/format.js';
import { StatusBadge } from '../components/StatusBadge.jsx';

export function OrderConfirmationPage() {
  const { orderNumber } = useParams();
  const location = useLocation();
  const initialOrder = location.state?.order || null;

  const [order, setOrder] = useState(initialOrder);
  const [loading, setLoading] = useState(!initialOrder);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (initialOrder && initialOrder.orderNumber === orderNumber) {
      setOrder(initialOrder);
      setLoading(false);
      return undefined;
    }

    let active = true;
    setLoading(true);
    setError(null);

    api
      .getOrder(orderNumber)
      .then((data) => {
        if (active) {
          setOrder(data.order);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Order not found.');
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [orderNumber, initialOrder]);

  if (loading) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center text-sm text-[#6B665C]">
        Loading order receipt...
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <h1 className="font-serif text-3xl text-[#1C1B18]">Order not found</h1>
        <p className="mt-2 text-sm text-[#6B665C]">{error}</p>
        <Link
          to="/"
          className="mt-6 inline-block rounded-lg bg-[#1C1B18] px-5 py-2.5 text-sm font-semibold text-white"
        >
          Back to Store
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-[#E4DFD5] bg-white p-6 sm:p-8">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div className="flex-1">
            <p className="font-mono text-xs uppercase tracking-[0.16em] text-emerald-800">
              Simulated Order Confirmed
            </p>
            <h1 className="mt-1 font-serif text-3xl text-[#1C1B18]">
              Thank you, {order.customerName}
            </h1>
            <p className="mt-1 text-sm text-[#6B665C]">
              Your order has been persisted to MySQL and inventory has been updated atomically.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-4 rounded-xl border border-[#E4DFD5] bg-[#F7F5F0] p-4 sm:grid-cols-3">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#6B665C]">
              Order Number
            </p>
            <p className="mt-1 font-mono text-sm font-semibold text-[#1C1B18]">
              {order.orderNumber}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#6B665C]">Date</p>
            <p className="mt-1 text-sm font-medium text-[#1C1B18]">{formatDate(order.createdAt)}</p>
          </div>
          <div>
            <p className="text-[11px] font-mono uppercase tracking-wider text-[#6B665C]">Status</p>
            <div className="mt-1">
              <StatusBadge status={order.status} />
            </div>
          </div>
        </div>

        <div className="mt-6 grid gap-6 border-b border-[#E4DFD5] pb-6 sm:grid-cols-2">
          <div>
            <h2 className="font-mono text-xs uppercase tracking-wider text-[#6B665C]">
              Shipping Destination
            </h2>
            <p className="mt-2 text-sm font-medium text-[#1C1B18]">{order.customerName}</p>
            <p className="text-sm text-[#6B665C]">{order.shippingAddress}</p>
            <p className="text-sm text-[#6B665C]">
              {order.shippingCity}, {order.shippingPostalCode}
            </p>
            <p className="text-sm text-[#6B665C]">{order.shippingCountry}</p>
          </div>
          <div>
            <h2 className="font-mono text-xs uppercase tracking-wider text-[#6B665C]">
              Payment &amp; Contact
            </h2>
            <p className="mt-2 text-sm font-medium text-[#1C1B18]">{order.paymentMethod}</p>
            <p className="text-sm text-[#6B665C]">{order.customerEmail}</p>
            {order.notes && (
              <p className="mt-2 text-xs italic text-[#6B665C]">Note: {order.notes}</p>
            )}
          </div>
        </div>

        <div className="mt-6">
          <h2 className="font-mono text-xs uppercase tracking-wider text-[#6B665C]">Items</h2>
          <ul className="mt-3 divide-y divide-[#EFECE5]">
            {(order.items || []).map((item) => (
              <li key={item.productId} className="flex items-center justify-between py-3 text-sm">
                <div>
                  <p className="font-medium text-[#1C1B18]">{item.productName}</p>
                  <p className="font-mono text-xs text-[#6B665C]">
                    {item.productSku} · Qty {item.quantity} × {formatCents(item.unitPriceCents)}
                  </p>
                </div>
                <p className="font-mono font-semibold text-[#1C1B18] tabular-nums">
                  {formatCents(item.lineTotalCents)}
                </p>
              </li>
            ))}
          </ul>

          <dl className="mt-4 space-y-2 border-t border-[#E4DFD5] pt-4 text-sm">
            <div className="flex justify-between">
              <dt className="text-[#6B665C]">Subtotal</dt>
              <dd className="font-mono tabular-nums">{formatCents(order.subtotalCents)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#6B665C]">Shipping</dt>
              <dd className="font-mono tabular-nums">
                {order.shippingCents === 0 ? 'Free' : formatCents(order.shippingCents)}
              </dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[#6B665C]">Tax (8%)</dt>
              <dd className="font-mono tabular-nums">{formatCents(order.taxCents)}</dd>
            </div>
            <div className="flex justify-between border-t border-[#E4DFD5] pt-3 text-base font-semibold">
              <dt>Total</dt>
              <dd className="font-mono tabular-nums">{formatCents(order.totalCents)}</dd>
            </div>
          </dl>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            to={`/admin/orders?highlight=${encodeURIComponent(order.orderNumber)}`}
            className="inline-flex items-center gap-2 rounded-lg bg-[#A85A34] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#8C4726]"
          >
            <ClipboardList className="h-4 w-4" />
            Manage This Order
            <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-2 rounded-lg border border-[#E4DFD5] bg-white px-5 py-2.5 text-sm font-semibold text-[#1C1B18] transition hover:bg-[#F7F5F0]"
          >
            <Store className="h-4 w-4" />
            Back to Store
          </Link>
        </div>
      </div>
    </div>
  );
}
