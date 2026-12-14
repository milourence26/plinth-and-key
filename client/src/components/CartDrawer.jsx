import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, ShoppingBag, Trash2, Truck, X } from 'lucide-react';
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
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeDrawer();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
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
        className="fixed inset-0 bg-[#1C1B18]/45 backdrop-blur-[2px] transition-opacity"
        onClick={closeDrawer}
        aria-hidden="true"
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-label="Shopping cart"
        className="relative z-10 flex h-full w-full max-w-md flex-col bg-[#F7F5F0] shadow-2xl border-l border-[#E4DFD5]"
      >
        <div className="flex items-center justify-between border-b border-[#E4DFD5] bg-white px-6 py-4">
          <div className="flex items-center gap-2.5">
            <ShoppingBag className="h-5 w-5 text-[#A85A34]" />
            <h2 className="text-base font-semibold tracking-tight text-[#1C1B18]">
              Your Cart <span className="font-mono text-xs text-[#6B665C]">({itemCount})</span>
            </h2>
          </div>
          <button
            type="button"
            onClick={closeDrawer}
            aria-label="Close cart"
            className="rounded-lg p-1.5 text-[#6B665C] transition hover:bg-[#EFECE5] hover:text-[#1C1B18] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {items.length > 0 && (
          <div className="border-b border-[#E4DFD5] bg-[#EFECE5]/60 px-6 py-3">
            <div className="flex items-center gap-2 text-xs font-medium text-[#1C1B18]">
              <Truck className="h-4 w-4 text-[#A85A34] shrink-0" />
              {remainingForFreeShipping === 0 ? (
                <span className="text-[#2D6A4F]">Free shipping unlocked on this order</span>
              ) : (
                <span>
                  Add <strong className="font-mono">{formatCents(remainingForFreeShipping)}</strong>{' '}
                  more for free shipping
                </span>
              )}
            </div>
            <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#E4DFD5]">
              <div
                className="h-full rounded-full bg-[#A85A34] transition-all duration-300"
                style={{ width: `${freeShippingProgress}%` }}
              />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-6 py-5">
          {items.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center py-12">
              <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-white border border-[#E4DFD5]">
                <ShoppingBag className="h-6 w-6 text-[#6B665C]" />
              </div>
              <p className="text-base font-medium text-[#1C1B18]">Your cart is empty</p>
              <p className="mt-1 max-w-xs text-sm text-[#6B665C]">
                Explore machined keyboards, walnut monitor risers, and lighting built for calm desks.
              </p>
              <button
                type="button"
                onClick={closeDrawer}
                className="mt-6 rounded-lg bg-[#1C1B18] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-[#33312C] cursor-pointer"
              >
                Continue Browsing
              </button>
            </div>
          ) : (
            <ul className="space-y-4">
              {items.map((item) => (
                <li
                  key={item.productId}
                  className="flex gap-4 rounded-xl border border-[#E4DFD5] bg-white p-3.5"
                >
                  <Link
                    to={`/products/${item.slug}`}
                    onClick={closeDrawer}
                    className="h-20 w-20 shrink-0 overflow-hidden rounded-lg bg-[#F5F2EB] border border-[#EFECE5]"
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  </Link>
                  <div className="flex flex-1 flex-col justify-between min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        to={`/products/${item.slug}`}
                        onClick={closeDrawer}
                        className="truncate text-sm font-semibold text-[#1C1B18] hover:text-[#A85A34]"
                      >
                        {item.name}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeItem(item.productId)}
                        aria-label={`Remove ${item.name}`}
                        className="rounded p-1 text-[#6B665C] transition hover:bg-[#F7F5F0] hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="mt-2 flex items-center justify-between">
                      <div className="inline-flex items-center rounded-lg border border-[#E4DFD5] bg-[#F7F5F0]">
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.productId, item.quantity - 1)}
                          aria-label={`Decrease quantity of ${item.name}`}
                          className="p-1.5 text-[#1C1B18] hover:bg-[#EFECE5] rounded-l-lg cursor-pointer"
                        >
                          <Minus className="h-3.5 w-3.5" />
                        </button>
                        <span className="min-w-8 text-center font-mono text-xs font-medium">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(item.productId, item.quantity + 1)}
                          disabled={item.quantity >= item.stockQty}
                          aria-label={`Increase quantity of ${item.name}`}
                          className="p-1.5 text-[#1C1B18] hover:bg-[#EFECE5] rounded-r-lg disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                        >
                          <Plus className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="text-right">
                        <p className="font-mono text-sm font-semibold text-[#1C1B18] tabular-nums">
                          {formatCents(item.priceCents * item.quantity)}
                        </p>
                        {item.quantity > 1 && (
                          <p className="font-mono text-[11px] text-[#6B665C] tabular-nums">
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
          <div className="border-t border-[#E4DFD5] bg-white px-6 py-5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#6B665C]">Subtotal</span>
              <span className="font-mono text-base font-semibold text-[#1C1B18] tabular-nums">
                {formatCents(subtotalCents)}
              </span>
            </div>
            <p className="mt-1 text-xs text-[#6B665C]">
              Shipping &amp; 8% estimated tax calculated at simulated checkout.
            </p>
            <Link
              to="/checkout"
              onClick={closeDrawer}
              className="mt-4 flex w-full items-center justify-center rounded-lg bg-[#A85A34] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#8C4726]"
            >
              Proceed to Checkout
            </Link>
          </div>
        )}
      </aside>
    </div>
  );
}
