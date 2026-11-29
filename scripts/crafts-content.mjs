// Fills in the Crafts department: a full description for each craft and its
// options (types, cloth lengths, Akala shoe sizes).
// PRICES ARE SAMPLES. Change them in /admin to your real prices.
//
// Run with `npm run dev` running in another terminal:
//   node scripts/crafts-content.mjs
// Safe to run again: it replaces the options of these 10 products only.
import pg from "pg";
try { process.loadEnvFile(".env"); } catch {}

const crafts = [
  {
    slug: "kiondo-basket",
    description:
      "Every kiondo begins as a sisal leaf. The fibre is stripped by hand, dried in the sun, rolled into twine against the thigh and dyed, then woven in tight rows by women weavers in Kenya — one basket can take several days. The result is a sturdy, slightly flexible bag that softens with use and carries anything from market shopping to a laptop.",
    options: [
      ["Natural sisal · medium", 34.99],
      ["Two-tone with leather straps · medium", 44.99],
      ["Bright multicolour · large", 49.99],
    ],
  },
  {
    slug: "maasai-beaded-bracelet",
    description:
      "Beadwork is one of the best-known Maasai art forms. Each bracelet is built bead by bead — tiny glass seed beads threaded and stitched by hand into bold blocks of red, blue, white, green and orange, with patterns that differ from maker to maker. No two are exactly alike.",
    options: [
      ["Single strand", 9.99],
      ["Wide cuff", 14.99],
      ["Stack of 3", 24.99],
    ],
  },
  {
    slug: "kikoi-wrap",
    description:
      "A kikoi is a woven cotton cloth from Kenya's Swahili coast, made on looms in bright stripes and finished with knotted fringes at each end. Worn as a wrap, used as a beach towel, a scarf or a throw, it is light, quick to dry and gets softer every wash.",
    options: [
      ["100 × 160 cm", 24.99],
      ["115 × 175 cm", 29.99],
      ["140 × 190 cm (beach size)", 34.99],
    ],
  },
  {
    slug: "kanga-cloth",
    description:
      "The kanga is a printed cotton cloth with a bold border, a central design and a Swahili saying — the jina — printed along one edge, so every kanga carries a message. Traditionally sold as a matching pair (a doti), it is worn as a wrap, headscarf or baby carrier, or hung as a wall piece.",
    options: [
      ["Single · 110 × 160 cm", 12.99],
      ["Pair (doti) · 2 × 110 × 160 cm", 19.99],
      ["Set of 3 · 110 × 160 cm each", 27.99],
    ],
  },
  {
    slug: "maasai-shuka-blanket",
    description:
      "The shuka is the checked cloth worn wrapped around the shoulders across Maasai land, and now loved everywhere as a blanket and throw. Thick woven cotton in strong reds and blues keeps you warm on cool evenings and looks striking on a sofa or bed.",
    options: [
      ["Red check · 150 × 200 cm", 34.99],
      ["Blue check · 150 × 200 cm", 34.99],
      ["Red check, large · 180 × 220 cm", 44.99],
    ],
  },
  {
    slug: "kisii-soapstone-bowl",
    description:
      "Kisii soapstone comes from the hills of Tabaka in western Kenya. Carvers shape each piece from a single block with hand tools, sand it smooth with water, then polish it with wax until the stone glows. Some bowls are dyed and etched with patterns that show the pale stone underneath. Decorative — not for food or the dishwasher.",
    options: [
      ["Small · 10 cm", 14.99],
      ["Medium · 15 cm", 22.99],
      ["Large, etched · 20 cm", 34.99],
    ],
  },
  {
    slug: "akala-tire-sandals",
    description:
      "Akala are the hard-wearing sandals cut from recycled car tyres, long worn by Maasai herders walking across rough ground. The sole is shaped from tread rubber and fitted with sturdy straps, many finished with hand-stitched beadwork. Built to last for years. Unisex US sizes — if you are between sizes, choose the larger.",
    options: ["US 6", "US 7", "US 8", "US 9", "US 10", "US 11", "US 12"].map((s) => [s, 29.99]),
  },
  {
    slug: "olive-wood-salad-servers",
    description:
      "Carved by hand from dense, richly grained olive wood, then sanded smooth and finished with oil. Every set shows its own swirl of grain. Wash by hand and rub with a little cooking oil now and then to keep the wood glowing.",
    options: [
      ["Plain servers · 30 cm", 24.99],
      ["Carved animal handles · 30 cm", 29.99],
      ["Bowl and servers set", 49.99],
    ],
  },
  {
    slug: "beaded-key-holder",
    description:
      "A small piece of Kenyan beadwork you'll use every day. Glass seed beads are stitched by hand over a firm core into colourful shapes and finished with a strong metal ring. Makes an easy gift.",
    options: [
      ["Maasai shield", 9.99],
      ["Kenyan flag colours", 9.99],
      ["Giraffe", 11.99],
    ],
  },
  {
    slug: "banana-fibre-coasters",
    description:
      "Made from the dried fibre of banana plants — a farm by-product that would otherwise be thrown away. The fibre is twisted into cord and coiled by hand into flat, sturdy coasters with a warm natural colour. Wipe clean with a damp cloth.",
    options: [
      ["Set of 4", 11.99],
      ["Set of 6", 14.99],
      ["Set of 6 with holder", 19.99],
    ],
  },
];

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
try { await client.connect(); }
catch { console.log("Couldn't reach the database. Is `npm run dev` running in the other terminal?"); process.exit(1); }

let done = 0;
for (const c of crafts) {
  const { rows } = await client.query("select id, name from products where slug = $1", [c.slug]);
  if (!rows.length) { console.log(`SKIP ${c.slug}: product not found`); continue; }
  const id = rows[0].id;
  const prices = c.options.map(([, p]) => Math.round(p * 100));
  await client.query("begin");
  await client.query("delete from product_variants where product_id = $1", [id]);
  for (const [i, [label, price]] of c.options.entries()) {
    await client.query(
      "insert into product_variants (id, product_id, label, price_cents, sort_order) values (gen_random_uuid()::text, $1, $2, $3, $4)",
      [id, label, Math.round(price * 100), i],
    );
  }
  await client.query(
    "update products set description = $2, price_cents = $3, size = $4 where id = $1",
    [id, c.description, Math.min(...prices), c.options[0][0]],
  );
  await client.query("commit");
  console.log(`OK ${rows[0].name}: ${c.options.map(([l]) => l).join(" | ")}`);
  done++;
}
await client.end();
console.log(`\n${done} crafts updated. Open http://localhost:3000/c/crafts and refresh (Cmd + Shift + R).`);
