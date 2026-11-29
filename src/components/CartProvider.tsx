"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

// `id` is the size/variant id (what the cart is keyed by); `productId` is the parent product.
export type CartItem = { id: string; productId: string; slug: string; name: string; size: string; image: string; priceCents: number; qty: number };

type Cart = {
  items: CartItem[];
  count: number;
  subtotalCents: number;
  add: (item: Omit<CartItem, "qty">, qty?: number) => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
};

const CartContext = createContext<Cart | null>(null);
// Bumped to v2 when carts became keyed by size/variant id instead of product id,
// so an old cart (which would checkout against the wrong size) is simply dropped.
const KEY = "nyumbani_cart_v2";

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setItems(JSON.parse(raw));
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch {}
  }, [items, loaded]);

  const add = useCallback((item: Omit<CartItem, "qty">, qty = 1) => {
    setItems((prev) => {
      const found = prev.find((i) => i.id === item.id);
      if (found) return prev.map((i) => (i.id === item.id ? { ...i, qty: Math.min(99, i.qty + qty) } : i));
      return [...prev, { ...item, qty }];
    });
  }, []);
  const setQty = useCallback((id: string, qty: number) => {
    setItems((prev) => (qty <= 0 ? prev.filter((i) => i.id !== id) : prev.map((i) => (i.id === id ? { ...i, qty: Math.min(99, qty) } : i))));
  }, []);
  const remove = useCallback((id: string) => setItems((prev) => prev.filter((i) => i.id !== id)), []);
  const clear = useCallback(() => {
    try { localStorage.removeItem(KEY); } catch {}
    setItems([]);
  }, []);

  const value = useMemo<Cart>(() => ({
    items,
    count: items.reduce((n, i) => n + i.qty, 0),
    subtotalCents: items.reduce((n, i) => n + i.qty * i.priceCents, 0),
    add, setQty, remove, clear,
  }), [items, add, setQty, remove, clear]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside CartProvider");
  return ctx;
}
