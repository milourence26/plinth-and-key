import { useEffect, useState } from 'react';
import { ArrowDownRight, RefreshCw, Search, SlidersHorizontal, X } from 'lucide-react';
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

  const hasActiveFilters = Boolean(selectedCategory || debouncedSearch || inStockOnly || sort !== 'featured');

  return (
    <div>
      <section className="border-b border-[#E4DFD5] bg-white">
        <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:items-end lg:px-8 lg:py-16">
          <div className="lg:col-span-8">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#A85A34]">
              Architectural Desk Hardware · Collection 01
            </p>
            <h1 className="mt-3 font-serif text-4xl leading-[1.08] tracking-tight text-[#1C1B18] sm:text-5xl lg:text-6xl">
              Tactile instruments for calm, focused workspaces.
            </h1>
            <p className="mt-4 max-w-2xl text-base leading-relaxed text-[#6B665C]">
              Machined aluminum keyboards, American black walnut monitor risers, high-CRI lighting,
              and wool desk surfaces—backed by a live Express REST API and transactional MySQL
              inventory.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 lg:col-span-4 lg:justify-end">
            <a
              href="#catalog"
              className="inline-flex items-center gap-2 rounded-lg bg-[#1C1B18] px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#A85A34]"
            >
              Browse Catalog
              <ArrowDownRight className="h-4 w-4" />
            </a>
            <div className="rounded-lg border border-[#E4DFD5] bg-[#F7F5F0] px-4 py-2.5 text-xs text-[#6B665C]">
              Free shipping on orders <span className="font-mono font-semibold text-[#1C1B18]">$150+</span>
            </div>
          </div>
        </div>
      </section>

      <section id="catalog" className="mx-auto max-w-7xl px-4 pt-8 sm:px-6 lg:px-8">
        <div className="rounded-2xl border border-[#E4DFD5] bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategory('')}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                selectedCategory === ''
                  ? 'bg-[#1C1B18] text-white'
                  : 'bg-[#F7F5F0] text-[#6B665C] hover:bg-[#EFECE5] hover:text-[#1C1B18]'
              }`}
            >
              All Gear
            </button>
            {categories.map((cat) => (
              <button
                key={cat.slug}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  selectedCategory === cat.slug
                    ? 'bg-[#A85A34] text-white'
                    : 'bg-[#F7F5F0] text-[#6B665C] hover:bg-[#EFECE5] hover:text-[#1C1B18]'
                }`}
              >
                {cat.name}{' '}
                <span className="ml-0.5 font-mono opacity-75">({cat.productCount})</span>
              </button>
            ))}
          </div>

          <div className="mt-4 flex flex-col gap-3 border-t border-[#EFECE5] pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B665C]" />
              <input
                type="search"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search hardware, walnut, brass..."
                aria-label="Search products"
                className="w-full rounded-lg border border-[#E4DFD5] bg-[#F7F5F0] py-2 pl-9 pr-8 text-sm text-[#1C1B18] placeholder:text-[#6B665C] focus:border-[#A85A34] focus:bg-white focus:outline-none"
              />
              {searchInput && (
                <button
                  type="button"
                  onClick={() => setSearchInput('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#6B665C] hover:text-[#1C1B18] cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#1C1B18] cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={inStockOnly}
                  onChange={(e) => setInStockOnly(e.target.checked)}
                  className="h-4 w-4 rounded border-[#E4DFD5] accent-[#A85A34]"
                />
                In stock only
              </label>

              <div className="flex items-center gap-2">
                <SlidersHorizontal className="h-4 w-4 text-[#6B665C]" />
                <select
                  aria-label="Sort products"
                  value={sort}
                  onChange={(e) => setSort(e.target.value)}
                  className="rounded-lg border border-[#E4DFD5] bg-[#F7F5F0] px-3 py-2 text-xs font-medium text-[#1C1B18] focus:border-[#A85A34] focus:bg-white focus:outline-none"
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

        <div className="mt-6 flex items-center justify-between text-xs text-[#6B665C]">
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
              className="font-medium text-[#A85A34] hover:underline cursor-pointer"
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
              className="inline-flex items-center gap-1.5 rounded-lg bg-red-800 px-4 py-2 text-xs font-semibold text-white hover:bg-red-900 cursor-pointer"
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
                className="overflow-hidden rounded-2xl border border-[#E4DFD5] bg-white animate-pulse"
              >
                <div className="aspect-square bg-[#EFECE5]" />
                <div className="space-y-3 p-5">
                  <div className="h-3 w-20 rounded bg-[#EFECE5]" />
                  <div className="h-5 w-3/4 rounded bg-[#EFECE5]" />
                  <div className="h-3 w-full rounded bg-[#EFECE5]" />
                  <div className="pt-3 flex justify-between">
                    <div className="h-5 w-16 rounded bg-[#EFECE5]" />
                    <div className="h-8 w-24 rounded-lg bg-[#EFECE5]" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : error ? null : products.length === 0 ? (
          <div className="mt-8 rounded-2xl border border-[#E4DFD5] bg-white px-6 py-16 text-center">
            <p className="font-serif text-2xl text-[#1C1B18]">No matching workspace gear</p>
            <p className="mt-2 text-sm text-[#6B665C]">
              Try adjusting your search query or clearing your active category filters.
            </p>
            <button
              type="button"
              onClick={clearFilters}
              className="mt-5 rounded-lg bg-[#1C1B18] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#A85A34] cursor-pointer"
            >
              Show All Products
            </button>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
