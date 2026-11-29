// Self-contained check of the Stripe webhook: runs against a throwaway in-memory
// database, sends a correctly signed "checkout.session.completed" event and
// confirms the order is marked paid exactly once and stock goes down.
// Run with: npm run test:webhook
process.env.DATABASE_URL = "pglite:";
process.env.STRIPE_SECRET_KEY ||= "sk_test_dummy";
process.env.STRIPE_WEBHOOK_SECRET = "whsec_test_local";

async function main() {
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const { eq } = await import("drizzle-orm");
  const { db } = await import("../src/lib/db");
  const S = await import("../src/db/schema");
  const { stripe } = await import("../src/lib/stripe");
  const { POST } = await import("../src/app/api/stripe/webhook/route");

  await migrate(db as never, { migrationsFolder: "./drizzle" });
  const [cat] = await db.insert(S.categories).values({ slug: "t", name: "T" }).returning();
  const [prod] = await db.insert(S.products).values({ slug: "p", name: "Jogoo", priceCents: 699, categoryId: cat.id }).returning();
  const [variant] = await db.insert(S.productVariants).values({ productId: prod.id, label: "2 kg", priceCents: 699, stock: 5 }).returning();
  const [order] = await db.insert(S.orders).values({ subtotalCents: 1398, totalCents: 1398, stripeSessionId: "cs_test_1" }).returning();
  await db.insert(S.orderItems).values({ orderId: order.id, productId: prod.id, variantId: variant.id, name: "Jogoo", size: variant.label, unitPriceCents: 699, quantity: 2 });

  const payload = JSON.stringify({
    id: "evt_1", object: "event", type: "checkout.session.completed",
    data: { object: {
      id: "cs_test_1", object: "checkout.session", payment_status: "paid", metadata: { orderId: order.id },
      amount_total: 2297, total_details: { amount_shipping: 899, amount_tax: 0 },
      customer_details: { email: "guest@example.com", name: "Guest Buyer", phone: "+12145550000",
        address: { line1: "1 Main St", line2: null, city: "Dallas", state: "TX", postal_code: "75238", country: "US" } },
      collected_information: null,
    } },
  });
  const header = stripe().webhooks.generateTestHeaderString({ payload, secret: process.env.STRIPE_WEBHOOK_SECRET! });
  const send = (sig: string) => POST(new Request("http://x/api/stripe/webhook", { method: "POST", body: payload, headers: { "stripe-signature": sig } }));

  const bad = await send("t=1,v1=bad");
  const r1 = await send(header);
  const r2 = await send(header); // Stripe may deliver the same event twice
  const o = await db.query.orders.findFirst({ where: eq(S.orders.id, order.id) });
  const v = await db.query.productVariants.findFirst({ where: eq(S.productVariants.id, variant.id) });

  const checks: [string, boolean][] = [
    ["bad signature rejected", bad.status === 400],
    ["valid event accepted", r1.status === 200 && r2.status === 200],
    ["order marked PAID", o?.status === "PAID"],
    ["email + address saved", o?.email === "guest@example.com" && o?.shipCity === "Dallas" && o?.shipPostal === "75238"],
    ["total includes shipping", o?.totalCents === 2297 && o?.shippingCents === 899],
    ["variant stock reduced once (5 -> 3)", v?.stock === 3],
  ];
  for (const [name, ok] of checks) console.log(ok ? "PASS" : "FAIL", name);
  process.exit(checks.every(([, ok]) => ok) ? 0 : 1);
}

main().catch((e) => { console.error(e); process.exit(1); });
