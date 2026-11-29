import Link from "next/link";
import { notFound } from "next/navigation";
import { asc, desc, ne } from "drizzle-orm";
import { db } from "@/lib/db";
import { orders as O, products as P } from "@/db/schema";
import { isAdmin } from "@/lib/session";
import { setOrderStatus } from "@/lib/admin-actions";
import { formatUSD } from "@/lib/money";
import { Alert } from "@/components/Alert";

export const dynamic = "force-dynamic";
export const metadata = { title: "Admin" };

export default async function Admin({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  if (!(await isAdmin())) notFound();
  const { saved } = await searchParams;
  const [orders, products] = await Promise.all([
    db.query.orders.findMany({ where: ne(O.status, "PENDING"), with: { items: true }, orderBy: desc(O.createdAt), limit: 50 }),
    db.query.products.findMany({ with: { category: true, variants: true }, orderBy: asc(P.name) }),
  ]);
  products.sort((a, b) => a.category.sortOrder - b.category.sortOrder || a.name.localeCompare(b.name));
  return (
    <main className="wrap">
      <div className="section-head"><h2 style={{ fontSize: 28 }}>Admin</h2><Link href="/admin/products/new" className="btn btn-sm">+ Add product</Link></div>
      <Alert ok={saved ? "Product saved." : undefined} />

      <h3 style={{ fontSize: 20, margin: "24px 0 8px" }}>Recent orders</h3>
      {orders.length === 0 ? <p className="muted">No paid orders yet.</p> : (
        <div className="table-wrap"><table className="table">
          <thead><tr><th>#</th><th>Date</th><th>Customer</th><th>Ship to</th><th>Items</th><th>Total</th><th>Status</th></tr></thead>
          <tbody>{orders.map((o) => (
            <tr key={o.id}>
              <td>{o.number}</td>
              <td>{o.createdAt.toLocaleDateString("en-US")}</td>
              <td>{o.email}<br /><span className="muted">{o.userId ? "Account" : "Guest"}{o.phone ? ` · ${o.phone}` : ""}</span></td>
              <td style={{ fontSize: 14 }}>{o.shipName}<br />{o.shipLine1}{o.shipLine2 ? `, ${o.shipLine2}` : ""}<br />{o.shipCity}, {o.shipState} {o.shipPostal}</td>
              <td style={{ fontSize: 14 }}>{o.items.map((i) => `${i.quantity} × ${i.name}${i.size ? ` (${i.size})` : ""}`).join(", ")}</td>
              <td>{formatUSD(o.totalCents)}</td>
              <td>
                <form action={setOrderStatus} style={{ display: "flex", gap: 6 }}>
                  <input type="hidden" name="id" value={o.id} />
                  <select name="status" defaultValue={o.status} aria-label={`Status of order ${o.number}`} style={{ height: 36 }}>
                    <option value="PAID">Paid</option><option value="SHIPPED">Shipped</option><option value="CANCELLED">Cancelled</option>
                  </select>
                  <button className="btn btn-sm btn-outline">Save</button>
                </form>
              </td>
            </tr>
          ))}</tbody>
        </table></div>
      )}

      <h3 style={{ fontSize: 20, margin: "40px 0 8px" }}>Products ({products.length})</h3>
      <div className="table-wrap"><table className="table">
        <thead><tr><th></th><th>Name</th><th>Aisle</th><th>Sizes &amp; prices</th><th>Shown</th><th></th></tr></thead>
        <tbody>{products.map((p) => {
          const sizes = [...p.variants].sort((a, b) => a.sortOrder - b.sortOrder || a.priceCents - b.priceCents);
          return (
            <tr key={p.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <td><img src={p.image || "/images/pantry.png"} alt="" width={40} height={40} /></td>
              <td>{p.name}{p.featured ? " ★" : ""}</td>
              <td>{p.category.name}</td>
              <td style={{ fontSize: 14 }}>
                {sizes.length === 0 ? "—" : sizes.map((s) => `${s.label} ${formatUSD(s.priceCents)}${s.stock !== null ? ` (${s.stock})` : ""}`).join(" · ")}
              </td>
              <td>{p.active ? "Yes" : "Hidden"}</td>
              <td><Link href={`/admin/products/${p.id}`}>Edit</Link></td>
            </tr>
          );
        })}</tbody>
      </table></div>
    </main>
  );
}
