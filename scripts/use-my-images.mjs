import fs from "node:fs";
import path from "node:path";
import pg from "pg";
try { process.loadEnvFile(".env"); } catch {}
const IMAGES = "public/images";
const PREFER = [".jpg", ".jpeg", ".png", ".webp", ".svg"];
const EXT = "(svg|png|jpe?g|webp)";
const byName = new Map();
for (const file of fs.readdirSync(IMAGES)) {
  const ext = path.extname(file).toLowerCase();
  if (!PREFER.includes(ext)) continue;
  const name = path.basename(file, path.extname(file));
  const cur = byName.get(name);
  if (!cur || PREFER.indexOf(ext) < PREFER.indexOf(path.extname(cur).toLowerCase())) byName.set(name, file);
}
const chosen = [...byName].filter(([, f]) => !f.toLowerCase().endsWith(".svg"));
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(d, e.name);
  return e.isDirectory() ? walk(p) : /\.(tsx?|mjs|css)$/.test(e.name) ? [p] : [];
});
let files = 0;
for (const file of [...walk("src"), ...walk("scripts")]) {
  if (file.endsWith("use-my-images.mjs")) continue;
  const before = fs.readFileSync(file, "utf8"); let after = before;
  for (const [name, pick] of chosen) after = after.replace(new RegExp(`/images/${name}\\.${EXT}(?=["'\`\\s)])`, "g"), `/images/${pick}`);
  if (after !== before) { fs.writeFileSync(file, after); files++; console.log("updated", file); }
}
let rows = 0;
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
try {
  await client.connect();
  for (const [name, pick] of chosen) for (const t of ["products", "categories"]) {
    const r = await client.query(`update ${t} set image = $1 where image ~ $2 and image <> $1`, [`/images/${pick}`, `^/images/${name}\\.${EXT}$`]);
    rows += r.rowCount ?? 0;
  }
} catch (e) { console.log("Couldn't reach the database. Is `npm run dev` running in the other terminal?"); process.exit(1); }
finally { await client.end().catch(() => {}); }
console.log(`\nUsing your pictures: ${chosen.map(([, f]) => f).join(", ")}`);
console.log(`${files} code file(s) and ${rows} database row(s) updated.`);
