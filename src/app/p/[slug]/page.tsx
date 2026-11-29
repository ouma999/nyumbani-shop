import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/lib/db";
import { products as P } from "@/db/schema";
import { formatUSD } from "@/lib/money";
import { AddWithQty } from "@/components/AddToCart";
import { ProductCard } from "@/components/ProductCard";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await db.query.products.findFirst({ where: eq(P.slug, slug) });
  return { title: p?.name ?? "Not found" };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await db.query.products.findFirst({ where: eq(P.slug, slug), with: { category: true } });
  if (!p || !p.active) notFound();
  const related = await db.select().from(P)
    .where(and(eq(P.categoryId, p.categoryId), eq(P.active, true), ne(P.id, p.id))).limit(6);
  const soldOut = p.stock !== null && p.stock <= 0;

  return (
    <main className="wrap">
      <div className="crumbs"><Link href="/">Home</Link> / <Link href={`/c/${p.category.slug}`}>{p.category.name}</Link> / {p.name}</div>
      <div className="product">
        <div className="product-img">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={p.image || "/images/pantry.png"} alt={p.name} />
        </div>
        <div className="product-info">
          <h1>{p.name}</h1>
          <div className="muted">{p.size}</div>
          <div className="price" style={{ fontSize: 28 }}>{formatUSD(p.priceCents)}</div>
          {p.description && <p style={{ margin: 0, lineHeight: 1.6 }}>{p.description}</p>}
          {soldOut ? (
            <div className="alert alert-error">Sold out. More arriving with the next shipment.</div>
          ) : (
            <AddWithQty item={{ id: p.id, slug: p.slug, name: p.name, size: p.size, image: p.image, priceCents: p.priceCents }} />
          )}
          <p className="muted" style={{ margin: 0, fontSize: 14 }}>Ships from Dallas, TX. Guest checkout available.</p>
        </div>
      </div>
      {related.length > 0 && (
        <section className="section">
          <div className="section-head"><h2>More from {p.category.name}</h2><Link href={`/c/${p.category.slug}`}>View all</Link></div>
          <div className="grid">{related.map((r) => <ProductCard key={r.id} p={r} />)}</div>
        </section>
      )}
    </main>
  );
}
