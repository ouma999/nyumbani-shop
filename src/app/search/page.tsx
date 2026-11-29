import Link from "next/link";
import { and, asc, desc, eq, ilike, or } from "drizzle-orm";
import { db } from "@/lib/db";
import { categories as C, products as P } from "@/db/schema";
import { ProductCard } from "@/components/ProductCard";
import { StoryVideo } from "@/components/StoryVideo";
import { stories } from "@/lib/stories";
import { withSizes } from "@/lib/catalog";

export const dynamic = "force-dynamic";
export const metadata = { title: "All departments" };

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const term = q.trim();

  if (!term) {
    const categories = await db.select().from(C).orderBy(asc(C.sortOrder));
    return (
      <main className="wrap">
        <div className="section-head"><h2>Explore Nyumbani</h2></div>
        <div className="stories">
          {stories.map((s) => (
            <Link key={s.title} href={s.href} className="story">
              <StoryVideo src={s.video} poster={s.poster} label={s.title} />
              <div className="story-text">
                <h3>{s.title}</h3>
                <p>{s.text}</p>
                <span className="story-cta">{s.cta} →</span>
              </div>
            </Link>
          ))}
        </div>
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
      </main>
    );
  }

  const like = `%${term.replace(/[%_\\]/g, (m) => "\\" + m)}%`;
  const rows = await db.select({ p: P }).from(P).innerJoin(C, eq(P.categoryId, C.id))
    .where(and(eq(P.active, true), or(ilike(P.name, like), ilike(C.name, like))))
    .orderBy(desc(P.featured), asc(P.name));
  const products = await withSizes(rows.map((r) => r.p));
  return (
    <main className="wrap">
      <div className="section-head"><h2>Results for “{term}”</h2><span className="muted">{products.length} items</span></div>
      {products.length === 0 ? <p className="muted">Nothing matched. Try “tea”, “unga” or “masala”.</p> : (
        <div className="grid">{products.map((p) => <ProductCard key={p.id} p={p} />)}</div>
      )}
    </main>
  );
}
