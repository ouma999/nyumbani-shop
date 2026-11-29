import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { categories as C, products as P } from "@/db/schema";
import { isAdmin } from "@/lib/session";
import { ProductForm } from "@/components/ProductForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Edit product" };

export default async function EditProduct({ params, searchParams }: {
  params: Promise<{ id: string }>; searchParams: Promise<{ error?: string }>;
}) {
  if (!(await isAdmin())) notFound();
  const { id } = await params;
  const { error } = await searchParams;
  const [product, categories] = await Promise.all([
    db.query.products.findFirst({ where: eq(P.id, id), with: { variants: true } }),
    db.select().from(C).orderBy(asc(C.sortOrder)),
  ]);
  if (!product) notFound();
  return (
    <main className="wrap">
      <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 20 }}>Edit {product.name}</h1>
      <ProductForm product={product} variants={product.variants} categories={categories} error={error} />
    </main>
  );
}
