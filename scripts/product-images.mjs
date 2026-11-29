import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import pg from "pg";
try { process.loadEnvFile(".env"); } catch {}
const DIR = "public/images/products";
fs.mkdirSync(DIR, { recursive: true });
const slugify = (s) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
function kind(file) {
  const b = Buffer.alloc(12); const fd = fs.openSync(file, "r"); fs.readSync(fd, b, 0, 12, 0); fs.closeSync(fd);
  if (b[0] === 0xff && b[1] === 0xd8) return "jpg";
  if (b.toString("hex", 0, 4) === "89504e47") return "png";
  if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") return "webp";
  if (b.toString("ascii", 4, 8) === "ftyp") return "heic";
  return null;
}

// A plain "slug.jpg" sets the product's main photo. A "slug--option.jpg" sets
// one option's photo; for a style × size product (e.g. Akala) the part after
// "--" is just the style ("akala-tire-sandals--beaded.jpg"), which covers
// every size under that style.
const productPhotos = new Map();
const optionPhotos = new Map(); // "productSlug--optionSlug" -> url

for (const name of fs.readdirSync(DIR)) {
  const full = path.join(DIR, name);
  if (name.startsWith(".") || !fs.statSync(full).isFile()) continue;
  const k = kind(full);
  if (!k) { console.log(`SKIP ${name}: not a picture`); continue; }
  const stem = name.replace(/\.(jpe?g|png|webp|heic|heif)$/i, "");
  const sepIdx = stem.indexOf("--");
  const productPart = sepIdx < 0 ? stem : stem.slice(0, sepIdx);
  const optionPart = sepIdx < 0 ? null : stem.slice(sepIdx + 2);
  const productSlug = slugify(productPart);
  const optionSlug = optionPart !== null ? slugify(optionPart) : null;
  const ext = k === "heic" ? "jpg" : k;
  const normalizedStem = optionSlug !== null ? `${productSlug}--${optionSlug}` : productSlug;
  const target = path.join(DIR, `${normalizedStem}.${ext}`);
  if (k === "heic") {
    try { execFileSync("sips", ["-s", "format", "jpeg", full, "--out", target], { stdio: "ignore" }); fs.rmSync(full); }
    catch { console.log(`SKIP ${name}: open it in Preview and export as JPEG`); continue; }
  } else if (full !== target) fs.renameSync(full, target);
  const url = "/images/products/" + path.basename(target);
  if (optionSlug !== null) optionPhotos.set(`${productSlug}--${optionSlug}`, url);
  else productPhotos.set(productSlug, url);
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
try { await client.connect(); } catch { console.log("Couldn't reach the database. Is `npm run dev` running in the other terminal?"); process.exit(1); }

const { rows: products } = await client.query(
  `select p.id, p.slug, p.name, p.image, c.name as aisle from products p join categories c on c.id = p.category_id order by c.sort_order, p.name`,
);
const { rows: variants } = await client.query(
  `select id, product_id, label, image, sort_order from product_variants where active = true order by product_id, sort_order, price_cents`,
);
const variantsByProduct = new Map();
for (const v of variants) {
  const list = variantsByProduct.get(v.product_id);
  if (list) list.push(v); else variantsByProduct.set(v.product_id, [v]);
}

// Same "Style · Size" detection the product page uses (src/lib/variant.ts).
function splitLabel(label) {
  const parts = label.split(" · ");
  if (parts.length !== 2) return null;
  const a = parts[0].trim(), b = parts[1].trim();
  return a && b ? [a, b] : null;
}
function stylesOf(vs) {
  const parts = vs.map((v) => splitLabel(v.label));
  if (parts.some((p) => !p)) return null;
  const styles = [];
  for (const p of parts) if (!styles.includes(p[0])) styles.push(p[0]);
  const sizes = new Set(parts.map((p) => p[1]));
  if (styles.length < 2 || sizes.size < 2 || styles.length >= vs.length || sizes.size >= vs.length) return null;
  return styles;
}

let updatedMain = 0, haveMain = 0, updatedOptions = 0;
const missingOptionPhotos = [];

for (const p of products) {
  const photo = productPhotos.get(p.slug) ?? productPhotos.get(slugify(p.name));
  if (photo) {
    haveMain++;
    if (p.image !== photo) { await client.query("update products set image = $1 where id = $2", [photo, p.id]); updatedMain++; }
  }

  const vs = variantsByProduct.get(p.id) ?? [];
  if (vs.length < 2) continue; // a single option doesn't need its own photo beyond the main one

  const styles = stylesOf(vs);
  const missingLabels = [];

  if (styles) {
    for (const style of styles) {
      const key = `${p.slug}--${slugify(style)}`;
      const optionPhoto = optionPhotos.get(key);
      const members = vs.filter((v) => splitLabel(v.label)?.[0] === style);
      if (optionPhoto) {
        for (const v of members) {
          if (v.image !== optionPhoto) { await client.query("update product_variants set image = $1 where id = $2", [optionPhoto, v.id]); updatedOptions++; }
        }
      } else if (members.some((v) => !v.image)) {
        missingLabels.push(`${key}.jpg   (${style})`);
      }
    }
  } else {
    for (const v of vs) {
      const key = `${p.slug}--${slugify(v.label)}`;
      const optionPhoto = optionPhotos.get(key);
      if (optionPhoto) {
        if (v.image !== optionPhoto) { await client.query("update product_variants set image = $1 where id = $2", [optionPhoto, v.id]); updatedOptions++; }
      } else if (!v.image) {
        missingLabels.push(`${key}.jpg   (${v.label})`);
      }
    }
  }
  if (missingLabels.length) missingOptionPhotos.push({ name: p.name, labels: missingLabels });
}

const missingMain = products.filter((p) => !productPhotos.has(p.slug) && !productPhotos.has(slugify(p.name)));
const unused = [...productPhotos.keys()].filter((s) => !products.some((p) => p.slug === s || slugify(p.name) === s));

await client.end();
console.log(`\n${haveMain} of ${products.length} products have their own main photo (${updatedMain} just updated).`);
if (updatedOptions) console.log(`${updatedOptions} option photos updated.`);
if (unused.length) console.log(`\nThese photos didn't match any product name: ${unused.join(", ")}`);
if (missingMain.length) {
  console.log(`\nStill using the shared picture. Name a photo like this to give it its own:`);
  let aisle = "";
  for (const p of missingMain) { if (p.aisle !== aisle) { aisle = p.aisle; console.log(`\n  ${aisle}`); } console.log(`    ${p.slug}.jpg   (${p.name})`); }
}
if (missingOptionPhotos.length) {
  console.log(`\nThese options don't have their own photo yet. Name a photo like this to give them one:`);
  for (const { name, labels } of missingOptionPhotos) {
    console.log(`\n  ${name}`);
    for (const l of labels) console.log(`    ${l}`);
  }
}
console.log("\nRefresh the browser with Cmd + Shift + R.");
