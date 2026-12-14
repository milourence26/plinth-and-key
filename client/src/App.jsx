import { useEffect } from 'react';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { Layout } from './components/Layout.jsx';
import { CatalogPage } from './pages/CatalogPage.jsx';
import { ProductDetailPage } from './pages/ProductDetailPage.jsx';
import { CheckoutPage } from './pages/CheckoutPage.jsx';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage.jsx';
import { OrderManagementPage } from './pages/OrderManagementPage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#2F5D4A]">404</p>
      <h1 className="mt-2 font-serif text-4xl text-[#1A221D]">Page not found</h1>
      <Link
        to="/"
        className="mt-6 inline-block rounded-full bg-[#1A221D] px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2F5D4A]"
      >
        Return to Store
      </Link>
    </div>
  );
}

export function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<CatalogPage />} />
          <Route path="/products/:slug" element={<ProductDetailPage />} />
          <Route path="/checkout" element={<CheckoutPage />} />
          <Route path="/orders/:orderNumber" element={<OrderConfirmationPage />} />
          <Route path="/admin/orders" element={<OrderManagementPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </>
  );
}

export default App;
