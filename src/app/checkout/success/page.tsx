import Link from "next/link";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { orders } from "@/db/schema";
import { formatUSD } from "@/lib/money";
import { ClearCart } from "./ClearCart";

export const dynamic = "force-dynamic";
export const metadata = { title: "Order placed" };

export default async function Success({ searchParams }: { searchParams: Promise<{ session_id?: string }> }) {
  const { session_id } = await searchParams;
  const order = session_id
    ? await db.query.orders.findFirst({ where: eq(orders.stripeSessionId, session_id), with: { items: true } })
    : null;
  return (
    <main className="wrap" style={{ maxWidth: 640, textAlign: "center", paddingTop: 48 }}>
      <ClearCart />
      <h1 style={{ fontSize: 34, fontWeight: 800 }}>Asante! Your order is in.</h1>
      {order ? (
        <>
          <p className="muted">Order #{order.number}. A receipt is on its way to your email.</p>
          <div className="summary" style={{ textAlign: "left", marginTop: 24 }}>
            {order.items.map((i) => (
              <div className="summary-row" key={i.id}><span>{i.quantity} × {i.name}{i.size ? ` (${i.size})` : ""}</span><span>{formatUSD(i.unitPriceCents * i.quantity)}</span></div>
            ))}
            <div className="summary-row summary-total"><span>Subtotal</span><span>{formatUSD(order.subtotalCents)}</span></div>
          </div>
        </>
      ) : <p className="muted">A receipt is on its way to your email.</p>}
      <p style={{ marginTop: 24 }}>
        <Link href="/" className="btn">Keep shopping</Link>
      </p>
      <p className="muted" style={{ fontSize: 14 }}>Want to track orders next time? <Link href="/signup">Create an account</Link> before you check out.</p>
    </main>
  );
}
