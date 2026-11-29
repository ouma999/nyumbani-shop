import Link from "next/link";
import type { Product } from "@/db/schema";
import { formatUSD } from "@/lib/money";
import { AddButton } from "./AddToCart";

export function ProductCard({ p }: { p: Product }) {
  const item = { id: p.id, slug: p.slug, name: p.name, size: p.size, image: p.image, priceCents: p.priceCents };
  return (
    <div className="card">
      <Link href={`/p/${p.slug}`} className="card-img" aria-label={p.name}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={p.image || "/images/pantry.png"} alt="" />
      </Link>
      <AddButton item={item} />
      <div className="price">{formatUSD(p.priceCents)}</div>
      <Link href={`/p/${p.slug}`} className="card-name">{p.name}</Link>
      <div className="card-size">{p.size}</div>
    </div>
  );
}
