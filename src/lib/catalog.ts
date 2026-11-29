import { and, asc, eq, inArray } from "drizzle-orm";
import { db } from "./db";
import { productVariants as V } from "@/db/schema";
import type { Product, Variant } from "@/db/schema";

export { isOutOfStock } from "./variant";

export type WithSizes<T extends Product = Product> = T & { sizes: Variant[] };

// Attaches each product's active size options (ordered by sort_order, then price)
// so pages can render "From $x" / size pickers without a separate round trip per product.
export async function withSizes<T extends Product>(products: T[]): Promise<WithSizes<T>[]> {
  if (products.length === 0) return [];
  const ids = products.map((p) => p.id);
  const variants = await db.select().from(V)
    .where(and(inArray(V.productId, ids), eq(V.active, true)))
    .orderBy(asc(V.sortOrder), asc(V.priceCents));
  const byProduct = new Map<string, Variant[]>();
  for (const v of variants) {
    const list = byProduct.get(v.productId);
    if (list) list.push(v);
    else byProduct.set(v.productId, [v]);
  }
  return products.map((p) => ({ ...p, sizes: byProduct.get(p.id) ?? [] }));
}

export async function withSizesOne<T extends Product>(product: T): Promise<WithSizes<T>> {
  const [withIt] = await withSizes([product]);
  return withIt;
}
