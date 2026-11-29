import type { Variant } from "@/db/schema";

// No server/db imports here on purpose — this needs to be safe to import
// from client components (e.g. SizePicker) without pulling in the pg driver.
export const isOutOfStock = (v: Variant) => v.stock !== null && v.stock <= 0;
