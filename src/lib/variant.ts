import type { Variant } from "@/db/schema";

// No server/db imports here on purpose — this needs to be safe to import
// from client components (e.g. ProductView) without pulling in the pg driver.
export const isOutOfStock = (v: Variant) => v.stock !== null && v.stock <= 0;

// A label in the form "Style · Size" splits into exactly those two parts.
export function splitLabel(label: string): [string, string] | null {
  const parts = label.split(" · ");
  if (parts.length !== 2) return null;
  const a = parts[0].trim();
  const b = parts[1].trim();
  return a && b ? [a, b] : null;
}

export type StyleGroup<T extends Variant = Variant> = { style: string; options: T[] };

// Detects a true style × size grid (every label is "Style · Size", with both
// sides repeating across multiple variants) and groups by style, in the order
// styles first appear. Returns null for simple one-off labels like "500 g" or
// "Natural sisal · medium" where the "style" half never repeats.
export function groupByStyle<T extends Variant>(variants: T[]): StyleGroup<T>[] | null {
  const parts = variants.map((v) => splitLabel(v.label));
  if (parts.some((p) => !p)) return null;
  const styleOrder: string[] = [];
  const byStyle = new Map<string, T[]>();
  variants.forEach((v, i) => {
    const style = parts[i]![0];
    const list = byStyle.get(style);
    if (list) list.push(v);
    else { byStyle.set(style, [v]); styleOrder.push(style); }
  });
  const sizes = new Set(parts.map((p) => p![1]));
  if (styleOrder.length < 2 || sizes.size < 2 || styleOrder.length >= variants.length || sizes.size >= variants.length) {
    return null;
  }
  return styleOrder.map((style) => ({ style, options: byStyle.get(style)! }));
}
