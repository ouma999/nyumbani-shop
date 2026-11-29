import Link from "next/link";
import { redirect } from "next/navigation";
import { and, desc, eq, ne } from "drizzle-orm";
import { db } from "@/lib/db";
import { orders as O } from "@/db/schema";
import { currentUser, isAdmin } from "@/lib/session";
import { logout } from "@/lib/auth-actions";
import { formatUSD } from "@/lib/money";
import { Alert } from "@/components/Alert";

export const dynamic = "force-dynamic";
export const metadata = { title: "Your account" };

export default async function Account({ searchParams }: { searchParams: Promise<{ welcome?: string; reset?: string }> }) {
  const user = await currentUser();
  if (!user) redirect("/login?next=/account");
  const { welcome, reset } = await searchParams;
  const [orders, admin] = await Promise.all([
    db.query.orders.findMany({
      where: and(eq(O.userId, user.id), ne(O.status, "PENDING")),
      with: { items: true }, orderBy: desc(O.createdAt),
    }),
    isAdmin(),
  ]);
  return (
    <main className="wrap" style={{ maxWidth: 900 }}>
      <div className="section-head">
        <h2 style={{ fontSize: 28 }}>Hi, {user.firstName}</h2>
        <div style={{ display: "flex", gap: 12 }}>
          {admin && <Link href="/admin" className="btn btn-sm btn-outline">Admin</Link>}
          <form action={logout}><button className="btn btn-sm btn-outline">Sign out</button></form>
        </div>
      </div>
      <Alert ok={welcome ? "Your account is ready. Karibu!" : reset ? "Your password has been changed." : undefined} />
      <p className="muted">{user.email}{user.phone ? ` · ${user.phone}` : ""}</p>
      <h3 style={{ fontSize: 20, margin: "28px 0 8px" }}>Your orders</h3>
      {orders.length === 0 ? <p className="muted">No orders yet. <Link href="/">Start shopping</Link></p> : (
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th>Order</th><th>Date</th><th>Items</th><th>Status</th><th>Total</th></tr></thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id}>
                  <td>#{o.number}</td>
                  <td>{o.createdAt.toLocaleDateString("en-US")}</td>
                  <td>{o.items.map((i) => `${i.quantity} × ${i.name}${i.size ? ` (${i.size})` : ""}`).join(", ")}</td>
                  <td><span className={`badge badge-${o.status}`}>{o.status.toLowerCase()}</span></td>
                  <td>{formatUSD(o.totalCents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
