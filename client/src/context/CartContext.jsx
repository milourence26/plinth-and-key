import { createContext, useContext, useEffect, useMemo, useReducer, useState } from 'react';

export const CART_STORAGE_KEY = 'plinth_key_cart_v1';
export const FREE_SHIPPING_THRESHOLD_CENTS = 15000;
export const FLAT_SHIPPING_CENTS = 1200;
export const TAX_RATE = 0.08;

function sanitizeStockQty(value) {
  if (typeof value === 'number' && Number.isInteger(value) && value > 0) {
    return Math.min(20, value);
  }
  return 20;
}

function loadStoredItems() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const byProductId = new Map();
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      if (typeof item.productId !== 'number' || !Number.isInteger(item.productId) || item.productId <= 0) continue;
      if (typeof item.quantity !== 'number' || !Number.isInteger(item.quantity) || item.quantity <= 0) continue;
      if (typeof item.name !== 'string' || item.name.trim() === '') continue;
      if (typeof item.priceCents !== 'number' || !Number.isFinite(item.priceCents) || item.priceCents < 0) continue;
      if (typeof item.stockQty === 'number' && item.stockQty <= 0) continue;

      const stockQty = sanitizeStockQty(item.stockQty);
      const existing = byProductId.get(item.productId);
      if (existing) {
        const mergedStock = Math.max(existing.stockQty, stockQty);
        byProductId.set(item.productId, {
          ...existing,
          stockQty: mergedStock,
          quantity: Math.min(mergedStock, existing.quantity + item.quantity),
        });
      } else {
        byProductId.set(item.productId, {
          productId: item.productId,
          slug: String(item.slug || ''),
          name: item.name,
          priceCents: Math.round(item.priceCents),
          stockQty,
          imageUrl: String(item.imageUrl || ''),
          quantity: Math.min(stockQty, item.quantity),
        });
      }
    }

    return [...byProductId.values()];
  } catch {
    return [];
  }
}

function cartReducer(state, action) {
  switch (action.type) {
    case 'ADD_ITEM': {
      const { product } = action;
      const safeQty = Math.max(1, Math.floor(Number(action.qty) || 1));
      const maxStock = Math.min(20, Math.max(0, Math.floor(Number(product.stockQty) || 0)));
      if (maxStock <= 0) return state;

      const existing = state.find((i) => i.productId === Number(product.id));
      if (existing) {
        const nextQty = Math.min(maxStock, existing.quantity + safeQty);
        return state.map((i) =>
          i.productId === Number(product.id)
            ? {
                ...i,
                priceCents: Number(product.priceCents),
                stockQty: maxStock,
                quantity: nextQty,
              }
            : i
        );
      }

      return [
        ...state,
        {
          productId: Number(product.id),
          slug: product.slug,
          name: product.name,
          priceCents: Number(product.priceCents),
          stockQty: maxStock,
          imageUrl: product.imageUrl,
          quantity: Math.min(maxStock, safeQty),
        },
      ];
    }

    case 'UPDATE_QTY': {
      const { productId } = action;
      const nextQty = Math.floor(Number(action.qty));
      if (!Number.isFinite(nextQty)) return state;
      if (nextQty <= 0) {
        return state.filter((i) => i.productId !== Number(productId));
      }
      return state.map((i) =>
        i.productId === Number(productId)
          ? { ...i, quantity: Math.min(Math.min(20, sanitizeStockQty(i.stockQty)), nextQty) }
          : i
      );
    }

    case 'REMOVE_ITEM':
      return state.filter((i) => i.productId !== Number(action.productId));

    case 'SYNC_SHORTAGES': {
      const byId = new Map(
        action.shortages.map((s) => [Number(s.productId), Math.max(0, Number(s.available))])
      );
      return state
        .map((item) => {
          if (!byId.has(item.productId)) return item;
          const available = byId.get(item.productId);
          if (available <= 0) return null;
          return {
            ...item,
            stockQty: available,
            quantity: Math.min(item.quantity, available),
          };
        })
        .filter(Boolean);
    }

    case 'CLEAR':
      return [];

    default:
      return state;
  }
}

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [items, dispatch] = useReducer(cartReducer, undefined, loadStoredItems);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items));
    } catch {
      // Ignore quota/storage errors in restricted browser modes
    }
  }, [items]);

  const value = useMemo(() => {
    const itemCount = items.reduce((sum, item) => sum + item.quantity, 0);
    const subtotalCents = items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0);

    return {
      items,
      itemCount,
      subtotalCents,
      isDrawerOpen,
      openDrawer: () => setIsDrawerOpen(true),
      closeDrawer: () => setIsDrawerOpen(false),
      addItem: (product, qty = 1) => dispatch({ type: 'ADD_ITEM', product, qty }),
      updateQuantity: (productId, qty) => dispatch({ type: 'UPDATE_QTY', productId, qty }),
      removeItem: (productId) => dispatch({ type: 'REMOVE_ITEM', productId }),
      syncWithShortages: (shortages) => dispatch({ type: 'SYNC_SHORTAGES', shortages }),
      clearCart: () => dispatch({ type: 'CLEAR' }),
    };
  }, [items, isDrawerOpen]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return ctx;
}
