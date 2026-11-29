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
const photos = new Map();
for (const name of fs.readdirSync(DIR)) {
  const full = path.join(DIR, name);
  if (name.startsWith(".") || !fs.statSync(full).isFile()) continue;
  const k = kind(full);
  if (!k) { console.log(`SKIP ${name}: not a picture`); continue; }
  const slug = slugify(name.replace(/\.(jpe?g|png|webp|heic|heif)$/i, ""));
  const target = path.join(DIR, `${slug}.${k === "heic" ? "jpg" : k}`);
  if (k === "heic") {
    try { execFileSync("sips", ["-s", "format", "jpeg", full, "--out", target], { stdio: "ignore" }); fs.rmSync(full); }
    catch { console.log(`SKIP ${name}: open it in Preview and export as JPEG`); continue; }
  } else if (full !== target) fs.renameSync(full, target);
  photos.set(slug, "/images/products/" + path.basename(target));
}
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
try { await client.connect(); } catch { console.log("Couldn't reach the database. Is `npm run dev` running in the other terminal?"); process.exit(1); }
const { rows } = await client.query(`select p.id, p.slug, p.name, p.image, c.name as aisle from products p join categories c on c.id = p.category_id order by c.sort_order, p.name`);
let updated = 0, have = 0; const missing = [];
for (const p of rows) {
  const photo = photos.get(p.slug) ?? photos.get(slugify(p.name));
  if (!photo) { missing.push(p); continue; }
  have++;
  if (p.image !== photo) { await client.query("update products set image = $1 where id = $2", [photo, p.id]); updated++; }
}
const unused = [...photos.keys()].filter((s) => !rows.some((p) => p.slug === s || slugify(p.name) === s));
await client.end();
console.log(`\n${have} of ${rows.length} products have their own photo (${updated} just updated).`);
if (unused.length) console.log(`\nThese photos didn't match any product name: ${unused.join(", ")}`);
if (missing.length) {
  console.log(`\nStill using the shared picture. Name a photo like this to give it its own:`);
  let aisle = "";
  for (const p of missing) { if (p.aisle !== aisle) { aisle = p.aisle; console.log(`\n  ${aisle}`); } console.log(`    ${p.slug}.jpg   (${p.name})`); }
}
console.log("\nRefresh the browser with Cmd + Shift + R.");
