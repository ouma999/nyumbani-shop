import { NextResponse } from "next/server";
import { z } from "zod";
import type Stripe from "stripe";
import { and, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { orderItems, orders, products as P, productVariants as V } from "@/db/schema";
import { stripe } from "@/lib/stripe";
import { currentUser } from "@/lib/session";
import { shippingConfig, siteUrl } from "@/lib/site";

const Body = z.object({
  items: z.array(z.object({ id: z.string().min(1), qty: z.number().int().min(1).max(99) })).min(1).max(100),
});

export async function POST(req: Request) {
  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Your cart looks empty or invalid." }, { status: 400 });

  // Prices and stock always come from the database, never from the browser.
  // Cart items are keyed by variant (size) id.
  const ids = parsed.data.items.map((i) => i.id);
  const rows = await db.select({ variant: V, product: P }).from(V)
    .innerJoin(P, eq(V.productId, P.id))
    .where(and(inArray(V.id, ids), eq(V.active, true), eq(P.active, true)));
  const lines = parsed.data.items
    .map((i) => ({ qty: i.qty, ...rows.find((r) => r.variant.id === i.id) }))
    .filter((l): l is { qty: number; variant: (typeof rows)[number]["variant"]; product: (typeof rows)[number]["product"] } => !!l.variant);

  if (lines.length === 0) return NextResponse.json({ error: "Those items are no longer available." }, { status: 400 });
  const soldOut = lines.find((l) => l.variant.stock !== null && l.variant.stock < l.qty);
  if (soldOut) return NextResponse.json({ error: `Only ${soldOut.variant.stock} left of ${soldOut.product.name} (${soldOut.variant.label}).` }, { status: 400 });

  const subtotal = lines.reduce((n, l) => n + l.qty * l.variant.priceCents, 0);
  const ship = shippingConfig();
  const user = await currentUser();

  const order = await db.transaction(async (tx) => {
    const [o] = await tx.insert(orders).values({
      userId: user?.id, email: user?.email, subtotalCents: subtotal, totalCents: subtotal,
    }).returning();
    await tx.insert(orderItems).values(lines.map((l) => ({
      orderId: o.id, productId: l.product.id, variantId: l.variant.id, name: l.product.name, size: l.variant.label,
      unitPriceCents: l.variant.priceCents, quantity: l.qty,
    })));
    return o;
  });

  const site = siteUrl();
  const absolute = (src: string) => (src.startsWith("http") ? src : `${site}${src}`);
  const shippingOptions: Stripe.Checkout.SessionCreateParams.ShippingOption[] = [
    { shipping_rate_data: {
      display_name: subtotal >= ship.freeOver ? "Free standard shipping" : "Standard shipping",
      type: "fixed_amount", fixed_amount: { amount: subtotal >= ship.freeOver ? 0 : ship.standard, currency: "usd" },
      delivery_estimate: { minimum: { unit: "business_day", value: 3 }, maximum: { unit: "business_day", value: 7 } },
    } },
    { shipping_rate_data: {
      display_name: "Express shipping", type: "fixed_amount", fixed_amount: { amount: ship.express, currency: "usd" },
      delivery_estimate: { minimum: { unit: "business_day", value: 1 }, maximum: { unit: "business_day", value: 3 } },
    } },
  ];

  try {
    const session = await stripe().checkout.sessions.create({
      mode: "payment",
      line_items: lines.map((l) => {
        const img = l.variant.image || l.product.image;
        return {
          quantity: l.qty,
          price_data: {
            currency: "usd",
            unit_amount: l.variant.priceCents,
            product_data: {
              name: `${l.product.name} (${l.variant.label})`,
              // Stripe can only show images from a public https URL.
              ...(site.startsWith("https") && img ? { images: [absolute(img)] } : {}),
            },
          },
        };
      }),
      customer_email: user?.email,
      shipping_address_collection: { allowed_countries: ["US"] },
      shipping_options: shippingOptions,
      phone_number_collection: { enabled: true },
      metadata: { orderId: order.id },
      client_reference_id: order.id,
      success_url: `${site}/checkout/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${site}/cart`,
    });
    await db.update(orders).set({ stripeSessionId: session.id }).where(eq(orders.id, order.id));
    return NextResponse.json({ url: session.url });
  } catch (err) {
    console.error("Stripe checkout error", err);
    await db.update(orders).set({ status: "CANCELLED" }).where(eq(orders.id, order.id));
    return NextResponse.json({ error: "Payment is not set up yet. Check STRIPE_SECRET_KEY." }, { status: 500 });
  }
}
