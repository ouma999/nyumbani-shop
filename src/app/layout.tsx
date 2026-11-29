import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";
import { Header } from "@/components/Header";
import { CartProvider } from "@/components/CartProvider";
import { formatUSD } from "@/lib/money";
import { shippingConfig } from "@/lib/site";

export const metadata: Metadata = {
  title: { default: "Nyumbani — Kenyan groceries online", template: "%s · Nyumbani" },
  description: "Kenyan tea, spices, flour, snacks and crafts, shipped across the US from Dallas, Texas.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  const { freeOver } = shippingConfig();
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body>
        <CartProvider>
          <Header />
          <div className="notice">Free shipping on orders over {formatUSD(freeOver)} · Ships from Dallas, TX to all 50 states</div>
          {children}
          <footer className="footer">
            <div className="wrap">
              <Link href="/help/shipping">Shipping &amp; delivery</Link>
              <Link href="/help/returns">Returns</Link>
              <Link href="/signup">Create account</Link>
              <Link href="/account">Your orders</Link>
              <span className="muted" style={{ flexBasis: "100%" }}>© {new Date().getFullYear()} Nyumbani · Dallas, Texas</span>
            </div>
          </footer>
        </CartProvider>
      </body>
    </html>
  );
}
