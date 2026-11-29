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

