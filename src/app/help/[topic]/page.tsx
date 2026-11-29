import { notFound } from "next/navigation";

// Starter wording — edit these to match your real shipping and returns policy.
const PAGES: Record<string, { title: string; body: string[] }> = {
  shipping: {
    title: "Shipping & delivery",
    body: [
      "We ship from Dallas, Texas to all 50 states.",
      "Standard and express options and their prices are shown at checkout. Orders over the free-shipping amount ship free by standard delivery.",
      "You'll get an email with tracking once your order ships.",
    ],
  },
  returns: {
    title: "Returns",
    body: [
      "Food items can't be returned once opened. If something arrives damaged or wrong, contact us within 7 days with a photo and we'll replace or refund it.",
      "Unused crafts can be returned within 30 days.",
    ],
  },
};

export default async function Help({ params }: { params: Promise<{ topic: string }> }) {
  const { topic } = await params;
  const page = PAGES[topic];
  if (!page) notFound();
  return (
    <main className="wrap" style={{ maxWidth: 760 }}>
      <h1 style={{ fontSize: 32, fontWeight: 800, marginBottom: 16 }}>{page.title}</h1>
      {page.body.map((p, i) => <p key={i} style={{ lineHeight: 1.7 }}>{p}</p>)}
    </main>
  );
}
