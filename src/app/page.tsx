import Link from "next/link";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { categories as C, products as P } from "@/db/schema";
import { ProductCard } from "@/components/ProductCard";
import { withSizes } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function Home() {
  const categoriesRaw = await db.query.categories.findMany({
    orderBy: asc(C.sortOrder),
    with: { products: { where: eq(P.active, true), orderBy: [asc(P.createdAt), asc(P.name)], limit: 6 } },
  });
  const categories = await Promise.all(categoriesRaw.map(async (c) => ({ ...c, products: await withSizes(c.products) })));
  const featuredRaw = await db.select().from(P).where(and(eq(P.active, true), eq(P.featured, true))).orderBy(asc(P.createdAt), asc(P.name)).limit(6);
  const featured = await withSizes(featuredRaw);
  const tea = categories.find((c) => c.slug === "tea-and-coffee");
  const crafts = categories.find((c) => c.slug === "crafts");
  const spices = categories.find((c) => c.slug === "spices");

  return (
    <main className="wrap">
      <section className="hero-grid">
        <div className="hero">
          <div className="hero-text">
            <div className="eyebrow">THIS WEEK</div>
            <h1>Taste of home, delivered.</h1>
            <p>Kenyan tea, spices, flour and more, shipped across the US.</p>
            <Link href="/search" className="btn btn-light" style={{ alignSelf: "flex-start" }}>Shop now</Link>
          </div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/tea.png" alt="A cup of Kenyan chai" />
        </div>
        <div className="promo-col">
          <Link href={`/c/${spices?.slug ?? "spices"}`} className="promo" style={{ background: "#FDEBE6" }}>
            <div style={{ flex: 1 }}><strong>Spice up dinner</strong><span>Shop spices</span></div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/pack-spice.png" alt="" />
          </Link>
          <Link href={`/c/${crafts?.slug ?? "crafts"}`} className="promo" style={{ background: "#F3EADF" }}>
            <div style={{ flex: 1 }}><strong>Kenyan crafts</strong><span>Shop gifts</span></div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/images/crafts.png" alt="" style={{ borderRadius: 8 }} />
          </Link>
        </div>
      </section>

      <section className="section">
        <div className="section-head"><h2>Shop by department</h2></div>
        <div className="depts">
          {categories.map((c) => (
            <Link key={c.id} href={`/c/${c.slug}`} className="dept">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.image} alt="" style={{ background: `${c.color}22` }} />
              {c.name}
            </Link>
          ))}
        </div>
      </section>

      {featured.length > 0 && (
        <section className="section">
          <div className="section-head"><h2>Popular right now</h2><Link href="/search">View all</Link></div>
          <div className="grid">{featured.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        </section>
      )}

      {[tea, crafts].filter(Boolean).map((c) => c && c.products.length > 0 && (
        <section className="section" key={c.id}>
          <div className="section-head"><h2>{c.name}</h2><Link href={`/c/${c.slug}`}>View all</Link></div>
          <div className="grid">{c.products.map((p) => <ProductCard key={p.id} p={p} />)}</div>
        </section>
      ))}
    </main>
  );
}
