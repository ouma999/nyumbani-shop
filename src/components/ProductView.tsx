"use client";

import { useEffect, useState } from "react";
import { useCart } from "./CartProvider";
import { groupByStyle, isOutOfStock, splitLabel } from "@/lib/variant";
import { formatUSD } from "@/lib/money";
import type { Variant } from "@/db/schema";

type Product = { id: string; slug: string; name: string; image: string; description: string };

const pickerButtonStyle = (pressed: boolean, out: boolean) => ({
  opacity: out ? 0.5 : 1,
  background: pressed ? "var(--green)" : undefined,
  color: pressed ? "#fff" : undefined,
});

const rowStyle = { display: "flex", gap: 8, flexWrap: "wrap" as const };

function defaultVariant(variants: Variant[]) {
  return variants.find((v) => !isOutOfStock(v)) ?? variants[0];
}

export function ProductView({ product, sizes }: { product: Product; sizes: Variant[] }) {
  const { add } = useCart();
  const groups = groupByStyle(sizes);
  const [selectedId, setSelectedId] = useState(() => defaultVariant(sizes)?.id);
  const selected = sizes.find((v) => v.id === selectedId);
  const selectedParts = selected ? splitLabel(selected.label) : null;
  const selectedStyle = selectedParts?.[0];
  const selectedSizePart = selectedParts?.[1];

  const sold = !selected || isOutOfStock(selected);
  const cap = selected?.stock != null ? Math.max(0, Math.min(99, selected.stock)) : 99;
  const [qty, setQty] = useState(1);
  const [done, setDone] = useState(false);

  // Keep the quantity in range whenever the chosen option (and its stock cap) changes.
  useEffect(() => {
    setQty((q) => Math.max(1, Math.min(q, Math.max(cap, 1))));
  }, [selectedId, cap]);

  function pickStyle(style: string) {
    if (!groups) return;
    const group = groups.find((g) => g.style === style);
    if (!group) return;
    const match = group.options.find((v) => splitLabel(v.label)?.[1] === selectedSizePart && !isOutOfStock(v))
      ?? group.options.find((v) => !isOutOfStock(v))
      ?? group.options[0];
    setSelectedId(match.id);
  }
  function pickSize(sizePart: string) {
    if (!groups) return;
    const group = groups.find((g) => g.style === selectedStyle) ?? groups[0];
    const match = group.options.find((v) => splitLabel(v.label)?.[1] === sizePart);
    if (match) setSelectedId(match.id);
  }

  const activeImage = selected?.image || product.image;

  // Union of size labels across all styles, in the order they first appear.
  const sizeParts: string[] = [];
  if (groups) {
    for (const g of groups) for (const v of g.options) {
      const part = splitLabel(v.label)?.[1];
      if (part && !sizeParts.includes(part)) sizeParts.push(part);
    }
  }

  return (
    <div className="product">
      <div className="product-img">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={activeImage || "/images/pantry.png"} alt={product.name} />
      </div>
      <div className="product-info">
        <h1>{product.name}</h1>
        {product.description && <p style={{ margin: 0, lineHeight: 1.6 }}>{product.description}</p>}

        {sizes.length === 0 ? (
          <div className="alert alert-error">Sold out. More arriving with the next shipment.</div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
            {groups ? (
              <>
                <div role="group" aria-label="Style" style={rowStyle}>
                  {groups.map((g) => {
                    const out = g.options.every(isOutOfStock);
                    const pressed = g.style === selectedStyle;
                    return (
                      <button key={g.style} type="button" className="btn btn-sm btn-outline"
                        aria-pressed={pressed} disabled={out} onClick={() => pickStyle(g.style)}
                        style={pickerButtonStyle(pressed, out)}>
                        {g.style}
                      </button>
                    );
                  })}
                </div>
                <div role="group" aria-label="Size" style={rowStyle}>
                  {sizeParts.map((part) => {
                    const group = groups.find((g) => g.style === selectedStyle) ?? groups[0];
                    const v = group.options.find((o) => splitLabel(o.label)?.[1] === part);
                    const out = !v || isOutOfStock(v);
                    const pressed = part === selectedSizePart;
                    return (
                      <button key={part} type="button" className="btn btn-sm btn-outline"
                        aria-pressed={pressed} disabled={out} onClick={() => pickSize(part)}
                        style={pickerButtonStyle(pressed, out)}>
                        {part}{v ? (out ? " — Sold out" : ` — ${formatUSD(v.priceCents)}`) : ""}
                      </button>
                    );
                  })}
                </div>
              </>
            ) : (
              <div role="group" aria-label="Size" style={rowStyle}>
                {sizes.map((v) => {
                  const out = isOutOfStock(v);
                  const pressed = v.id === selectedId;
                  return (
                    <button key={v.id} type="button" className="btn btn-sm btn-outline"
                      aria-pressed={pressed} disabled={out} onClick={() => setSelectedId(v.id)}
                      style={pickerButtonStyle(pressed, out)}>
                      {v.label}{out ? " — Sold out" : ` — ${formatUSD(v.priceCents)}`}
                    </button>
                  );
                })}
              </div>
            )}

            {selected && <div className="price" style={{ fontSize: 28 }}>{formatUSD(selected.priceCents)}</div>}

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
                    add({
                      id: selected!.id, productId: product.id, slug: product.slug, name: product.name,
                      size: selected!.label, image: selected!.image || product.image, priceCents: selected!.priceCents,
                    }, qty);
                    setDone(true);
                    setTimeout(() => setDone(false), 1500);
                  }}
                >
                  {done ? "Added to cart ✓" : `Add ${selected!.label} to cart`}
                </button>
              </div>
            )}
          </div>
        )}

        <p className="muted" style={{ margin: 0, fontSize: 14 }}>Ships from Dallas, TX. Guest checkout available.</p>
      </div>
    </div>
  );
}
