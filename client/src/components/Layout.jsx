import { Link, NavLink, Outlet } from 'react-router-dom';
import { ClipboardList, ShoppingBag, Store } from 'lucide-react';
import { useCart } from '../context/CartContext.jsx';
import { CartDrawer } from './CartDrawer.jsx';

export function Layout() {
  const { itemCount, openDrawer } = useCart();

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F5F0] text-[#1C1B18]">
      <div className="bg-[#1C1B18] px-4 py-2 text-center text-xs font-medium tracking-wide text-[#EFECE5]">
        Portfolio Demo Store · Simulated Checkout · Live Express + MySQL Backend
      </div>

      <header className="sticky top-0 z-30 border-b border-[#E4DFD5] bg-[#F7F5F0]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="flex items-baseline gap-2.5 group">
            <span className="font-serif text-2xl tracking-tight text-[#1C1B18] group-hover:text-[#A85A34] transition-colors">
              Plinth &amp; Key
            </span>
            <span className="hidden sm:inline-block text-[11px] font-mono uppercase tracking-[0.18em] text-[#6B665C]">
              Workspace Goods
            </span>
          </Link>

          <nav className="flex items-center gap-1 sm:gap-2">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive
                    ? 'bg-white text-[#1C1B18] shadow-xs border border-[#E4DFD5]'
                    : 'text-[#6B665C] hover:bg-white/60 hover:text-[#1C1B18]'
                }`
              }
            >
              <Store className="h-4 w-4" />
              <span>Shop</span>
            </NavLink>

            <NavLink
              to="/admin/orders"
              className={({ isActive }) =>
                `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition ${
                  isActive
                    ? 'bg-white text-[#1C1B18] shadow-xs border border-[#E4DFD5]'
                    : 'text-[#6B665C] hover:bg-white/60 hover:text-[#1C1B18]'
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
              className="relative ml-1 inline-flex items-center gap-2 rounded-lg border border-[#1C1B18] bg-[#1C1B18] px-3.5 py-2 text-sm font-medium text-white transition hover:bg-[#33312C] cursor-pointer"
            >
              <ShoppingBag className="h-4 w-4" />
              <span className="hidden sm:inline">Cart</span>
              <span className="inline-flex min-w-5 items-center justify-center rounded-full bg-[#A85A34] px-1.5 py-0.5 font-mono text-xs font-semibold text-white tabular-nums">
                {itemCount}
              </span>
            </button>
          </nav>
        </div>
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="mt-16 border-t border-[#E4DFD5] bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-4 py-8 sm:flex-row sm:items-center sm:justify-between sm:px-6 lg:px-8">
          <div>
            <p className="font-serif text-lg text-[#1C1B18]">Plinth &amp; Key</p>
            <p className="text-xs text-[#6B665C]">
              Original portfolio concept storefront built with React, Node.js, Express, and MySQL.
            </p>
          </div>
          <div className="flex items-center gap-5 text-xs font-medium text-[#6B665C]">
            <Link to="/" className="hover:text-[#1C1B18]">
              Catalog
            </Link>
            <Link to="/checkout" className="hover:text-[#1C1B18]">
              Checkout
            </Link>
            <Link to="/admin/orders" className="hover:text-[#1C1B18]">
              Order Management
            </Link>
          </div>
        </div>
      </footer>

      <CartDrawer />
    </div>
  );
}
