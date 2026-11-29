'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useOptimistic,
  useState,
  useTransition,
} from 'react';

import { addToCart, getCart, updateCartLine } from '@/lib/cart/actions';
import type { Cart } from '@/lib/shopify/types';

/**
 * Cart state.
 *
 * The server is the authority — prices and stock are recomputed there on every
 * mutation. This holds the last known cart and an optimistic quantity overlay
 * so the drawer responds instantly, then reconciles.
 *
 * Deliberately not persisted to localStorage. A mirrored cart drifts from real
 * prices and stock, and reconciling it is worse than a round trip.
 */

interface CartContextValue {
  cart: Cart | null;
  isOpen: boolean;
  isPending: boolean;
  error: string | null;
  open: () => void;
  close: () => void;
  add: (variantId: string, quantity?: number) => void;
  setQuantity: (lineId: string, quantity: number) => void;
  /**
   * Replaces the cart wholesale with one a server action returned.
   *
   * Points redemption changes the discount and the total but no line, so it
   * has nothing to do optimistically and nothing to reconcile — it hands back
   * the authoritative cart and this swaps it in.
   */
  replace: (cart: Cart) => void;
}

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<Cart | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  /**
   * The cart is hydrated on the client, deliberately.
   *
   * Reading the cart cookie in the server layout would opt every page in the
   * app out of static generation — the whole storefront would render per
   * request for a number in the header. Fetching it here keeps product and
   * collection pages static and cached at the edge.
   *
   * The cost is that the cart count appears a beat after first paint. For a
   * header badge that is the right trade; for anything on the critical path it
   * would not be.
   */
  useEffect(() => {
    let cancelled = false;
    void getCart()
      .then((result) => {
        if (!cancelled) setCart(result);
      })
      .catch(() => {
        // An unreachable cart is an empty cart, not a broken page.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const [optimisticCart, applyOptimistic] = useOptimistic(
    cart,
    (current: Cart | null, change: { lineId: string; quantity: number }) => {
      if (!current) return current;
      const lines = current.lines
        .map((line) =>
          line.id === change.lineId
            ? {
                ...line,
                quantity: change.quantity,
                cost: {
                  ...line.cost,
                  total: {
                    ...line.cost.total,
                    amount: line.cost.amountPerQuantity.amount * change.quantity,
                  },
                },
              }
            : line,
        )
        .filter((line) => line.quantity > 0);

      const subtotal = lines.reduce((sum, line) => sum + line.cost.total.amount, 0);
      return {
        ...current,
        lines,
        totalQuantity: lines.reduce((sum, line) => sum + line.quantity, 0),
        cost: {
          ...current.cost,
          subtotal: { ...current.cost.subtotal, amount: subtotal },
          total: { ...current.cost.total, amount: subtotal },
        },
      };
    },
  );

  const add = useCallback((variantId: string, quantity = 1) => {
    setError(null);
    setIsOpen(true);
    startTransition(async () => {
      const result = await addToCart(variantId, quantity);
      if (result.ok && result.cart) {
        setCart(result.cart);
      } else {
        setError(result.message ?? 'unavailable');
      }
    });
  }, []);

  const setQuantity = useCallback(
    (lineId: string, quantity: number) => {
      setError(null);
      startTransition(async () => {
        applyOptimistic({ lineId, quantity });
        const result = await updateCartLine(lineId, quantity);
        if (result.ok && result.cart) {
          setCart(result.cart);
        } else {
          setError(result.message ?? 'unavailable');
        }
      });
    },
    [applyOptimistic],
  );

  const value = useMemo<CartContextValue>(
    () => ({
      cart: optimisticCart,
      isOpen,
      isPending,
      error,
      open: () => setIsOpen(true),
      close: () => setIsOpen(false),
      add,
      setQuantity,
      replace: setCart,
    }),
    [optimisticCart, isOpen, isPending, error, add, setQuantity],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used inside CartProvider.');
  }
  return context;
}
