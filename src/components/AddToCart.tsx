"use client";

import { useState } from "react";
import { useCart, type CartItem } from "./CartProvider";

type Item = Omit<CartItem, "qty">;

export function AddButton({ item }: { item: Item }) {
  const { add } = useCart();
  const [done, setDone] = useState(false);
  return (
    <button
      className="btn btn-sm"
      style={{ alignSelf: "flex-start" }}
      onClick={() => { add(item); setDone(true); setTimeout(() => setDone(false), 1200); }}
      aria-label={`Add ${item.name} to cart`}
    >
      {done ? "Added ✓" : "+ Add"}
    </button>
  );
}

export function AddWithQty({ item }: { item: Item }) {
  const { add } = useCart();
  const [qty, setQty] = useState(1);
  const [done, setDone] = useState(false);
  return (
    <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
      <div className="qty">
        <button onClick={() => setQty(Math.max(1, qty - 1))} aria-label="Decrease quantity">−</button>
        <span aria-live="polite">{qty}</span>
        <button onClick={() => setQty(Math.min(99, qty + 1))} aria-label="Increase quantity">+</button>
      </div>
      <button className="btn" onClick={() => { add(item, qty); setDone(true); setTimeout(() => setDone(false), 1500); }}>
        {done ? "Added to cart ✓" : "Add to cart"}
      </button>
    </div>
  );
}
