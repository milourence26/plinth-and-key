import { createContext, useContext, useEffect, useMemo, useReducer, useState } from 'react';

export const CART_STORAGE_KEY = 'plinth_key_cart_v1';
export const FREE_SHIPPING_THRESHOLD_CENTS = 15000;
export const FLAT_SHIPPING_CENTS = 1200;
export const TAX_RATE = 0.08;

function loadStoredItems() {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(
        (item) =>
          item &&
          Number.isInteger(Number(item.productId)) &&
          Number(item.productId) > 0 &&
          Number.isInteger(Number(item.quantity)) &&
          Number(item.quantity) > 0 &&
          typeof item.name === 'string' &&
          Number.isFinite(Number(item.priceCents))
      )
      .map((item) => ({
        productId: Number(item.productId),
        slug: String(item.slug || ''),
        name: item.name,
        priceCents: Number(item.priceCents),
        stockQty: Math.max(1, Number(item.stockQty || 20)),
        imageUrl: String(item.imageUrl || ''),
        quantity: Math.min(20, Number(item.quantity)),
      }));
  } catch {
    return [];
  }
}

function cartReducer(state, action) {
  switch (action.type) {
    case 'ADD_ITEM': {
      const { product, qty } = action;
      const maxStock = Math.min(20, Math.max(0, Number(product.stockQty ?? 0)));
      if (maxStock <= 0) return state;

      const existing = state.find((i) => i.productId === Number(product.id));
      if (existing) {
        const nextQty = Math.min(maxStock, existing.quantity + qty);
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
          quantity: Math.min(maxStock, Math.max(1, qty)),
        },
      ];
    }

    case 'UPDATE_QTY': {
      const { productId, qty } = action;
      if (qty <= 0) {
        return state.filter((i) => i.productId !== Number(productId));
      }
      return state.map((i) =>
        i.productId === Number(productId)
          ? { ...i, quantity: Math.min(Math.min(20, i.stockQty), qty) }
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
