import Link from "next/link";

export default function NotFound() {
  return (
    <main className="wrap" style={{ textAlign: "center", paddingTop: 64 }}>
      <h1 style={{ fontSize: 28, fontWeight: 800 }}>We couldn&apos;t find that page</h1>
      <p className="muted">It may have moved, or the product is no longer stocked.</p>
      <Link href="/" className="btn">Back to the shop</Link>
    </main>
  );
}
