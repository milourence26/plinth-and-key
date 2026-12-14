import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Minus, Plus, ShoppingBag, Trash2, Truck, X } from 'lucide-react';
import { FREE_SHIPPING_THRESHOLD_CENTS, useCart } from '../context/CartContext.jsx';
import { formatCents } from '../lib/format.js';

export function CartDrawer() {
  const {
    items,
    itemCount,
    subtotalCents,
    isDrawerOpen,
    closeDrawer,
    updateQuantity,
    removeItem,
  } = useCart();

  useEffect(() => {
    if (!isDrawerOpen) return undefined;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isDrawerOpen, closeDrawer]);

  if (!isDrawerOpen) return null;

  const remainingForFreeShipping = Math.max(0, FREE_SHIPPING_THRESHOLD_CENTS - subtotalCents);
  const freeShippingProgress = Math.min(
    100,
    Math.round((subtotalCents / FREE_SHIPPING_THRESHOLD_CENTS) * 100)
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div
        className="animate-fade-in fixed inset-0 bg-[#1A221D]/40"
        onClick={closeDrawer}
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        className="animate-drawer-in relative z-10 flex h-full w-full max-w-md flex-col border-l border-[#DFE3DA] bg-[#F4F5F0] shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-[#DFE3DA] bg-white/95 px-6 py-4 backdrop-blur-sm">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#2F5D4A]" />
            <h2 className="text-base font-semibold tracking-tight text-[#1A221D]">
              Your Cart <span className="font-mono text-xs text-[#5E6B61]">({itemCount})</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close cart"
            className="rounded-full p-2 text-[#5E6B61] transition-all duration-200 hover:bg-[#EAECE5] hover:text-[#1A221D] active:scale-95 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {items.length > 0 && (
          <div className="border-b border-[#DFE3DA] bg-[#EAECE5]/80 px-6 py-3.5">
            <div className="flex items-center gap-2 text-xs font-medium text-[#1A221D]">
              <Truck className="h-4 w-4 shrink-0 text-[#2F5D4A]" />
              {remainingForFreeShipping === 0 ? (
                <span className="text-[#2F5D4A]">Free shipping unlocked on this order</span>
              ) : (
                <span>
                  Add <strong className="font-mono">{formatCents(remainingForFreeShipping)}</strong>{' '}
                  more for free shipping
                </span>
              )}
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#DFE3DA]">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  remainingForFreeShipping === 0 ? 'bg-[#2F5D4A]' : 'bg-[#2F5D4A]'
                }`}
                style={{ width: `${freeShippingProgress}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center py-12 text-center">
              <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-full border border-[#DFE3DA] bg-white shadow-xs">
                <ShoppingBag className="h-6 w-6 text-[#5E6B61]" />
              </div>
              <p className="font-serif text-2xl text-[#1A221D]">Your cart is empty</p>
              <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-[#5E6B61]">
                Take your time browsing—solid walnut stands, weighted keyboards, and warm lighting
                are ready whenever you are.
              </p>
              <button
                type="button"
                onClick={closeDrawer}
                className="mt-6 rounded-full bg-[#1A221D] px-6 py-2.5 text-sm font-medium text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#2F5D4A] active:translate-y-0 cursor-pointer"
              >
                Continue Browsing
              </button>
            </div>
          ) : (
            <ul className="space-y-3.5">
              {items.map((item) => (
                <li
                  key={item.productId}
                  className="flex gap-4 rounded-2xl border border-[#DFE3DA] bg-white p-3.5 shadow-[0_2px_10px_-6px_rgba(28,27,24,0.12)] transition-all duration-200 hover:border-[#C5CEC0]"
                >
                  <Link
                    to={`/products/${item.slug}`}
                    onClick={closeDrawer}
                    className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-[#EAECE5] bg-[#EFF1EB]"
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-full w-full object-cover transition-transform duration-500 hover:scale-105"
                    />
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/products/${item.slug}`}
                        onClick={closeDrawer}
                        className="truncate text-sm font-semibold text-[#1A221D] transition-colors hover:text-[#2F5D4A]"
                      >
                        {item.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeItem(item.productId)}
                        aria-label={`Remove ${item.name}`}
                        className="rounded-lg p-1.5 text-[#5E6B61] transition-colors hover:bg-red-50 hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-full border border-[#DFE3DA] bg-[#F4F5F0] p-0.5">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="rounded-full p-1.5 text-[#1A221D] transition-colors hover:bg-white cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-7 text-center font-mono text-xs font-medium">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                          disabled={item.quantity >= item.stockQty}
                          aria-label={`Increase quantity of ${item.name}`}
                          className="rounded-full p-1.5 text-[#1A221D] transition-colors hover:bg-white disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="text-right">
                        <p className="font-mono text-sm font-semibold text-[#1A221D] tabular-nums">
                          {formatCents(item.priceCents * item.quantity)}
                        </p>
                        {item.quantity > 1 && (
                          <p className="font-mono text-[11px] text-[#5E6B61] tabular-nums">
                            {formatCents(item.priceCents)} each
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {items.length > 0 && (
          <div className="border-t border-[#DFE3DA] bg-white px-6 py-5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#5E6B61]">Subtotal</span>
              <span className="font-mono text-lg font-semibold text-[#1A221D] tabular-nums">
                {formatCents(subtotalCents)}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#5E6B61]">
              Shipping &amp; 8% estimated tax calculated at simulated checkout.
            </p>
            <Link
              to="/checkout"
              onClick={closeDrawer}
              className="group mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-[#2F5D4A] px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#234738] hover:shadow-md active:translate-y-0"
            >
              <span>Proceed to Checkout</span>
              <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
