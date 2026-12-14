import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, CreditCard, Landmark, Lock, ShoppingBag } from 'lucide-react';
import {
  FLAT_SHIPPING_CENTS,
  FREE_SHIPPING_THRESHOLD_CENTS,
  TAX_RATE,
  useCart,
} from '../context/CartContext.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../lib/api.js';
import { formatCents } from '../lib/format.js';

const PAYMENT_OPTIONS = [
  {
    value: 'Simulated Card (•••• 4242)',
    label: 'Simulated Credit Card',
    hint: 'Demo card ending in 4242 — no real payment details collected or charged.',
    icon: CreditCard,
  },
  {
    value: 'Simulated Bank Transfer (Demo)',
    label: 'Simulated Bank Transfer',
    hint: 'Creates a pending order immediately for Order Management testing.',
    icon: Landmark,
  },
];

export function CheckoutPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { items, subtotalCents, syncWithShortages, clearCart } = useCart();

  const [form, setForm] = useState({
    customerName: user?.name || '',
    customerEmail: user?.email || '',
    shippingAddress: '',
    shippingCity: '',
    shippingPostalCode: '',
    shippingCountry: 'United States',
    paymentMethod: PAYMENT_OPTIONS[0].value,
    notes: '',
  });

  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [errorMessage, setErrorMessage] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [shortages, setShortages] = useState([]);

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[#DFE3DA] bg-white">
          <ShoppingBag className="h-6 w-6 text-[#5E6B61]" />
        </div>
        <h1 className="font-serif text-3xl text-[#1A221D]">Your cart is empty</h1>
        <p className="mt-2 text-sm text-[#5E6B61]">
          Add workspace hardware to your cart before proceeding to simulated checkout.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#1A221D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2F5D4A]"
        >
          <ArrowLeft className="h-4 w-4" />
          Browse Catalog
        </Link>
      </div>
    );
  }

  const shippingCents = subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS ? 0 : FLAT_SHIPPING_CENTS;
  const taxCents = Math.round(subtotalCents * TAX_RATE);
  const totalCents = subtotalCents + shippingCents + taxCents;

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
  };

  const handleSyncShortages = () => {
    syncWithShortages(shortages);
    setShortages([]);
    setErrorMessage(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submittingRef.current || submitting) return;

    submittingRef.current = true;
    setSubmitting(true);
    setErrorMessage(null);
    setFieldErrors({});
    setShortages([]);

    try {
      const data = await api.createOrder({
        ...form,
        items: items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
        })),
      });

      clearCart();
      navigate(`/orders/${data.order.orderNumber}`, {
        state: { order: data.order },
      });
    } catch (err) {
      if (err.code === 'INSUFFICIENT_STOCK' && Array.isArray(err.details)) {
        setShortages(err.details);
        setErrorMessage(err.message);
      } else if (err.code === 'PRODUCT_NOT_FOUND' && Array.isArray(err.details)) {
        const mappedShortages = err.details.map((d) => {
          const cartItem = items.find((i) => i.productId === Number(d.productId));
          return {
            productId: Number(d.productId),
            productName: cartItem?.name || `Product #${d.productId}`,
            requested: cartItem?.quantity || 1,
            available: 0,
          };
        });
        setShortages(mappedShortages);
        setErrorMessage(err.message);
      } else if (err.code === 'VALIDATION_ERROR' && Array.isArray(err.details)) {
        const mapped = {};
        for (const issue of err.details) {
          if (issue.field) mapped[issue.field] = issue.message;
        }
        setFieldErrors(mapped);
        setErrorMessage(err.message);
      } else {
        setErrorMessage(err.message || 'Checkout failed. Please try again.');
      }
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <Link
        to="/"
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5E6B61] hover:text-[#1A221D]"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back to Catalog
      </Link>

      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="font-serif text-3xl text-[#1A221D] sm:text-4xl">Simulated Checkout</h1>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EAECE5] px-3 py-1 text-xs font-medium text-[#5E6B61]">
          <Lock className="h-3.5 w-3.5 text-[#2F5D4A]" />
          Portfolio Demo — No real charge
        </span>
      </div>

      {shortages.length > 0 && (
        <div
          role="alert"
          className="mt-6 rounded-2xl border border-amber-300 bg-amber-50 p-5"
        >
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" />
            <div className="flex-1">
              <p className="text-sm font-semibold text-amber-950">
                Inventory changed since you added items to your cart
              </p>
              <ul className="mt-2 space-y-1 text-xs text-amber-900">
                {shortages.map((s) => (
                  <li key={s.productId}>
                    <strong>{s.productName}</strong>: requested {s.requested},{' '}
                    {s.available === 0 ? 'currently out of stock' : `only ${s.available} left`}.
                  </li>
                ))}
              </ul>
              <button
                type="button"
                onClick={handleSyncShortages}
                className="mt-3 rounded-lg bg-amber-900 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-950 cursor-pointer"
              >
                Sync Cart to Available Stock
              </button>
            </div>
          </div>
        </div>
      )}

      {errorMessage && shortages.length === 0 && (
        <div role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {errorMessage}
        </div>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <form onSubmit={handleSubmit} className="space-y-6 lg:col-span-7">
          <div className="rounded-2xl border border-[#DFE3DA] bg-white p-6">
            <h2 className="text-base font-semibold text-[#1A221D]">Contact &amp; Shipping</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="customerName" className="block text-xs font-semibold text-[#1A221D]">
                  Full name
                </label>
                <input
                  id="customerName"
                  type="text"
                  required
                  value={form.customerName}
                  onChange={(e) => updateField('customerName', e.target.value)}
                  placeholder="Jordan Vance"
                  className="mt-1.5 w-full rounded-lg border border-[#DFE3DA] bg-[#F4F5F0] px-3.5 py-2.5 text-sm focus:border-[#2F5D4A] focus:bg-white focus:outline-none"
                />
                {fieldErrors.customerName && (
                  <p className="mt-1 text-xs text-red-700">{fieldErrors.customerName}</p>
                )}
              </div>

              <div>
                <label htmlFor="customerEmail" className="block text-xs font-semibold text-[#1A221D]">
                  Email address
                </label>
                <input
                  id="customerEmail"
                  type="email"
                  required
                  value={form.customerEmail}
                  onChange={(e) => updateField('customerEmail', e.target.value)}
                  placeholder="jordan@example.com"
                  className="mt-1.5 w-full rounded-lg border border-[#DFE3DA] bg-[#F4F5F0] px-3.5 py-2.5 text-sm focus:border-[#2F5D4A] focus:bg-white focus:outline-none"
                />
                {fieldErrors.customerEmail && (
                  <p className="mt-1 text-xs text-red-700">{fieldErrors.customerEmail}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="shippingAddress" className="block text-xs font-semibold text-[#1A221D]">
                  Street address
                </label>
                <input
                  id="shippingAddress"
                  type="text"
                  required
                  value={form.shippingAddress}
                  onChange={(e) => updateField('shippingAddress', e.target.value)}
                  placeholder="304 Alder Lane, Apt 4B"
                  className="mt-1.5 w-full rounded-lg border border-[#DFE3DA] bg-[#F4F5F0] px-3.5 py-2.5 text-sm focus:border-[#2F5D4A] focus:bg-white focus:outline-none"
                />
                {fieldErrors.shippingAddress && (
                  <p className="mt-1 text-xs text-red-700">{fieldErrors.shippingAddress}</p>
                )}
              </div>

              <div>
                <label htmlFor="shippingCity" className="block text-xs font-semibold text-[#1A221D]">
                  City
                </label>
                <input
                  id="shippingCity"
                  type="text"
                  required
                  value={form.shippingCity}
                  onChange={(e) => updateField('shippingCity', e.target.value)}
                  placeholder="Portland"
                  className="mt-1.5 w-full rounded-lg border border-[#DFE3DA] bg-[#F4F5F0] px-3.5 py-2.5 text-sm focus:border-[#2F5D4A] focus:bg-white focus:outline-none"
                />
                {fieldErrors.shippingCity && (
                  <p className="mt-1 text-xs text-red-700">{fieldErrors.shippingCity}</p>
                )}
              </div>

              <div>
                <label htmlFor="shippingPostalCode" className="block text-xs font-semibold text-[#1A221D]">
                  Postal code
                </label>
                <input
                  id="shippingPostalCode"
                  type="text"
                  required
                  value={form.shippingPostalCode}
                  onChange={(e) => updateField('shippingPostalCode', e.target.value)}
                  placeholder="97205"
                  className="mt-1.5 w-full rounded-lg border border-[#DFE3DA] bg-[#F4F5F0] px-3.5 py-2.5 text-sm focus:border-[#2F5D4A] focus:bg-white focus:outline-none"
                />
                {fieldErrors.shippingPostalCode && (
                  <p className="mt-1 text-xs text-red-700">{fieldErrors.shippingPostalCode}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="shippingCountry" className="block text-xs font-semibold text-[#1A221D]">
                  Country
                </label>
                <input
                  id="shippingCountry"
                  type="text"
                  required
                  value={form.shippingCountry}
                  onChange={(e) => updateField('shippingCountry', e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#DFE3DA] bg-[#F4F5F0] px-3.5 py-2.5 text-sm focus:border-[#2F5D4A] focus:bg-white focus:outline-none"
                />
                {fieldErrors.shippingCountry && (
                  <p className="mt-1 text-xs text-red-700">{fieldErrors.shippingCountry}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="notes" className="block text-xs font-semibold text-[#1A221D]">
                  Delivery notes <span className="font-normal text-[#5E6B61]">(optional)</span>
                </label>
                <textarea
                  id="notes"
                  rows={2}
                  maxLength={500}
                  value={form.notes}
                  onChange={(e) => updateField('notes', e.target.value)}
                  placeholder="Gate code, lobby drop-off, etc."
                  className="mt-1.5 w-full rounded-lg border border-[#DFE3DA] bg-[#F4F5F0] px-3.5 py-2.5 text-sm focus:border-[#2F5D4A] focus:bg-white focus:outline-none"
                />
                {fieldErrors.notes && (
                  <p className="mt-1 text-xs text-red-700">{fieldErrors.notes}</p>
                )}
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-[#DFE3DA] bg-white p-6">
            <h2 className="text-base font-semibold text-[#1A221D]">Simulated Payment Method</h2>
            <p className="mt-1 text-xs text-[#5E6B61]">
              Simulated checkout — no payment details are collected or charged.
            </p>
            <div className="mt-4 space-y-3">
              {PAYMENT_OPTIONS.map((option) => {
                const Icon = option.icon;
                const selected = form.paymentMethod === option.value;
                return (
                  <label
                    key={option.value}
                    className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                      selected
                        ? 'border-[#2F5D4A] bg-[#2F5D4A]/5'
                        : 'border-[#DFE3DA] bg-[#F4F5F0]/50 hover:border-[#C9C1B4]'
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={option.value}
                      checked={selected}
                      onChange={() => updateField('paymentMethod', option.value)}
                      className="mt-1 accent-[#2F5D4A]"
                    />
                    <Icon className="mt-0.5 h-5 w-5 shrink-0 text-[#2F5D4A]" />
                    <div>
                      <p className="text-sm font-semibold text-[#1A221D]">{option.label}</p>
                      <p className="text-xs text-[#5E6B61]">{option.hint}</p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#2F5D4A] px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-[#234738] disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
          >
            {submitting
              ? 'Processing Simulated Order...'
              : `Place Simulated Order · ${formatCents(totalCents)}`}
          </button>
        </form>

        <aside className="lg:col-span-5">
          <div className="sticky top-24 rounded-2xl border border-[#DFE3DA] bg-white p-6">
            <h2 className="text-base font-semibold text-[#1A221D]">Order Summary</h2>

            <ul className="mt-4 divide-y divide-[#EAECE5]">
              {items.map((item) => (
                <li key={item.productId} className="flex items-center gap-3.5 py-3">
                  <img
                    src={item.imageUrl}
                    alt={item.name}
                    className="h-14 w-14 shrink-0 rounded-lg border border-[#EAECE5] bg-[#EFF1EB] object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-[#1A221D]">{item.name}</p>
                    <p className="font-mono text-xs text-[#5E6B61]">
                      Qty {item.quantity} × {formatCents(item.priceCents)}
                    </p>
                  </div>
                  <p className="font-mono text-sm font-semibold text-[#1A221D] tabular-nums">
                    {formatCents(item.priceCents * item.quantity)}
                  </p>
                </li>
              ))}
            </ul>

            <dl className="mt-4 space-y-2.5 border-t border-[#DFE3DA] pt-4 text-sm">
              <div className="flex justify-between">
                <dt className="text-[#5E6B61]">Subtotal</dt>
                <dd data-testid="summary-subtotal" className="font-mono font-medium tabular-nums">
                  {formatCents(subtotalCents)}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#5E6B61]">Shipping</dt>
                <dd data-testid="summary-shipping" className="font-mono font-medium tabular-nums">
                  {shippingCents === 0 ? (
                    <span className="text-emerald-700">Free</span>
                  ) : (
                    formatCents(shippingCents)
                  )}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#5E6B61]">Estimated Tax (8%)</dt>
                <dd data-testid="summary-tax" className="font-mono font-medium tabular-nums">
                  {formatCents(taxCents)}
                </dd>
              </div>
              <div className="flex justify-between border-t border-[#DFE3DA] pt-3 text-base font-semibold">
                <dt>Total</dt>
                <dd data-testid="summary-total" className="font-mono tabular-nums">
                  {formatCents(totalCents)}
                </dd>
              </div>
            </dl>
          </div>
        </aside>
      </div>
    </div>
  );
}
