import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { and, eq, isNotNull, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { orders, productVariants } from "@/db/schema";
import { stripe } from "@/lib/stripe";
import { sendEmail } from "@/lib/email";
import { formatUSD } from "@/lib/money";

export async function POST(req: Request) {
  const signature = req.headers.get("stripe-signature");
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!signature || !secret) return NextResponse.json({ error: "Missing signature" }, { status: 400 });

  let event: Stripe.Event;
  try {
    event = stripe().webhooks.constructEvent(await req.text(), signature, secret);
  } catch (err) {
    console.error("Webhook signature failed", err);
    return NextResponse.json({ error: "Bad signature" }, { status: 400 });
  }

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    const session = event.data.object as Stripe.Checkout.Session;
    if (session.payment_status === "paid") await markPaid(session);
  }
  if (event.type === "checkout.session.expired") {
    const session = event.data.object as Stripe.Checkout.Session;
    await db.update(orders).set({ status: "CANCELLED" }).where(and(eq(orders.stripeSessionId, session.id), eq(orders.status, "PENDING")));
  }
  return NextResponse.json({ received: true });
}

async function markPaid(session: Stripe.Checkout.Session) {
  const orderId = session.metadata?.orderId;
  if (!orderId) return;
  const existing = await db.query.orders.findFirst({ where: eq(orders.id, orderId), with: { items: true } });
  if (!existing || existing.status !== "PENDING") return; // already handled (webhooks can repeat)

  const shipping = session.collected_information?.shipping_details;
  const addr = shipping?.address ?? session.customer_details?.address;
  const email = session.customer_details?.email ?? existing.email;

  const order = await db.transaction(async (tx) => {
    // Only the first delivery of this event flips PENDING -> PAID.
    const [updated] = await tx.update(orders).set({
      status: "PAID",
      paidAt: new Date(),
      email,
      phone: session.customer_details?.phone ?? null,
      shippingCents: session.total_details?.amount_shipping ?? 0,
      taxCents: session.total_details?.amount_tax ?? 0,
      totalCents: session.amount_total ?? existing.totalCents,
      shipName: shipping?.name ?? session.customer_details?.name ?? null,
      shipLine1: addr?.line1 ?? null,
      shipLine2: addr?.line2 ?? null,
      shipCity: addr?.city ?? null,
      shipState: addr?.state ?? null,
      shipPostal: addr?.postal_code ?? null,
    }).where(and(eq(orders.id, orderId), eq(orders.status, "PENDING"))).returning();
    if (!updated) return null;
    for (const item of existing.items) {
      if (!item.variantId) continue;
      await tx.update(productVariants).set({ stock: sql`greatest(${productVariants.stock} - ${item.quantity}, 0)` })
        .where(and(eq(productVariants.id, item.variantId), isNotNull(productVariants.stock)));
    }
    return { ...updated, items: existing.items };
  });
  if (!order) return;

  if (order.email) {
    const lines = order.items.map((i) => `${i.quantity} × ${i.name}${i.size ? ` (${i.size})` : ""} — ${formatUSD(i.unitPriceCents * i.quantity)}`).join("\n");
    await sendEmail(order.email, `Your Nyumbani order #${order.number}`,
      `Asante for your order!\n\n${lines}\n\nTotal paid: ${formatUSD(order.totalCents)}\n\nWe'll email you again when it ships.`);
  }
}
