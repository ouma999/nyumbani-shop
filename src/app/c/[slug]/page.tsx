import Link from "next/link";
import { notFound } from "next/navigation";
import { and, asc, desc, eq, type SQL } from "drizzle-orm";
import { db } from "@/lib/db";
import { categories as C, products as P } from "@/db/schema";
import { ProductCard } from "@/components/ProductCard";
import { withSizes } from "@/lib/catalog";

export const dynamic = "force-dynamic";

const SORTS: Record<string, SQL> = {
  popular: desc(P.featured),
  "price-asc": asc(P.priceCents),
  "price-desc": desc(P.priceCents),
  newest: desc(P.createdAt),
};

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const c = await db.query.categories.findFirst({ where: eq(C.slug, slug) });
  return { title: c?.name ?? "Not found" };
}

export default async function CategoryPage({ params, searchParams }: {
  params: Promise<{ slug: string }>; searchParams: Promise<{ sort?: string }>;
}) {
  const { slug } = await params;
  const { sort = "popular" } = await searchParams;
  const category = await db.query.categories.findFirst({ where: eq(C.slug, slug) });
  if (!category) notFound();
  const productsRaw = await db.select().from(P)
    .where(and(eq(P.categoryId, category.id), eq(P.active, true)))
    .orderBy(SORTS[sort] ?? SORTS.popular, asc(P.name));
  const products = await withSizes(productsRaw);
  const light = category.color.toUpperCase() === "#F0B429";

  return (
    <main className="wrap">
      <div className="crumbs"><Link href="/">Home</Link> / {category.name}</div>
      <div className="cat-banner" style={{ background: category.color, color: light ? "#0F2A1D" : "#fff" }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={category.image} alt="" />
        <div><h1>{category.name}</h1><p>{category.blurb}</p></div>
      </div>
      <div className="section-head" style={{ marginTop: 24 }}>
        <span className="muted">{products.length} items</span>
        <form className="sort-form" style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <label htmlFor="sort" style={{ fontSize: 14 }}>Sort by</label>
          <select id="sort" name="sort" defaultValue={sort} style={{ height: 40, borderRadius: 8, padding: "0 10px" }}>
            <option value="popular">Most popular</option>
            <option value="price-asc">Price: low to high</option>
            <option value="price-desc">Price: high to low</option>
            <option value="newest">Newest</option>
          </select>
          <button className="btn btn-sm btn-outline">Apply</button>
        </form>
      </div>
      {products.length === 0 ? (
        <p className="muted">New stock for this aisle is on its way from Kenya.</p>
      ) : (
        <div className="grid">{products.map((p) => <ProductCard key={p.id} p={p} />)}</div>
      )}
    </main>
  );
}
