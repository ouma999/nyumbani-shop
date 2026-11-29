import Link from "next/link";
import type { WithSizes } from "@/lib/catalog";
import { groupByStyle, isOutOfStock } from "@/lib/variant";
import { formatUSD } from "@/lib/money";
import { AddButton } from "./AddToCart";

export function ProductCard({ p }: { p: WithSizes }) {
  const sizes = p.sizes;
  const inStock = sizes.filter((s) => !isOutOfStock(s));
  const soldOut = sizes.length > 0 && inStock.length === 0;
  const cheapest = sizes.length ? sizes.reduce((a, b) => (b.priceCents < a.priceCents ? b : a)) : null;
  const groups = groupByStyle(sizes);

  let action;
  if (soldOut || !cheapest) {
    action = <button className="btn btn-sm" disabled style={{ alignSelf: "flex-start" }}>Sold out</button>;
  } else if (sizes.length === 1) {
    const v = sizes[0];
    action = (
      <AddButton item={{ id: v.id, productId: p.id, slug: p.slug, name: p.name, size: v.label, image: v.image || p.image, priceCents: v.priceCents }} />
    );
  } else {
    action = <Link href={`/p/${p.slug}`} className="btn btn-sm" style={{ alignSelf: "flex-start" }}>Choose size</Link>;
  }

  // For a style × size grid (e.g. Akala's 28 combos) list the styles, not every combo.
  const sizeLine = groups ? groups.map((g) => g.style).join(" · ") : sizes.map((s) => s.label).join(" · ");

  return (
    <div className="card">
      <Link href={`/p/${p.slug}`} className="card-img" aria-label={p.name}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.image || "/images/pantry.png"} alt="" />
      </Link>
      {action}
      <div className="price">
        {soldOut ? "Sold out" : cheapest ? (sizes.length > 1 ? `From ${formatUSD(cheapest.priceCents)}` : formatUSD(cheapest.priceCents)) : formatUSD(p.priceCents)}
      </div>
      <Link href={`/p/${p.slug}`} className="card-name">{p.name}</Link>
      <div className="card-size">{sizes.length ? sizeLine : p.size}</div>
    </div>
  );
}
