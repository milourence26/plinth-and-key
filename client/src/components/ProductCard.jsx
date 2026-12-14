import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { formatCents } from '../lib/format.js';

export function StockPill({ stockQty }) {
  if (stockQty <= 0) {
    return (
      <span className="inline-flex items-center rounded-full bg-[#EFECE5] px-2.5 py-0.5 text-[11px] font-medium text-[#6B665C]">
        Out of stock
      </span>
    );
  }
  if (stockQty <= 3) {
    return (
      <span className="inline-flex items-center rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
        Only {stockQty} left
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-800">
      In stock
    </span>
  );
}

export function ProductCard({ product }) {
  const { items, addItem, openDrawer } = useCart();
  const inCart = items.find((i) => i.productId === product.id);
  const reachedMax = product.stockQty <= 0 || (inCart && inCart.quantity >= product.stockQty);

  const handleQuickAdd = () => {
    if (reachedMax) return;
    addItem(product, 1);
    openDrawer();
  };

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-[#E4DFD5] bg-white transition hover:border-[#C9C1B4] hover:shadow-md">
      <Link
        to={`/products/${product.slug}`}
        className="relative aspect-square overflow-hidden bg-[#F5F2EB]"
      >
        <img
          src={product.imageUrl}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
        />
        <div className="absolute left-3 top-3">
          <StockPill stockQty={product.stockQty} />
        </div>
      </Link>

      <div className="flex flex-1 flex-col p-5">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#6B665C]">
          {product.categoryName}
        </p>
        <Link
          to={`/products/${product.slug}`}
          className="mt-1.5 text-base font-semibold leading-snug text-[#1C1B18] group-hover:text-[#A85A34] transition-colors"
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
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1C1B18] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-[#A85A34] disabled:bg-[#EFECE5] disabled:text-[#6B665C] disabled:cursor-not-allowed cursor-pointer"
          >
            {product.stockQty <= 0 ? (
              'Sold Out'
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
