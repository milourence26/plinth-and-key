import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Plus } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { formatCents } from '../lib/format.js';

export function StockPill({ stockQty }) {
  if (stockQty <= 0) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-medium text-[#6B665C] shadow-xs backdrop-blur-sm">
        <span className="h-1.5 w-1.5 rounded-full bg-[#A19B8F]" />
        Out of stock
      </span>
    );
  }
  if (stockQty <= 3) {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50/95 px-2.5 py-1 text-[11px] font-semibold text-amber-900 shadow-xs backdrop-blur-sm">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-600" />
        Only {stockQty} left
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-medium text-[#2D6A4F] shadow-xs backdrop-blur-sm">
      <span className="h-1.5 w-1.5 rounded-full bg-[#2D6A4F]" />
      In stock
    </span>
  );
}

export function ProductCard({ product, index = 0 }) {
  const { items, addItem, openDrawer } = useCart();
  const [justAdded, setJustAdded] = useState(false);

  const inCart = items.find((i) => i.productId === product.id);
  const reachedMax = product.stockQty <= 0 || (inCart && inCart.quantity >= product.stockQty);

  const handleQuickAdd = () => {
    if (reachedMax) return;
    addItem(product, 1);
    setJustAdded(true);
    setTimeout(() => setJustAdded(false), 900);
    openDrawer();
  };

  return (
    <article
      style={{ animationDelay: `${Math.min(index * 45, 360)}ms` }}
      className="animate-card-rise group flex flex-col overflow-hidden rounded-3xl border border-[#E4DFD5]/90 bg-white shadow-[0_2px_12px_-6px_rgba(28,27,24,0.08)] transition-all duration-300 hover:-translate-y-1 hover:border-[#CFC7B9] hover:shadow-[0_22px_40px_-24px_rgba(28,27,24,0.22)]"
    >
      <Link
        to={`/products/${product.slug}`}
        className="relative aspect-square overflow-hidden bg-[#F3EFE7]"
      >
        <img
          src={product.imageUrl}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#1C1B18]/10 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        <div className="absolute left-3.5 top-3.5">
          <StockPill stockQty={product.stockQty} />
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#6B665C]">
          {product.categoryName}
        </p>
        <Link
          to={`/products/${product.slug}`}
          className="mt-1.5 text-[15px] font-semibold leading-snug text-[#1C1B18] transition-colors duration-200 group-hover:text-[#A85A34]"
        >
          {product.name}
        </Link>
        <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-[#6B665C]">
          {product.tagline}
        </p>

        <div className="mt-auto flex items-center justify-between pt-5">
          <span className="font-mono text-base font-semibold text-[#1C1B18] tabular-nums">
            {formatCents(product.priceCents)}
          </span>

          <button
            type="button"
            onClick={handleQuickAdd}
            disabled={reachedMax}
            aria-label={
              product.stockQty <= 0
                ? `Out of stock — ${product.name}`
                : `Add ${product.name} to cart`
            }
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition-all duration-200 active:scale-[0.96] cursor-pointer ${
              justAdded
                ? 'bg-[#2D6A4F] text-white'
                : 'bg-[#1C1B18] text-white hover:bg-[#A85A34] disabled:cursor-not-allowed disabled:bg-[#EFECE5] disabled:text-[#6B665C]'
            }`}
          >
            {product.stockQty <= 0 ? (
              'Sold Out'
            ) : justAdded ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Added
              </>
            ) : inCart && inCart.quantity >= product.stockQty ? (
              'Max in Cart'
            ) : (
              <>
                <Plus className="h-3.5 w-3.5" />
                Add to Cart
              </>
            )}
          </button>
        </div>
      </div>
    </article>
  );
}
