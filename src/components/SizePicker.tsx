"use client";

import { useEffect, useState } from "react";
import { useCart } from "./CartProvider";
import { isOutOfStock } from "@/lib/variant";
import { formatUSD } from "@/lib/money";
import type { Variant } from "@/db/schema";

export function SizePicker({ product, sizes }: {
  product: { id: string; slug: string; name: string; image: string };
  sizes: Variant[];
}) {
  const { add } = useCart();
  const firstAvailable = sizes.find((s) => !isOutOfStock(s));
  const [selectedId, setSelectedId] = useState((firstAvailable ?? sizes[0])?.id);
  const selected = sizes.find((s) => s.id === selectedId) ?? sizes[0];
  const sold = !selected || isOutOfStock(selected);
  const cap = selected?.stock != null ? Math.max(0, Math.min(99, selected.stock)) : 99;
  const [qty, setQty] = useState(1);
  const [done, setDone] = useState(false);

  // Keep the quantity in range whenever the chosen size (and its stock cap) changes.
  useEffect(() => {
    setQty((q) => Math.max(1, Math.min(q, Math.max(cap, 1))));
  }, [selectedId, cap]);

  if (!selected) {
    return <div className="alert alert-error">Sold out. More arriving with the next shipment.</div>;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
      <div role="group" aria-label="Size" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        {sizes.map((s) => {
          const out = isOutOfStock(s);
          const pressed = s.id === selectedId;
          return (
            <button
              key={s.id}
              type="button"
              className="btn btn-sm btn-outline"
              aria-pressed={pressed}
              disabled={out}
              onClick={() => setSelectedId(s.id)}
              style={{
                opacity: out ? 0.5 : 1,
                background: pressed ? "var(--green)" : undefined,
                color: pressed ? "#fff" : undefined,
              }}
            >
              {s.label}{out ? " — Sold out" : ` — ${formatUSD(s.priceCents)}`}
            </button>
          );
        })}
      </div>

      <div className="price" style={{ fontSize: 28 }}>{formatUSD(selected.priceCents)}</div>

      {sold ? (
        <div className="alert alert-error">Sold out. More arriving with the next shipment.</div>
      ) : (
        <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <div className="qty">
            <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))} aria-label="Decrease quantity">−</button>
            <span aria-live="polite">{qty}</span>
            <button type="button" onClick={() => setQty((q) => Math.min(cap, q + 1))} aria-label="Increase quantity" disabled={qty >= cap}>+</button>
          </div>
          <button
            className="btn"
            onClick={() => {
              add({ id: selected.id, productId: product.id, slug: product.slug, name: product.name, size: selected.label, image: product.image, priceCents: selected.priceCents }, qty);
              setDone(true);
              setTimeout(() => setDone(false), 1500);
            }}
          >
            {done ? "Added to cart ✓" : `Add ${selected.label} to cart`}
          </button>
        </div>
      )}
    </div>
  );
}
