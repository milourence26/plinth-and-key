import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { ClipboardList, ShoppingBag, Store } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { CartDrawer } from './CartDrawer.jsx';

const STACK_BADGES = ['React', 'Node.js', 'Express', 'MySQL'];

export function Layout() {
  const { itemCount, openDrawer } = useCart();
  const [badgePopping, setBadgePopping] = useState(false);
  const prevCountRef = useRef(itemCount);

  useEffect(() => {
    if (itemCount !== prevCountRef.current) {
      prevCountRef.current = itemCount;
      setBadgePopping(true);
      const timer = setTimeout(() => setBadgePopping(false), 340);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [itemCount]);

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F5F0] text-[#1C1B18]">
      <div className="bg-[#1C1B18] px-4 py-2 text-center text-[11px] font-medium tracking-wide text-[#E7E1D6]">
        Portfolio Demo Store · Simulated Checkout · Live Express + MySQL Backend
      </div>

      <header className="sticky top-0 z-30 border-b border-[#E4DFD5]/80 bg-[#F7F5F0]/80 backdrop-blur-xl transition-colors">
        <div className="mx-auto flex h-17 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="group flex items-baseline gap-3">
            <span className="font-serif text-[26px] leading-none tracking-tight text-[#1C1B18] transition-colors duration-200 group-hover:text-[#A85A34]">
              Plinth &amp; Key
            </span>
            <span className="hidden sm:inline-block font-mono text-[10px] uppercase tracking-[0.22em] text-[#6B665C]">
              Desk Studio
            </span>
          </Link>

          <nav aria-label="Main navigation" className="flex items-center gap-1.5 sm:gap-2">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-white text-[#1C1B18] shadow-[0_2px_10px_-3px_rgba(28,27,24,0.12)] ring-1 ring-[#E4DFD5]'
                    : 'text-[#6B665C] hover:bg-white/70 hover:text-[#1C1B18]'
                }`
              }
            >
              <Store className="h-4 w-4" />
              <span>Shop</span>
            </NavLink>

            <NavLink
              to="/admin/orders"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-white text-[#1C1B18] shadow-[0_2px_10px_-3px_rgba(28,27,24,0.12)] ring-1 ring-[#E4DFD5]'
                    : 'text-[#6B665C] hover:bg-white/70 hover:text-[#1C1B18]'
                }`
              }
            >
              <ClipboardList className="h-4 w-4" />
              <span className="hidden sm:inline">Order Management</span>
              <span className="sm:hidden">Orders</span>
            </NavLink>

            <button
              type="button"
              onClick={openDrawer}
              aria-label={`Open shopping cart with ${itemCount} items`}
              className="group relative ml-1 inline-flex items-center gap-2 rounded-full bg-[#1C1B18] px-4 py-2 text-sm font-medium text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#2F2D28] hover:shadow-md active:translate-y-0 active:scale-[0.97] cursor-pointer"
            >
              <ShoppingBag className="h-4 w-4 transition-transform duration-200 group-hover:scale-105" />
              <span className="hidden sm:inline">Cart</span>
              <span
                className={`inline-flex min-w-5 items-center justify-center rounded-full bg-[#A85A34] px-1.5 py-0.5 font-mono text-xs font-semibold text-white tabular-nums ${
                  badgePopping ? 'animate-badge-pop' : ''
                }`}
              >
                {itemCount}
              </span>
            </button>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="mt-20 border-t border-[#E4DFD5] bg-white/90">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="max-w-md">
            <p className="font-serif text-xl text-[#1C1B18]">Plinth &amp; Key</p>
            <p className="mt-1 text-xs leading-relaxed text-[#6B665C]">
              Thoughtful objects for calmer desks. Designed and engineered as an original full-stack
              portfolio showcase.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {STACK_BADGES.map((tech) => (
                <span
                  key={tech}
                  className="rounded-full border border-[#E4DFD5] bg-[#F7F5F0] px-2.5 py-0.5 font-mono text-[10px] font-medium text-[#6B665C]"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-6 text-xs font-medium text-[#6B665C]">
            <Link to="/" className="transition-colors hover:text-[#1C1B18]">
              Catalog
            </Link>
            <Link to="/checkout" className="transition-colors hover:text-[#1C1B18]">
              Checkout
            </Link>
            <Link to="/admin/orders" className="transition-colors hover:text-[#1C1B18]">
              Order Management
            </Link>
          </div>
        </div>
      </footer>

      <CartDrawer />
    </div>
  );
}
