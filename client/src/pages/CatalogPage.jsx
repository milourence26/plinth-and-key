import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowDownRight,
  Compass,
  Feather,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Truck,
  X,
} from 'lucide-react';
import { api } from '../lib/api.js';
import { ProductCard } from '../components/ProductCard.jsx';

export function CatalogPage() {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [sort, setSort] = useState('featured');
  const [inStockOnly, setInStockOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    api
      .getCategories()
      .then((data) => {
        if (active) setCategories(data.categories || []);
      })
      .catch(() => {
        // Categories fail softly while products surface any backend outage
      });
    return () => {
      active = false;
    };
  }, [reloadNonce]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    api
      .getProducts({
        category: selectedCategory,
        search: debouncedSearch,
        sort,
        inStock: inStockOnly,
      })
      .then((data) => {
        if (active) {
          setProducts(data.products || []);
          setLoading(false);
        }
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Unable to load products from the API.');
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [selectedCategory, debouncedSearch, sort, inStockOnly, reloadNonce]);

  const clearFilters = () => {
    setSelectedCategory('');
    setSearchInput('');
    setDebouncedSearch('');
    setSort('featured');
    setInStockOnly(false);
  };

  const hasActiveFilters = Boolean(
    selectedCategory || debouncedSearch || inStockOnly || sort !== 'featured'
  );

  return (
    <div>
      <section className="relative overflow-hidden border-b border-[#DFE3DA] bg-gradient-to-b from-white via-[#F8F9F5] to-[#F4F5F0]">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:items-center lg:px-8 lg:py-16">
          <div className="lg:col-span-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#DFE3DA] bg-white px-3.5 py-1 font-mono text-[11px] uppercase tracking-[0.18em] text-[#2F5D4A] shadow-2xs">
              <span className="h-1.5 w-1.5 rounded-full bg-[#B57B45]" />
              Collection 01 · Studio Objects
            </span>

            <h1 className="mt-5 font-serif text-4xl leading-[1.06] tracking-tight text-[#1A221D] sm:text-5xl lg:text-[58px]">
              Thoughtful instruments for calmer, unhurried work.
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#4D5A50]">
              We make honest everyday desk pieces from hand-oiled American walnut, bead-blasted
              aluminum, solid brass, and soft merino wool—designed to feel good in your hands every
              morning.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href="#catalog"
                className="group inline-flex items-center gap-2 rounded-full bg-[#1A221D] px-6 py-3.5 text-sm font-semibold text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#2F5D4A] hover:shadow-md active:translate-y-0"
              >
                Explore the Collection
                <ArrowDownRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
              </a>
              <Link
                to="/admin/orders"
                className="inline-flex items-center gap-2 rounded-full border border-[#D4DACF] bg-white px-5 py-3.5 text-sm font-medium text-[#1A221D] transition-all duration-200 hover:-translate-y-0.5 hover:border-[#1A221D] hover:shadow-xs active:translate-y-0"
              >
                Live Order Desk
              </Link>
            </div>

            <div className="mt-9 grid grid-cols-1 gap-4 border-t border-[#DFE3DA] pt-6 sm:grid-cols-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EAECE5] text-[#2F5D4A]">
                  <Feather className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-[#1A221D]">Honest Materials</p>
                  <p className="text-[11px] text-[#5E6B61]">Walnut, brass &amp; felt</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EAECE5] text-[#2F5D4A]">
                  <Compass className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-[#1A221D]">30-Day Desk Trial</p>
                  <p className="text-[11px] text-[#5E6B61]">Live with it at home</p>
                </div>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#EAECE5] text-[#2F5D4A]">
                  <Truck className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-[#1A221D]">Free Shipping $150+</p>
                  <p className="text-[11px] text-[#5E6B61]">Dispatched next day</p>
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-12 gap-3.5 lg:col-span-6">
            <Link
              to="/products/plinth-75-mechanical-keyboard"
              className="group relative col-span-7 overflow-hidden rounded-3xl border border-[#DFE3DA] bg-[#EFF1EB] shadow-sm transition-all duration-500 hover:-translate-y-1 hover:shadow-xl"
            >
              <img
                src="/images/products/plinth-75-mechanical-keyboard.jpg"
                alt="CNC-milled alabaster mechanical keyboard"
                className="aspect-[4/5] h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="absolute inset-x-3 bottom-3 rounded-2xl bg-white/88 px-3.5 py-2.5 backdrop-blur-md transition-transform duration-300 group-hover:translate-y-[-2px]">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#2F5D4A]">
                  Featured Tactile
                </p>
                <p className="mt-0.5 text-xs font-semibold text-[#1A221D]">
                  6063 Alabaster · 75% Gasket
                </p>
              </div>
            </Link>

            <div className="col-span-5 flex flex-col gap-3.5">
              <Link
                to="/products/walnut-plinth-dual-monitor-shelf"
                className="group relative flex-1 overflow-hidden rounded-3xl border border-[#DFE3DA] bg-[#EFF1EB] shadow-sm transition-all duration-500 hover:-translate-y-1 hover:shadow-lg"
              >
                <img
                  src="/images/products/walnut-plinth-dual-monitor-shelf.jpg"
                  alt="American black walnut dual monitor shelf"
                  className="aspect-square h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
                <span className="absolute bottom-2.5 left-2.5 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold text-[#1A221D] backdrop-blur-sm">
                  FSC Black Walnut
                </span>
              </Link>

              <Link
                to="/products/foundry-architect-task-lamp"
                className="group relative flex-1 overflow-hidden rounded-3xl border border-[#DFE3DA] bg-[#EFF1EB] shadow-sm transition-all duration-500 hover:-translate-y-1 hover:shadow-lg"
              >
                <img
                  src="/images/products/foundry-architect-task-lamp.jpg"
                  alt="Matte charcoal architect desk task lamp with brass joints"
                  className="aspect-square h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-105"
                />
                <span className="absolute bottom-2.5 left-2.5 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-semibold text-[#1A221D] backdrop-blur-sm">
                  Warm Brass Lighting
                </span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section id="catalog" className="mx-auto max-w-7xl px-4 pt-10 sm:px-6 lg:px-8">
        <div className="rounded-3xl border border-[#DFE3DA] bg-white/95 p-4 shadow-[0_4px_24px_-12px_rgba(28,27,24,0.08)] sm:p-5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('')}
              className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-[0.97] cursor-pointer ${
                selectedCategory === ''
                  ? 'bg-[#1A221D] text-white shadow-xs'
                  : 'bg-[#F4F5F0] text-[#5E6B61] hover:bg-[#EAECE5] hover:text-[#1A221D]'
              }`}
            >
              All Gear
            </button>
            {categories.map((cat) => (
              <button
                key={cat.slug}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-[0.97] cursor-pointer ${
                  selectedCategory === cat.slug
                    ? 'bg-[#2F5D4A] text-white shadow-xs'
                    : 'bg-[#F4F5F0] text-[#5E6B61] hover:bg-[#EAECE5] hover:text-[#1A221D]'
                }`}
              >
                {cat.name}{' '}
                <span className="ml-0.5 font-mono opacity-75">({cat.productCount})</span>
              </button>
            ))}
          </div>

          <div className="mt-4 flex flex-col gap-3 border-t border-[#EAECE5] pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative max-w-md flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5E6B61]" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search hardware, walnut, brass..."
                aria-label="Search products"
                className="w-full rounded-full border border-[#DFE3DA] bg-[#F4F5F0] py-2.5 pl-10 pr-9 text-sm text-[#1A221D] placeholder:text-[#5E6B61] transition-all duration-200 focus:border-[#2F5D4A] focus:bg-white focus:shadow-xs focus:outline-none"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-0.5 text-[#5E6B61] transition-colors hover:bg-[#EAECE5] hover:text-[#1A221D] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3.5">
              <label className="inline-flex cursor-pointer select-none items-center gap-2 rounded-full border border-transparent px-2 py-1 text-xs font-medium text-[#1A221D] transition-colors hover:bg-[#F4F5F0]">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                  className="h-4 w-4 rounded border-[#DFE3DA] accent-[#2F5D4A]"
                />
                In stock only
              </label>

              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-[#5E6B61]" />
                <select
                  aria-label="Sort products"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  className="rounded-full border border-[#DFE3DA] bg-[#F4F5F0] px-4 py-2 text-xs font-medium text-[#1A221D] transition-colors focus:border-[#2F5D4A] focus:bg-white focus:outline-none cursor-pointer"
                >
                  <option value="featured">Sort: Featured</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="newest">Sort: Newest</option>
                </select>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-between text-xs text-[#5E6B61]">
          <span>
            {loading
              ? 'Loading catalog...'
              : error
              ? 'Catalog unavailable'
              : `Showing ${products.length} item${products.length === 1 ? '' : 's'}`}
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="font-medium text-[#2F5D4A] transition-colors hover:text-[#234738] hover:underline cursor-pointer"
            >
              Reset filters
            </button>
          )}
        </div>

        {error && (
          <div className="mt-6 flex flex-col items-center justify-between gap-4 rounded-2xl border border-red-200 bg-red-50 p-6 text-center sm:flex-row sm:text-left">
            <div>
              <p className="text-sm font-semibold text-red-900">Could not load the catalog</p>
              <p className="mt-1 text-xs text-red-700">{error}</p>
            </div>
            <button
              type="button"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="inline-flex items-center gap-1.5 rounded-full bg-red-800 px-4 py-2 text-xs font-semibold text-white transition hover:bg-red-900 cursor-pointer"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, idx) => (
              <div
                key={idx}
                className="animate-pulse overflow-hidden rounded-3xl border border-[#DFE3DA] bg-white"
              >
                <div className="aspect-square bg-[#EAECE5]" />
                <div className="space-y-3 p-5">
                  <div className="h-3 w-20 rounded bg-[#EAECE5]" />
                  <div className="h-5 w-3/4 rounded bg-[#EAECE5]" />
                  <div className="h-3 w-full rounded bg-[#EAECE5]" />
                  <div className="flex justify-between pt-3">
                    <div className="h-5 w-16 rounded bg-[#EAECE5]" />
                    <div className="h-8 w-24 rounded-full bg-[#EAECE5]" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : error ? null : products.length === 0 ? (
          <div className="mt-8 rounded-3xl border border-[#DFE3DA] bg-white px-6 py-16 text-center">
            <p className="font-serif text-2xl text-[#1A221D]">No matching workspace gear</p>
            <p className="mt-2 text-sm text-[#5E6B61]">
              Try adjusting your search query or clearing your active category filters.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-5 rounded-full bg-[#1A221D] px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-[#2F5D4A] cursor-pointer"
            >
              Show All Products
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product, idx) => (
              <ProductCard key={product.id} product={product} index={idx} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
