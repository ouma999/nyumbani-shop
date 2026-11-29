import Link from "next/link";
import { notFound } from "next/navigation";
import { and, eq, ne } from "drizzle-orm";
import { db } from "@/lib/db";
import { products as P } from "@/db/schema";
import { withSizes, withSizesOne } from "@/lib/catalog";
import { ProductView } from "@/components/ProductView";
import { ProductCard } from "@/components/ProductCard";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const p = await db.query.products.findFirst({ where: eq(P.slug, slug) });
  return { title: p?.name ?? "Not found" };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await db.query.products.findFirst({ where: eq(P.slug, slug), with: { category: true } });
  if (!product || !product.active) notFound();
  const p = await withSizesOne(product);
  const relatedRaw = await db.select().from(P)
    .where(and(eq(P.categoryId, p.categoryId), eq(P.active, true), ne(P.id, p.id))).limit(6);
  const related = await withSizes(relatedRaw);

  return (
    <main className="wrap">
      <div className="crumbs"><Link href="/">Home</Link> / <Link href={`/c/${p.category.slug}`}>{p.category.name}</Link> / {p.name}</div>
      <ProductView product={{ id: p.id, slug: p.slug, name: p.name, image: p.image, description: p.description }} sizes={p.sizes} />
      {related.length > 0 && (
        <section className="section">
          <div className="section-head"><h2>More from {p.category.name}</h2><Link href={`/c/${p.category.slug}`}>View all</Link></div>
          <div className="grid">{related.map((r) => <ProductCard key={r.id} p={r} />)}</div>
        </section>
      )}
    </main>
  );
}
