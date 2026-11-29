"use server";

import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { eq, inArray } from "drizzle-orm";
import { db } from "./db";
import { orders, products, productVariants } from "@/db/schema";
import { isAdmin } from "./session";
import { toCents } from "./money";

async function guard() {
  if (!(await isAdmin())) notFound();
}

const slugify = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

type VariantRow = { id?: string; label: string; priceCents: number; stock: number | null; image: string | null; sortOrder: number };

// Reads the "Sizes & prices" rows the form posted (variant_label_0, variant_price_0, ...),
// however many rows were rendered, and sorts out what to keep, insert and delete.
function parseVariants(form: FormData, back: string) {
  const indices = new Set<number>();
  for (const key of form.keys()) {
    const m = /^variant_label_(\d+)$/.exec(key);
    if (m) indices.add(Number(m[1]));
  }
  const rows = [...indices].sort((a, b) => a - b).map((i) => ({
    id: str(form, `variant_id_${i}`) || undefined,
    label: str(form, `variant_label_${i}`),
    price: str(form, `variant_price_${i}`),
    stock: str(form, `variant_stock_${i}`),
    image: str(form, `variant_image_${i}`),
    remove: form.get(`variant_remove_${i}`) === "on",
    sortOrder: i,
  }));

  const active: VariantRow[] = [];
  const toDelete: string[] = [];
  for (const r of rows) {
    if (r.id && r.remove) { toDelete.push(r.id); continue; }
    const blank = r.label === "" && r.price === "" && r.image === "";
    if (blank) { if (r.id) toDelete.push(r.id); continue; } // cleared an existing row = remove it; empty spare = ignore
    if (!r.label || !(Number(r.price) >= 0.5)) {
      redirect(`${back}?error=${encodeURIComponent("Each size needs a name and a price of at least $0.50.")}`);
    }
    active.push({
      id: r.id, label: r.label, priceCents: toCents(r.price), sortOrder: r.sortOrder,
      stock: r.stock === "" ? null : Math.max(0, Math.floor(Number(r.stock))),
      image: r.image || null,
    });
  }
  if (active.length === 0) redirect(`${back}?error=${encodeURIComponent("Add at least one size.")}`);
  const names = active.map((a) => a.label.toLowerCase());
  if (new Set(names).size !== names.length) {
    redirect(`${back}?error=${encodeURIComponent("Size names must be different from each other.")}`);
  }
  return { active, toDelete };
}

export async function saveProduct(form: FormData) {
  await guard();
  const id = str(form, "id");
  const name = str(form, "name");
  const categoryId = str(form, "categoryId");
  const back = id ? `/admin/products/${id}` : "/admin/products/new";
  if (!name || !categoryId) redirect(`${back}?error=${encodeURIComponent("Name and aisle are required.")}`);

  const { active, toDelete } = parseVariants(form, back);
  const cheapestCents = Math.min(...active.map((a) => a.priceCents));
  const firstLabel = active[0].label;

  const data = {
    name,
    size: firstLabel,
    description: str(form, "description"),
    priceCents: cheapestCents,
    image: str(form, "image"),
    categoryId,
    featured: form.get("featured") === "on",
    active: form.get("active") === "on",
  };

  await db.transaction(async (tx) => {
    let productId = id;
    if (id) {
      await tx.update(products).set(data).where(eq(products.id, id));
    } else {
      let slug = slugify(name) || "product";
      if (await tx.query.products.findFirst({ where: eq(products.slug, slug) })) slug = `${slug}-${Date.now().toString(36)}`;
      const [inserted] = await tx.insert(products).values({ ...data, slug }).returning();
      productId = inserted.id;
    }
    if (toDelete.length) await tx.delete(productVariants).where(inArray(productVariants.id, toDelete));
    for (const v of active) {
      if (v.id) {
        await tx.update(productVariants).set({ label: v.label, priceCents: v.priceCents, stock: v.stock, image: v.image, sortOrder: v.sortOrder })
          .where(eq(productVariants.id, v.id));
      } else {
        await tx.insert(productVariants).values({ productId: productId!, label: v.label, priceCents: v.priceCents, stock: v.stock, image: v.image, sortOrder: v.sortOrder });
      }
    }
  });

  revalidatePath("/", "layout");
  redirect("/admin?saved=1");
}

export async function setOrderStatus(form: FormData) {
  await guard();
  const id = str(form, "id");
  const status = str(form, "status");
  if (!["PAID", "SHIPPED", "CANCELLED"].includes(status)) return;
  await db.update(orders).set({ status: status as "PAID" | "SHIPPED" | "CANCELLED" }).where(eq(orders.id, id));
  revalidatePath("/admin");
}
