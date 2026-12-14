import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { ClipboardList, LogOut, ShoppingBag, Store, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useCart } from '../context/CartContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { CartDrawer } from './CartDrawer.jsx';
import { ToastViewport } from './ToastViewport.jsx';

const STACK_BADGES = ['React', 'Node.js', 'Express', 'MySQL'];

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
        Portfolio Demo Store · Simulated Checkout · Live Express + MySQL Backend
      </div>

      <header className="sticky top-0 z-30 border-b border-[#DFE3DA]/80 bg-[#F4F5F0]/80 backdrop-blur-xl transition-colors">
        <div className="mx-auto flex h-17 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="group flex items-baseline gap-3">
            <span className="font-serif text-[26px] leading-none tracking-tight text-[#1A221D] transition-colors duration-200 group-hover:text-[#2F5D4A]">
              Plinth &amp; Key
            </span>
            <span className="hidden sm:inline-block font-mono text-[10px] uppercase tracking-[0.22em] text-[#5E6B61]">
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
                    ? 'bg-white text-[#1A221D] shadow-[0_2px_10px_-3px_rgba(28,27,24,0.12)] ring-1 ring-[#DFE3DA]'
                    : 'text-[#5E6B61] hover:bg-white/70 hover:text-[#1A221D]'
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
                    ? 'bg-white text-[#1A221D] shadow-[0_2px_10px_-3px_rgba(28,27,24,0.12)] ring-1 ring-[#DFE3DA]'
                    : 'text-[#5E6B61] hover:bg-white/70 hover:text-[#1A221D]'
                }`
              }
            >
              <ClipboardList className="h-4 w-4" />
              <span className="hidden sm:inline">Order Management</span>
              <span className="sm:hidden">Orders</span>
            </NavLink>

            {user ? (
              <div className="inline-flex items-center gap-1.5 rounded-full border border-[#DFE3DA] bg-white py-1 pl-1.5 pr-2 text-xs">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#2F5D4A] font-mono text-[10px] font-semibold text-white">
                  {user.initials}
                </span>
                <span className="hidden md:inline max-w-24 truncate font-medium text-[#1A221D]">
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
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-sm font-medium transition-all duration-200 ${
                    isActive
                      ? 'bg-white text-[#1A221D] shadow-[0_2px_10px_-3px_rgba(28,27,24,0.12)] ring-1 ring-[#DFE3DA]'
                      : 'text-[#5E6B61] hover:bg-white/70 hover:text-[#1A221D]'
                  }`
                }
              >
                <User className="h-4 w-4" />
                <span className="hidden md:inline">Sign In</span>
              </NavLink>
            )}

            <button
              type="button"
              onClick={openDrawer}
              aria-label={`Open shopping cart with ${itemCount} items`}
              className="group relative ml-1 inline-flex items-center gap-2 rounded-full bg-[#1A221D] px-4 py-2 text-sm font-medium text-white shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#27342C] hover:shadow-md active:translate-y-0 active:scale-[0.97] cursor-pointer"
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
            <p className="font-serif text-xl text-[#1A221D]">Plinth &amp; Key</p>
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
