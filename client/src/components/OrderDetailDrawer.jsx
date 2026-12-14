import { useEffect } from 'react';
import { PackageCheck, RotateCcw, X } from 'lucide-react';
import { formatCents, formatDate } from '../lib/format.js';
import { StatusBadge } from './StatusBadge.jsx';

const NEXT_ACTIONS = {
  pending: [
    { status: 'paid', label: 'Mark as Paid', tone: 'primary' },
    { status: 'processing', label: 'Start Processing', tone: 'secondary' },
    { status: 'cancelled', label: 'Cancel & Restock', tone: 'danger' },
  ],
  paid: [
    { status: 'processing', label: 'Start Processing', tone: 'primary' },
    { status: 'shipped', label: 'Mark as Shipped', tone: 'secondary' },
    { status: 'cancelled', label: 'Cancel & Restock', tone: 'danger' },
  ],
  processing: [
    { status: 'shipped', label: 'Mark as Shipped', tone: 'primary' },
    { status: 'delivered', label: 'Mark as Delivered', tone: 'secondary' },
    { status: 'cancelled', label: 'Cancel & Restock', tone: 'danger' },
  ],
  shipped: [{ status: 'delivered', label: 'Mark as Delivered', tone: 'primary' }],
  delivered: [],
  cancelled: [],
};

export function OrderDetailDrawer({
  order,
  loading,
  updating,
  error,
  onClose,
  onTransition,
}) {
  const isOpen = Boolean(order || loading || error);

  useEffect(() => {
    if (!isOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const actions = order ? NEXT_ACTIONS[order.status] || [] : [];

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="animate-fade-in fixed inset-0 bg-[#1C1B18]/40 backdrop-blur-xs"
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Order details"
        className="animate-drawer-in relative z-10 flex h-full w-full max-w-lg flex-col border-l border-[#E4DFD5] bg-[#F7F5F0] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#E4DFD5] bg-white px-6 py-4">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-[#6B665C]">
              Order Record
            </p>
            <h2 className="font-mono text-base font-semibold text-[#1C1B18]">
              {order ? order.orderNumber : loading ? 'Loading...' : 'Order Unavailable'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order details"
            className="rounded-lg p-1.5 text-[#6B665C] hover:bg-[#EFECE5] hover:text-[#1C1B18] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {loading ? (
            <p className="py-12 text-center text-sm text-[#6B665C]">Loading order details...</p>
          ) : !order ? (
            <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-4 text-sm text-red-800">
              {error || 'Order details could not be loaded.'}
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex items-center justify-between rounded-xl border border-[#E4DFD5] bg-white p-4">
                <div>
                  <p className="text-xs text-[#6B665C]">Placed {formatDate(order.createdAt)}</p>
                  <p className="mt-0.5 text-sm font-medium text-[#1C1B18]">{order.paymentMethod}</p>
                </div>
                <StatusBadge status={order.status} />
              </div>

              {error && (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
                  {error}
                </div>
              )}

              <div className="rounded-xl border border-[#E4DFD5] bg-white p-4">
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#6B665C]">
                  Status Workflow
                </h3>
                {actions.length === 0 ? (
                  <p className="mt-2 flex items-center gap-2 text-xs text-[#6B665C]">
                    <PackageCheck className="h-4 w-4 text-emerald-700" />
                    Final status — no further transitions available.
                  </p>
                ) : (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {actions.map((action) => {
                      const cls =
                        action.tone === 'primary'
                          ? 'bg-[#A85A34] text-white hover:bg-[#8C4726]'
                          : action.tone === 'danger'
                          ? 'border border-red-200 bg-red-50 text-red-800 hover:bg-red-100'
                          : 'border border-[#E4DFD5] bg-[#F7F5F0] text-[#1C1B18] hover:bg-[#EFECE5]';
                      return (
                        <button
                          key={action.status}
                          type="button"
                          disabled={updating}
                          onClick={() => onTransition(order.orderNumber, action.status)}
                          className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition disabled:opacity-50 cursor-pointer ${cls}`}
                        >
                          {action.tone === 'danger' && <RotateCcw className="h-3.5 w-3.5" />}
                          {action.label}
                        </button>
                      );
                    })}
                  </div>
                )}
                {actions.some((a) => a.status === 'cancelled') && (
                  <p className="mt-2 text-[11px] text-[#6B665C]">
                    Cancelling before shipment automatically restores item quantities in MySQL.
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-[#E4DFD5] bg-white p-4">
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#6B665C]">
                  Customer &amp; Shipping
                </h3>
                <p className="mt-2 text-sm font-semibold text-[#1C1B18]">{order.customerName}</p>
                <p className="text-xs text-[#6B665C]">{order.customerEmail}</p>
                <p className="mt-2 text-xs text-[#3D3A34]">{order.shippingAddress}</p>
                <p className="text-xs text-[#3D3A34]">
                  {order.shippingCity}, {order.shippingPostalCode}, {order.shippingCountry}
                </p>
                {order.notes && (
                  <p className="mt-2 rounded-lg bg-[#F7F5F0] px-3 py-2 text-xs italic text-[#6B665C]">
                    “{order.notes}”
                  </p>
                )}
              </div>

              <div className="rounded-xl border border-[#E4DFD5] bg-white p-4">
                <h3 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#6B665C]">
                  Line Items
                </h3>
                <ul className="mt-3 divide-y divide-[#EFECE5]">
                  {(order.items || []).map((item) => (
                    <li key={item.productId} className="flex items-center justify-between py-2.5 text-sm">
                      <div>
                        <p className="font-medium text-[#1C1B18]">{item.productName}</p>
                        <p className="font-mono text-[11px] text-[#6B665C]">
                          {item.productSku} · {item.quantity} × {formatCents(item.unitPriceCents)}
                        </p>
                      </div>
                      <p className="font-mono font-semibold text-[#1C1B18] tabular-nums">
                        {formatCents(item.lineTotalCents)}
                      </p>
                    </li>
                  ))}
                </ul>
                <dl className="mt-3 space-y-1.5 border-t border-[#E4DFD5] pt-3 text-xs">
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
                  <div className="flex justify-between border-t border-[#E4DFD5] pt-2 text-sm font-semibold">
                    <dt>Total</dt>
                    <dd className="font-mono tabular-nums">{formatCents(order.totalCents)}</dd>
                  </div>
                </dl>
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
