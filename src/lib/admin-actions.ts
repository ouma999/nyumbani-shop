"use server";

import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "./db";
import { orders, products } from "@/db/schema";
import { isAdmin } from "./session";
import { toCents } from "./money";

async function guard() {
  if (!(await isAdmin())) notFound();
}

const slugify = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

export async function saveProduct(form: FormData) {
  await guard();
  const id = str(form, "id");
  const name = str(form, "name");
  const price = str(form, "price");
  const categoryId = str(form, "categoryId");
  const stockRaw = str(form, "stock");
  const back = id ? `/admin/products/${id}` : "/admin/products/new";
  if (!name || !categoryId || !(Number(price) > 0)) redirect(`${back}?error=${encodeURIComponent("Name, aisle and a price above 0 are required.")}`);

  const data = {
    name,
    size: str(form, "size"),
    description: str(form, "description"),
    priceCents: toCents(price),
    image: str(form, "image"),
    categoryId,
    featured: form.get("featured") === "on",
    active: form.get("active") === "on",
    stock: stockRaw === "" ? null : Math.max(0, Math.floor(Number(stockRaw))),
  };

  if (id) {
    await db.update(products).set(data).where(eq(products.id, id));
  } else {
    let slug = slugify(name) || "product";
    if (await db.query.products.findFirst({ where: eq(products.slug, slug) })) slug = `${slug}-${Date.now().toString(36)}`;
    await db.insert(products).values({ ...data, slug });
  }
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
