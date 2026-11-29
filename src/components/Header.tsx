import Link from "next/link";
import { asc } from "drizzle-orm";
import { db } from "@/lib/db";
import { categories as categoriesT } from "@/db/schema";
import { currentUser } from "@/lib/session";
import { CartBadge } from "./CartBadge";

export async function Header() {
  const [categories, user] = await Promise.all([
    db.select().from(categoriesT).orderBy(asc(categoriesT.sortOrder)),
    currentUser(),
  ]);
  return (
    <header className="header">
      <div className="wrap header-row">
        <Link href="/" className="logo"><span className="logo-dot" aria-hidden="true" />nyumbani</Link>
        <form action="/search" role="search" className="search">
          <label htmlFor="q" className="sr-only">Search</label>
          <input id="q" name="q" type="search" placeholder="Search Ketepa, unga, Royco and more" />
          <button aria-label="Search">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
          </button>
        </form>
        <div className="header-links">
          {user ? (
            <Link href="/account" className="header-link">Hi, {user.firstName}<strong>Account</strong></Link>
          ) : (
            <Link href="/login" className="header-link">Sign in<strong>Account</strong></Link>
          )}
          <CartBadge />
        </div>
      </div>
      <nav className="subnav" aria-label="Departments">
        <div className="wrap">
          <Link href="/search" style={{ fontWeight: 600 }}>All departments</Link>
          {categories.map((c) => <Link key={c.id} href={`/c/${c.slug}`}>{c.name}</Link>)}
        </div>
      </nav>
    </header>
  );
}
