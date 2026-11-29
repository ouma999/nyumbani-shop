// Gives Akala Tire Sandals every Style × Size combination, labelled
// "<Style> · US <n>" so the product page shows a style row then a size row.
// PRICES ARE SAMPLES. Change them in /admin to your real prices.
// Keeps the product's name, description and main photo untouched.
//
// Run with `npm run dev` running in another terminal:
//   node scripts/akala-styles.mjs
// Safe to run again: it replaces this product's options only.
import pg from "pg";
try { process.loadEnvFile(".env"); } catch {}

const SLUG = "akala-tire-sandals";
const STYLES = ["Classic", "Beaded", "Leather strap", "Maasai red"];
const SIZES = ["US 6", "US 7", "US 8", "US 9", "US 10", "US 11", "US 12"];
const PRICE = 29.99;

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
try { await client.connect(); }
catch { console.log("Couldn't reach the database. Is `npm run dev` running in the other terminal?"); process.exit(1); }

const { rows } = await client.query("select id, name from products where slug = $1", [SLUG]);
if (!rows.length) { console.log(`SKIP ${SLUG}: product not found`); await client.end(); process.exit(1); }
const id = rows[0].id;

const options = STYLES.flatMap((style) => SIZES.map((size) => [`${style} · ${size}`, PRICE]));

await client.query("begin");
await client.query("delete from product_variants where product_id = $1", [id]);
for (const [i, [label, price]] of options.entries()) {
  await client.query(
    "insert into product_variants (id, product_id, label, price_cents, sort_order) values (gen_random_uuid()::text, $1, $2, $3, $4)",
    [id, label, Math.round(price * 100), i],
  );
}
await client.query(
  "update products set price_cents = $2, size = $3 where id = $1",
  [id, Math.round(PRICE * 100), options[0][0]],
);
await client.query("commit");
await client.end();

console.log(`OK ${rows[0].name}: ${options.length} options (${STYLES.length} styles × ${SIZES.length} sizes)`);
console.log(`\nOpen http://localhost:3000/p/${SLUG} and refresh (Cmd + Shift + R).`);
