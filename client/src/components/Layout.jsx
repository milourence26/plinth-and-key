import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { ClipboardList, LogOut, ShoppingBag, Store, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { CartDrawer } from './CartDrawer.jsx';
import { ToastViewport } from './ToastViewport.jsx';
import { BrandMark } from './BrandMark.jsx';

const STACK_BADGES = ['React', 'Node.js', 'Express', 'PostgreSQL'];

export function Layout() {
  const { user, signOut } = useAuth();
  const { itemCount, openDrawer } = useCart();
  const { showToast } = useToast();

  const handleSignOut = () => {
    signOut();
    showToast('Signed out successfully', 'info');
  };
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
    <div className="flex min-h-screen flex-col bg-[#F4F5F0] text-[#1A221D]">
      <div className="bg-[#1A221D] px-4 py-2 text-center text-[11px] font-medium tracking-wide text-[#DCE3DC]">
        Portfolio Demo Store · Simulated Checkout · Live Express + PostgreSQL Backend
      </div>

      <header className="sticky top-0 z-30 border-b border-[#DFE3DA]/80 bg-[#F4F5F0]/85 backdrop-blur-xl transition-colors">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
          <Link
            to="/"
            aria-label="Plinth & Key"
            className="group flex shrink-0 items-center gap-2 sm:gap-2.5"
          >
            <BrandMark className="h-7 w-7 rounded-lg shadow-2xs transition-transform duration-200 group-hover:scale-105 sm:h-8 sm:w-8" />
            <span className="flex items-baseline gap-2.5">
              <span className="font-serif text-lg leading-none tracking-tight text-[#1A221D] whitespace-nowrap transition-colors duration-200 group-hover:text-[#2F5D4A] sm:text-[24px]">
                Plinth &amp; Key
              </span>
              <span className="hidden lg:inline-block font-mono text-[10px] uppercase tracking-[0.22em] text-[#5E6B61] whitespace-nowrap">
                Desk Studio
              </span>
            </span>
          </Link>

          <nav aria-label="Main navigation" className="flex shrink-0 items-center gap-1 sm:gap-2">
            <NavLink
              to="/"
              end
              aria-label="Shop"
              title="Shop"
              className={({ isActive }) =>
                `inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full px-2.5 py-2 text-xs font-medium whitespace-nowrap transition-all duration-200 sm:px-3.5 sm:text-sm ${
                  isActive
                    ? 'bg-white text-[#1A221D] shadow-[0_2px_10px_-3px_rgba(28,27,24,0.12)] ring-1 ring-[#DFE3DA]'
                    : 'text-[#5E6B61] hover:bg-white/70 hover:text-[#1A221D]'
                }`
              }
            >
              <Store className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">Shop</span>
            </NavLink>

            <NavLink
              to="/admin/orders"
              aria-label="Order Management"
              title="Order Management"
              className={({ isActive }) =>
                `inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full px-2.5 py-2 text-xs font-medium whitespace-nowrap transition-all duration-200 sm:px-3.5 sm:text-sm ${
                  isActive
                    ? 'bg-white text-[#1A221D] shadow-[0_2px_10px_-3px_rgba(28,27,24,0.12)] ring-1 ring-[#DFE3DA]'
                    : 'text-[#5E6B61] hover:bg-white/70 hover:text-[#1A221D]'
                }`
              }
            >
              <ClipboardList className="h-4 w-4 shrink-0" />
              <span className="hidden lg:inline">Order Management</span>
              <span className="hidden sm:inline lg:hidden">Orders</span>
            </NavLink>

            {user ? (
              <div className="inline-flex min-h-[38px] items-center gap-1 rounded-full border border-[#DFE3DA] bg-white py-1 pl-1.5 pr-1.5 text-xs whitespace-nowrap sm:gap-1.5 sm:pr-2">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#2F5D4A] font-mono text-[10px] font-semibold text-white">
                  {user.initials}
                </span>
                <span className="hidden lg:inline max-w-24 truncate font-medium text-[#1A221D]">
                  {user.name}
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  aria-label="Sign out"
                  title="Sign out"
                  className="rounded-full p-1 text-[#5E6B61] transition-colors hover:bg-[#EAECE5] hover:text-[#1A221D] cursor-pointer"
                >
                  <LogOut className="h-3.5 w-3.5" />
                </button>
              </div>
            ) : (
              <NavLink
                to="/login"
                aria-label="Sign In"
                title="Sign In"
                className={({ isActive }) =>
                  `inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-full px-2.5 py-2 text-xs font-medium whitespace-nowrap transition-all duration-200 sm:px-3.5 sm:text-sm ${
                    isActive
                      ? 'bg-white text-[#1A221D] shadow-[0_2px_10px_-3px_rgba(28,27,24,0.12)] ring-1 ring-[#DFE3DA]'
                      : 'text-[#5E6B61] hover:bg-white/70 hover:text-[#1A221D]'
                  }`
                }
              >
                <User className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">Sign In</span>
              </NavLink>
            )}

            <button
              type="button"
              onClick={openDrawer}
              aria-label={`Open shopping cart with ${itemCount} items`}
              className="group relative ml-0.5 inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#1A221D] px-2.5 py-2 text-xs font-medium text-white whitespace-nowrap shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#27342C] hover:shadow-md active:translate-y-0 active:scale-[0.97] sm:ml-1 sm:gap-2 sm:px-4 sm:text-sm cursor-pointer"
            >
              <ShoppingBag className="h-4 w-4 transition-transform duration-200 group-hover:scale-105" />
              <span className="hidden sm:inline">Cart</span>
              <span
                className={`inline-flex min-w-5 items-center justify-center rounded-full bg-[#2F5D4A] px-1.5 py-0.5 font-mono text-xs font-semibold text-white tabular-nums ${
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

      <footer className="mt-20 border-t border-[#DFE3DA] bg-white/90">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div className="max-w-md">
            <Link to="/" aria-label="Plinth & Key" className="group inline-flex items-center gap-2.5">
              <BrandMark className="h-7 w-7 rounded-lg" />
              <span className="font-serif text-xl text-[#1A221D]">Plinth &amp; Key</span>
            </Link>
            <p className="mt-1 text-xs leading-relaxed text-[#5E6B61]">
              Thoughtful objects for calmer desks. Designed and engineered as an original full-stack
              portfolio showcase.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-1.5">
              {STACK_BADGES.map((tech) => (
                <span
                  key={tech}
                  className="rounded-full border border-[#DFE3DA] bg-[#F4F5F0] px-2.5 py-0.5 font-mono text-[10px] font-medium text-[#5E6B61]"
                >
                  {tech}
                </span>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-6 text-xs font-medium text-[#5E6B61]">
            <Link to="/" className="transition-colors hover:text-[#1A221D]">
              Catalog
            </Link>
            <Link to="/checkout" className="transition-colors hover:text-[#1A221D]">
              Checkout
            </Link>
            <Link to="/admin/orders" className="transition-colors hover:text-[#1A221D]">
              Order Management
            </Link>
          </div>
        </div>
      </footer>

      <CartDrawer />
      <ToastViewport />
    </div>
  );
}
