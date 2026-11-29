"use client";

import Link from "next/link";
import { useState } from "react";
import { useCart } from "@/components/CartProvider";
import { formatUSD } from "@/lib/money";

export default function CartPage() {
  const { items, subtotalCents, setQty, remove } = useCart();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function checkout() {
    setBusy(true); setError("");
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ items: items.map((i) => ({ id: i.id, qty: i.qty })) }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) throw new Error(data.error || "Checkout failed");
      window.location.href = data.url;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Checkout failed");
      setBusy(false);
    }
  }

  if (items.length === 0) {
    return (
      <main className="wrap" style={{ textAlign: "center", paddingTop: 64 }}>
        <h1 style={{ fontSize: 28, fontWeight: 800 }}>Your cart is empty</h1>
        <p className="muted">Ketepa, unga and Royco are waiting.</p>
        <Link href="/" className="btn">Start shopping</Link>
      </main>
    );
  }

  return (
    <main className="wrap">
      <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 8 }}>Cart</h1>
      <div className="cart">
        <div>
          {items.map((i) => (
            <div className="cart-line" key={i.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={i.image || "/images/pantry.png"} alt="" />
              <div>
                <Link href={`/p/${i.slug}`} style={{ fontWeight: 600, textDecoration: "none" }}>{i.name}</Link>
                <div className="muted" style={{ fontSize: 14 }}>{i.size}</div>
                <div style={{ display: "flex", gap: 16, alignItems: "center", marginTop: 8 }}>
                  <div className="qty">
                    <button onClick={() => setQty(i.id, i.qty - 1)} aria-label={`Decrease ${i.name}`}>−</button>
                    <span>{i.qty}</span>
                    <button onClick={() => setQty(i.id, i.qty + 1)} aria-label={`Increase ${i.name}`}>+</button>
                  </div>
                  <button className="link-btn" onClick={() => remove(i.id)}>Remove</button>
                </div>
              </div>
              <div className="price">{formatUSD(i.priceCents * i.qty)}</div>
            </div>
          ))}
        </div>
        <aside className="summary">
          <div className="summary-row"><span>Subtotal</span><span>{formatUSD(subtotalCents)}</span></div>
          <div className="summary-row muted" style={{ fontSize: 14 }}><span>Shipping &amp; tax</span><span>At checkout</span></div>
          <div className="summary-row summary-total"><span>Estimated total</span><span>{formatUSD(subtotalCents)}</span></div>
          {error && <div className="alert alert-error">{error}</div>}
          <button className="btn btn-block" onClick={checkout} disabled={busy}>{busy ? "Opening secure checkout…" : "Check out"}</button>
          <p className="muted" style={{ margin: 0, fontSize: 14 }}>
            No account needed. <Link href="/login?next=/cart">Sign in</Link> to save the order to your account.
          </p>
        </aside>
      </div>
    </main>
  );
}
