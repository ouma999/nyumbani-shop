import Link from "next/link";
import type { Category, Product, Variant } from "@/db/schema";
import { saveProduct } from "@/lib/admin-actions";
import { Alert } from "./Alert";

const SPARE_ROWS = 3;

function SizeRow({ index, variant }: { index: number; variant?: Variant }) {
  return (
    <div className="row" style={{ alignItems: "flex-end" }}>
      {variant && <input type="hidden" name={`variant_id_${index}`} value={variant.id} />}
      <div className="field">
        <label htmlFor={`variant_label_${index}`}>Size</label>
        <input id={`variant_label_${index}`} name={`variant_label_${index}`} placeholder="e.g. 500 g" defaultValue={variant?.label} />
      </div>
      <div className="field">
        <label htmlFor={`variant_price_${index}`}>Price (USD)</label>
        <input id={`variant_price_${index}`} name={`variant_price_${index}`} type="number" step="0.01" min="0.5"
          defaultValue={variant ? (variant.priceCents / 100).toFixed(2) : ""} />
      </div>
      <div className="field">
        <label htmlFor={`variant_stock_${index}`}>Stock (blank = don&apos;t track)</label>
        <input id={`variant_stock_${index}`} name={`variant_stock_${index}`} type="number" min="0" defaultValue={variant?.stock ?? ""} />
      </div>
      <div className="field">
        <label htmlFor={`variant_image_${index}`}>Image (optional)</label>
        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input id={`variant_image_${index}`} name={`variant_image_${index}`} placeholder="/images/your-photo.jpg" defaultValue={variant?.image ?? ""} style={{ flex: 1 }} />
          {variant?.image && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={variant.image} alt="" width={40} height={40} style={{ borderRadius: 6, objectFit: "contain", background: "var(--soft)", flexShrink: 0 }} />
          )}
        </div>
      </div>
      {variant && (
        <label className="check" style={{ height: 44, display: "flex", alignItems: "center" }}>
          <input type="checkbox" name={`variant_remove_${index}`} /> Remove
        </label>
      )}
    </div>
  );
}

export function ProductForm({ product, variants = [], categories, error }: {
  product?: Product; variants?: Variant[]; categories: Category[]; error?: string;
}) {
  const sorted = [...variants].sort((a, b) => a.sortOrder - b.sortOrder || a.priceCents - b.priceCents);
  const rows = sorted.length ? sorted : [];
  return (
    <form action={saveProduct} className="form" style={{ maxWidth: 640 }}>
      <Alert error={error} />
      {product && <input type="hidden" name="id" value={product.id} />}
      <div className="field"><label htmlFor="name">Product name</label><input id="name" name="name" defaultValue={product?.name} required /></div>
      <div className="field"><label htmlFor="categoryId">Aisle</label>
        <select id="categoryId" name="categoryId" defaultValue={product?.categoryId} required>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
      </div>

      <fieldset style={{ border: "1px solid var(--line)", borderRadius: 8, padding: 16, display: "flex", flexDirection: "column", gap: 12 }}>
        <legend style={{ fontWeight: 700 }}>Sizes &amp; prices</legend>
        <p className="muted" style={{ margin: 0, fontSize: 13 }}>
          Add one row per size this product comes in (e.g. 500 g, 1 kg). Each needs a name and a price of at least $0.50.
        </p>
        {rows.map((v, i) => <SizeRow key={v.id} index={i} variant={v} />)}
        {Array.from({ length: SPARE_ROWS }).map((_, i) => <SizeRow key={`spare-${i}`} index={rows.length + i} />)}
      </fieldset>

      <div className="field">
        <label htmlFor="image">Image</label>
        <input id="image" name="image" placeholder="/images/your-photo.jpg or https://…" defaultValue={product?.image} />
        <span className="muted" style={{ fontSize: 13 }}>Put photos in the repo&apos;s public/images folder and enter /images/filename.jpg, or paste a full image link.</span>
      </div>
      <div className="field"><label htmlFor="description">Description</label><textarea id="description" name="description" defaultValue={product?.description} /></div>
      <label className="check"><input type="checkbox" name="active" defaultChecked={product ? product.active : true} /> Show in the shop</label>
      <label className="check"><input type="checkbox" name="featured" defaultChecked={product?.featured} /> Feature in “Popular right now”</label>
      <div style={{ display: "flex", gap: 12 }}>
        <button className="btn">Save product</button>
        <Link href="/admin" className="btn btn-outline">Cancel</Link>
      </div>
    </form>
  );
}
