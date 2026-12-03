"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  ApiError,
  addCartItem,
  createCart,
  getCart,
  removeCartItem,
  updateCartItem,
} from "@/lib/api";
import type { Cart } from "@/lib/types";

const STORAGE_KEY = "ff-cart-id";

interface CartContextValue {
  cart: Cart | null;
  loading: boolean;
  addToCart: (productId: number, quantity?: number) => Promise<void>;
  setQuantity: (productId: number, quantity: number) => Promise<void>;
  removeFromCart: (productId: number) => Promise<void>;
}

const CartContext = createContext<CartContextValue | null>(null);

/**
 * Keeps the shopping cart in the API (SQL Server). Only the cart id is stored in the
 * browser (localStorage), so the cart survives page reloads.
 */
export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<Cart | null>(null);
  const [loading, setLoading] = useState(true);

  // Load the existing cart when the app starts.
  useEffect(() => {
    const cartId = localStorage.getItem(STORAGE_KEY);
    if (!cartId) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoading(false);
      return;
    }
    getCart(cartId)
      .then(setCart)
      .catch(() => localStorage.removeItem(STORAGE_KEY)) // cart no longer exists
      .finally(() => setLoading(false));
  }, []);

  /** Returns the id of the current cart, creating a cart first if there is none. */
  const ensureCartId = useCallback(async () => {
    if (cart) return cart.id;
    const created = await createCart();
    localStorage.setItem(STORAGE_KEY, created.id);
    setCart(created);
    return created.id;
  }, [cart]);

  const addToCart = useCallback(
    async (productId: number, quantity = 1) => {
      try {
        setCart(await addCartItem(await ensureCartId(), productId, quantity));
      } catch (error) {
        // The saved cart was deleted on the server: start a new one and try once more.
        if (error instanceof ApiError && error.status === 404) {
          const created = await createCart();
          localStorage.setItem(STORAGE_KEY, created.id);
          setCart(await addCartItem(created.id, productId, quantity));
        } else {
          throw error;
        }
      }
    },
    [ensureCartId],
  );

  const setQuantity = useCallback(
    async (productId: number, quantity: number) => {
      if (!cart) return;
      setCart(await updateCartItem(cart.id, productId, quantity));
    },
    [cart],
  );

  const removeFromCart = useCallback(
    async (productId: number) => {
      if (!cart) return;
      setCart(await removeCartItem(cart.id, productId));
    },
    [cart],
  );

  const value = useMemo(
    () => ({ cart, loading, addToCart, setQuantity, removeFromCart }),
    [cart, loading, addToCart, setQuantity, removeFromCart],
  );
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used inside <CartProvider>");
  return context;
}
