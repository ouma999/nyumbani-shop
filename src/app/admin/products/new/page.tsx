import { notFound } from "next/navigation";
import { asc } from "drizzle-orm";
import { db } from "@/lib/db";
import { categories as C } from "@/db/schema";
import { isAdmin } from "@/lib/session";
import { ProductForm } from "@/components/ProductForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Add product" };

export default async function NewProduct({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (!(await isAdmin())) notFound();
  const { error } = await searchParams;
  const categories = await db.select().from(C).orderBy(asc(C.sortOrder));
  return (
    <main className="wrap">
      <h1 style={{ fontSize: 28, fontWeight: 800, marginBottom: 20 }}>Add product</h1>
      <ProductForm categories={categories} error={error} />
    </main>
  );
}
