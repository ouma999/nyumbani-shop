import Link from "next/link";
import type { Category, Product } from "@/db/schema";
import { saveProduct } from "@/lib/admin-actions";
import { Alert } from "./Alert";

export function ProductForm({ product, categories, error }: { product?: Product; categories: Category[]; error?: string }) {
  return (
    <form action={saveProduct} className="form" style={{ maxWidth: 640 }}>
      <Alert error={error} />
      {product && <input type="hidden" name="id" value={product.id} />}
      <div className="field"><label htmlFor="name">Product name</label><input id="name" name="name" defaultValue={product?.name} required /></div>
      <div className="row">
        <div className="field"><label htmlFor="categoryId">Aisle</label>
          <select id="categoryId" name="categoryId" defaultValue={product?.categoryId} required>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        </div>
        <div className="field"><label htmlFor="size">Size</label><input id="size" name="size" placeholder="e.g. 2 kg" defaultValue={product?.size} /></div>
      </div>
      <div className="row">
        <div className="field"><label htmlFor="price">Price (USD)</label><input id="price" name="price" type="number" step="0.01" min="0.5" defaultValue={product ? (product.priceCents / 100).toFixed(2) : ""} required /></div>
        <div className="field"><label htmlFor="stock">Stock (blank = don&apos;t track)</label><input id="stock" name="stock" type="number" min="0" defaultValue={product?.stock ?? ""} /></div>
      </div>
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
