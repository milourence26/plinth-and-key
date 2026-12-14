import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ChevronRight, RefreshCw, Search, X } from 'lucide-react';
import { api } from '../lib/api.js';
import { formatCents, formatDate } from '../lib/format.js';
import { StatusBadge } from '../components/StatusBadge.jsx';
import { OrderDetailDrawer } from '../components/OrderDetailDrawer.jsx';

const STATUS_TABS = [
  { value: '', label: 'All' },
  { value: 'pending', label: 'Pending' },
  { value: 'paid', label: 'Paid' },
  { value: 'processing', label: 'Processing' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
];

export function OrderManagementPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const highlightedOrder = searchParams.get('highlight');

  const [orders, setOrders] = useState([]);
  const [summary, setSummary] = useState({
    totalOrders: 0,
    grossRevenueCents: 0,
    countsByStatus: {
      pending: 0,
      paid: 0,
      processing: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
    },
  });
  const [statusFilter, setStatusFilter] = useState('');
  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const [selectedOrder, setSelectedOrder] = useState(null);
  const [drawerLoading, setDrawerLoading] = useState(false);
  const [updatingStatus, setUpdatingStatus] = useState(false);
  const [drawerError, setDrawerError] = useState(null);
  const detailRequestIdRef = useRef(0);
  const updatingRef = useRef(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchInput.trim()), 250);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);

    api
      .getOrders({ status: statusFilter, search: debouncedSearch })
      .then((data) => {
        if (!active) return;
        setOrders(data.orders || []);
        if (data.summary) setSummary(data.summary);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Unable to load orders.');
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [statusFilter, debouncedSearch, reloadNonce]);

  const openOrderDetail = async (orderNumber) => {
    const requestId = ++detailRequestIdRef.current;
    setSelectedOrder(null);
    setDrawerLoading(true);
    setDrawerError(null);
    try {
      const data = await api.getOrder(orderNumber);
      if (detailRequestIdRef.current !== requestId) return;
      setSelectedOrder(data.order);
    } catch (err) {
      if (detailRequestIdRef.current !== requestId) return;
      setSelectedOrder(null);
      setDrawerError(err.message || 'Could not load order details.');
    } finally {
      if (detailRequestIdRef.current === requestId) {
        setDrawerLoading(false);
      }
    }
  };

  useEffect(() => {
    if (!highlightedOrder) return;
    openOrderDetail(highlightedOrder);
  }, [highlightedOrder]);

  const closeDrawer = () => {
    detailRequestIdRef.current += 1;
    setSelectedOrder(null);
    setDrawerLoading(false);
    setDrawerError(null);
    if (highlightedOrder) {
      const next = new URLSearchParams(searchParams);
      next.delete('highlight');
      setSearchParams(next, { replace: true });
    }
  };

  const handleTransition = async (orderNumber, nextStatus) => {
    if (updatingRef.current || updatingStatus) return;
    updatingRef.current = true;
    setUpdatingStatus(true);
    setDrawerError(null);
    try {
      const data = await api.updateOrderStatus(orderNumber, nextStatus);
      setSelectedOrder(data.order);
      setReloadNonce((n) => n + 1);
    } catch (err) {
      setDrawerError(err.message || 'Status update failed.');
    } finally {
      updatingRef.current = false;
      setUpdatingStatus(false);
    }
  };

  const inFulfillmentCount =
    (summary.countsByStatus?.paid || 0) +
    (summary.countsByStatus?.processing || 0) +
    (summary.countsByStatus?.shipped || 0);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#2F5D4A]">
            Live PostgreSQL Order Operations
          </p>
          <h1 className="mt-1 font-serif text-3xl text-[#1A221D] sm:text-4xl">Order Management</h1>
          <p className="mt-1 text-sm text-[#5E6B61]">
            Inspect placed orders, advance fulfillment statuses, or cancel pre-shipped orders to
            restock inventory automatically.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setReloadNonce((n) => n + 1)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#DFE3DA] bg-white px-3.5 py-2 text-xs font-semibold text-[#1A221D] hover:bg-[#EAECE5] cursor-pointer"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </button>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#DFE3DA] bg-white p-5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#5E6B61]">
            Total Orders
          </p>
          <p
            data-testid="kpi-total-orders"
            className="mt-2 font-mono text-2xl font-semibold text-[#1A221D] tabular-nums"
          >
            {summary.totalOrders}
          </p>
        </div>
        <div className="rounded-2xl border border-[#DFE3DA] bg-white p-5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#5E6B61]">
            Gross Revenue
          </p>
          <p
            data-testid="kpi-gross-revenue"
            className="mt-2 font-mono text-2xl font-semibold text-[#1A221D] tabular-nums"
          >
            {formatCents(summary.grossRevenueCents)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#DFE3DA] bg-white p-5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#5E6B61]">Pending</p>
          <p
            data-testid="kpi-pending"
            className="mt-2 font-mono text-2xl font-semibold text-amber-800 tabular-nums"
          >
            {summary.countsByStatus?.pending || 0}
          </p>
        </div>
        <div className="rounded-2xl border border-[#DFE3DA] bg-white p-5">
          <p className="font-mono text-[11px] uppercase tracking-wider text-[#5E6B61]">
            In Fulfillment
          </p>
          <p
            data-testid="kpi-in-fulfillment"
            className="mt-2 font-mono text-2xl font-semibold text-[#2F5D4A] tabular-nums"
          >
            {inFulfillmentCount}
          </p>
        </div>
      </div>

      <div className="mt-6 rounded-2xl border border-[#DFE3DA] bg-white p-4 sm:p-5">
        <div className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1 whitespace-nowrap lg:flex-wrap lg:overflow-visible lg:pb-0">
            {STATUS_TABS.map((tab) => {
              const active = statusFilter === tab.value;
              const count =
                tab.value === ''
                  ? summary.totalOrders
                  : summary.countsByStatus?.[tab.value] || 0;
              return (
                <button
                  key={tab.value || 'all'}
                  type="button"
                  onClick={() => setStatusFilter(tab.value)}
                  className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold transition lg:py-1.5 cursor-pointer ${
                    active
                      ? 'bg-[#1A221D] text-white'
                      : 'bg-[#F4F5F0] text-[#5E6B61] hover:bg-[#EAECE5] hover:text-[#1A221D]'
                  }`}
                >
                  {tab.label} <span className="font-mono opacity-75">({count})</span>
                </button>
              );
            })}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#5E6B61]" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search order #, customer, email..."
              aria-label="Search orders"
              className="w-full rounded-lg border border-[#DFE3DA] bg-[#F4F5F0] py-2 pl-9 pr-8 text-sm focus:border-[#2F5D4A] focus:bg-white focus:outline-none"
            />
            {searchInput && (
              <button
                type="button"
                onClick={() => setSearchInput('')}
                aria-label="Clear order search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#5E6B61] hover:text-[#1A221D] cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div role="alert" className="mt-6 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          {error}
        </div>
      )}

      {!error && (
      <div className="mt-6 overflow-hidden rounded-2xl border border-[#DFE3DA] bg-white">
        {loading ? (
          <div className="p-10 text-center text-sm text-[#5E6B61]">Loading orders...</div>
        ) : orders.length === 0 ? (
          <div className="p-12 text-center">
            <p className="font-serif text-2xl text-[#1A221D]">No orders match this filter</p>
            <p className="mt-1 text-sm text-[#5E6B61]">
              Try switching status tabs or place a new order from the storefront.
            </p>
          </div>
        ) : (
          <div>
            {/* Desktop column header */}
            <div className="hidden border-b border-[#DFE3DA] bg-[#F4F5F0] px-5 py-3.5 font-mono text-[11px] uppercase tracking-wider text-[#5E6B61] lg:grid lg:grid-cols-12 lg:gap-4">
              <div className="col-span-2">Order #</div>
              <div className="col-span-3">Customer</div>
              <div className="col-span-2">Date</div>
              <div className="col-span-1">Items</div>
              <div className="col-span-1">Total</div>
              <div className="col-span-2">Status</div>
              <div className="col-span-1 text-right">Action</div>
            </div>

            {/* Responsive stacked cards on mobile/tablet -> aligned grid rows on desktop */}
            <ul className="divide-y divide-[#EAECE5]">
              {orders.map((order) => (
                <li
                  key={order.orderNumber}
                  className="p-4 transition hover:bg-[#F4F5F0]/70 sm:p-5 lg:grid lg:grid-cols-12 lg:items-center lg:gap-4 lg:py-4"
                >
                  {/* Order # (+ mobile status badge) */}
                  <div className="flex items-center justify-between gap-2 lg:col-span-2">
                    <span className="font-mono text-xs font-semibold text-[#1A221D]">
                      {order.orderNumber}
                    </span>
                    <div className="lg:hidden">
                      <StatusBadge status={order.status} />
                    </div>
                  </div>

                  {/* Customer */}
                  <div className="mt-2 min-w-0 lg:col-span-3 lg:mt-0">
                    <p className="truncate text-sm font-medium text-[#1A221D]">
                      {order.customerName}
                    </p>
                    <p className="truncate text-xs text-[#5E6B61]">{order.customerEmail}</p>
                  </div>

                  {/* Date */}
                  <div className="mt-2 flex items-center gap-3 text-xs text-[#5E6B61] lg:col-span-2 lg:mt-0">
                    <span>{formatDate(order.createdAt)}</span>
                    <span className="lg:hidden">·</span>
                    <span className="font-mono lg:hidden">
                      {order.itemCount ?? '—'} {order.itemCount === 1 ? 'item' : 'items'}
                    </span>
                  </div>

                  {/* Desktop items count */}
                  <div className="hidden font-mono text-xs text-[#1A221D] tabular-nums lg:col-span-1 lg:block">
                    {order.itemCount ?? '—'}
                  </div>

                  {/* Total (+ mobile Inspect button) */}
                  <div className="mt-3 flex items-center justify-between border-t border-[#EAECE5] pt-3 lg:col-span-1 lg:mt-0 lg:block lg:border-0 lg:pt-0">
                    <span className="font-mono text-sm font-semibold text-[#1A221D] tabular-nums">
                      {formatCents(order.totalCents)}
                    </span>
                    <button
                      type="button"
                      onClick={() => openOrderDetail(order.orderNumber)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#DFE3DA] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1A221D] transition hover:border-[#2F5D4A] hover:text-[#2F5D4A] lg:hidden cursor-pointer"
                    >
                      Inspect
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {/* Desktop status badge */}
                  <div className="hidden lg:col-span-2 lg:block">
                    <StatusBadge status={order.status} />
                  </div>

                  {/* Desktop Inspect button */}
                  <div className="hidden lg:col-span-1 lg:flex lg:justify-end">
                    <button
                      type="button"
                      onClick={() => openOrderDetail(order.orderNumber)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#DFE3DA] bg-white px-3 py-1.5 text-xs font-semibold text-[#1A221D] transition hover:border-[#2F5D4A] hover:text-[#2F5D4A] cursor-pointer"
                    >
                      Inspect
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      )}

      <OrderDetailDrawer
        order={selectedOrder}
        loading={drawerLoading}
        updating={updatingStatus}
        error={drawerError}
        onClose={closeDrawer}
        onTransition={handleTransition}
      />
    </div>
  );
}
