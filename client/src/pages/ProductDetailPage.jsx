import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Minus, Plus, ShieldCheck, ShoppingBag, Truck } from 'lucide-react';
import { api } from '../lib/api.js';
import { formatCents } from '../lib/format.js';
import { useCart } from '../context/CartContext.jsx';
import { StockPill } from '../components/ProductCard.jsx';

export function ProductDetailPage() {
  const { slug } = useParams();
  const { addItem, openDrawer } = useCart();

  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    setError(null);
    setQuantity(1);

    api
      .getProduct(slug)
      .then((data) => {
        if (active) {
          setProduct(data.product);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (!active) return;
        if (err.status === 404) {
          setNotFound(true);
        } else {
          setError(err.message || 'Unable to load product details.');
        }
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8 animate-pulse">
        <div className="h-4 w-48 rounded bg-[#DFE3DA]" />
        <div className="mt-8 grid gap-10 lg:grid-cols-2">
          <div className="aspect-square rounded-2xl bg-[#EAECE5]" />
          <div className="space-y-4">
            <div className="h-8 w-3/4 rounded bg-[#EAECE5]" />
            <div className="h-5 w-1/3 rounded bg-[#EAECE5]" />
            <div className="h-24 w-full rounded bg-[#EAECE5]" />
          </div>
        </div>
      </div>
    );
  }

  if (notFound) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#2F5D4A]">404</p>
        <h1 className="mt-2 font-serif text-4xl text-[#1A221D]">Product not found</h1>
        <p className="mt-3 text-sm text-[#5E6B61]">
          The item you are looking for may have been moved or is no longer in our catalog.
        </p>
        <Link
          to="/"
          className="mt-6 inline-flex items-center gap-2 rounded-lg bg-[#1A221D] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2F5D4A]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Catalog
        </Link>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <p className="text-base font-semibold text-red-800">{error || 'Unable to load product.'}</p>
        <Link to="/" className="mt-4 inline-block text-sm font-medium text-[#2F5D4A] hover:underline">
          Return to Catalog
        </Link>
      </div>
    );
  }

  const maxSelectable = Math.min(20, product.stockQty);
  const specEntries = Object.entries(product.specs || {});

  const handleAddToCart = () => {
    if (product.stockQty <= 0) return;
    addItem(product, quantity);
    openDrawer();
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#5E6B61]">
        <Link to="/" className="hover:text-[#1A221D]">
          Shop
        </Link>
        <span>/</span>
        <span>{product.categoryName}</span>
        <span>/</span>
        <span className="truncate font-medium text-[#1A221D]">{product.name}</span>
      </nav>

      <div className="animate-fade-in mt-6 grid gap-10 lg:grid-cols-12">
        <div className="lg:col-span-6">
          <div className="group overflow-hidden rounded-3xl border border-[#DFE3DA] bg-[#EFF1EB] shadow-sm">
            <img
              src={product.imageUrl}
              alt={product.name}
              className="aspect-square w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
            />
          </div>
        </div>

        <div className="flex flex-col lg:col-span-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-mono text-xs uppercase tracking-[0.16em] text-[#2F5D4A]">
              {product.categoryName}
            </span>
            <span className="text-[#DFE3DA]">•</span>
            <span className="font-mono text-xs text-[#5E6B61]">SKU {product.sku}</span>
            <StockPill stockQty={product.stockQty} />
          </div>

          <h1 className="mt-3 font-serif text-3xl leading-tight text-[#1A221D] sm:text-4xl">
            {product.name}
          </h1>
          <p className="mt-2 text-base text-[#5E6B61]">{product.tagline}</p>

          <p className="mt-5 font-mono text-2xl font-semibold text-[#1A221D] tabular-nums">
            {formatCents(product.priceCents)}
          </p>

          <p className="mt-5 text-sm leading-relaxed text-[#36413A]">{product.description}</p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center rounded-full border border-[#DFE3DA] bg-white p-1 shadow-2xs">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1 || product.stockQty <= 0}
                aria-label="Decrease quantity"
                className="rounded-full p-2.5 text-[#1A221D] transition-colors hover:bg-[#F4F5F0] disabled:opacity-40 cursor-pointer"
              >
                <Minus className="h-4 w-4" />
              </button>
              <span
                data-testid="detail-qty"
                className="min-w-10 text-center font-mono text-sm font-semibold tabular-nums"
              >
                {product.stockQty <= 0 ? 0 : quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.min(maxSelectable, q + 1))}
                disabled={quantity >= maxSelectable || product.stockQty <= 0}
                aria-label="Increase quantity"
                className="rounded-full p-2.5 text-[#1A221D] transition-colors hover:bg-[#F4F5F0] disabled:opacity-40 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleAddToCart}
              disabled={product.stockQty <= 0}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-full bg-[#2F5D4A] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#234738] hover:shadow-md active:translate-y-0 active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-[#EAECE5] disabled:text-[#5E6B61] disabled:shadow-none cursor-pointer"
            >
              <ShoppingBag className="h-4 w-4" />
              {product.stockQty <= 0 ? 'Currently Out of Stock' : 'Add to Cart'}
            </button>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-3 rounded-xl border border-[#DFE3DA] bg-white p-4 sm:grid-cols-3">
            <div className="flex items-center gap-2 text-xs text-[#5E6B61]">
              <Truck className="h-4 w-4 text-[#2F5D4A] shrink-0" />
              <span>Free shipping $150+</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#5E6B61]">
              <CheckCircle2 className="h-4 w-4 text-[#2F5D4A] shrink-0" />
              <span>Live PostgreSQL stock</span>
            </div>
            <div className="flex items-center gap-2 text-xs text-[#5E6B61]">
              <ShieldCheck className="h-4 w-4 text-[#2F5D4A] shrink-0" />
              <span>Simulated checkout</span>
            </div>
          </div>

          {specEntries.length > 0 && (
            <div className="mt-8">
              <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.16em] text-[#5E6B61]">
                Technical Specifications
              </h2>
              <dl className="mt-3 divide-y divide-[#DFE3DA] rounded-xl border border-[#DFE3DA] bg-white">
                {specEntries.map(([label, value]) => (
                  <div
                    key={label}
                    className="grid grid-cols-1 gap-1 px-4 py-3 text-sm sm:grid-cols-2 sm:gap-4"
                  >
                    <dt className="text-xs font-medium text-[#5E6B61] sm:text-sm">{label}</dt>
                    <dd className="font-medium text-[#1A221D] sm:text-right">{String(value)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
