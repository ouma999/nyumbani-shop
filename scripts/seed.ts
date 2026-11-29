// Seeds the 7 aisles and 10 starter products in each.
// PRICES ARE SAMPLES ONLY. Change them in /admin before you go live.
// Safe to re-run: existing categories are updated, existing products are left alone.
import "./env";
import { eq } from "drizzle-orm";
import { db } from "../src/lib/db";
import { categories, products, productVariants } from "../src/db/schema";

const slugify = (s: string) =>
  s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

type Seed = { name: string; size: string; price: number; image?: string; featured?: boolean };
type Aisle = { name: string; blurb: string; image: string; color: string; defaultImage: string; items: Seed[] };

const aisles: Aisle[] = [
  {
    name: "Tea & Coffee", blurb: "Highland tea and coffee from Kericho, Nyeri and Kiambu.",
    image: "/images/tea.png", color: "#1F5A3A", defaultImage: "/images/pack-tea.png",
    items: [
      { name: "Ketepa Pride Tea Bags", size: "100 bags", price: 7.99, featured: true },
      { name: "Kericho Gold Tea", size: "100 bags", price: 8.49 },
      { name: "Fahari ya Kenya Loose Tea", size: "500 g", price: 9.99 },
      { name: "Ketepa Masala Chai", size: "50 bags", price: 6.99 },
      { name: "Kericho Gold Ginger Tea", size: "25 bags", price: 5.49 },
      { name: "Kenya AA Coffee Beans", size: "340 g", price: 16.99, image: "/images/pack-coffee.png" },
      { name: "Dormans Ground Coffee", size: "250 g", price: 12.99, image: "/images/pack-coffee.png" },
      { name: "Kenya Peaberry Coffee", size: "340 g", price: 18.99, image: "/images/pack-coffee.png" },
      { name: "Ketepa Green Tea", size: "25 bags", price: 5.49 },
      { name: "Kericho Gold Lemon Tea", size: "25 bags", price: 5.49 },
    ],
  },
  {
    name: "Spices", blurb: "Masalas and mixes for pilau, stews and chai.",
    image: "/images/pack-spice.png", color: "#C8381F", defaultImage: "/images/pack-spice.png",
    items: [
      { name: "Royco Mchuzi Mix, Beef", size: "200 g", price: 4.99, image: "/images/pack-mchuzi.png", featured: true },
      { name: "Royco Mchuzi Mix, Chicken", size: "200 g", price: 4.99, image: "/images/pack-mchuzi.png" },
      { name: "Pilau Masala", size: "100 g", price: 4.49, featured: true },
      { name: "Chai Masala", size: "100 g", price: 4.49 },
      { name: "Curry Powder", size: "100 g", price: 3.99 },
      { name: "Biryani Masala", size: "100 g", price: 4.49 },
      { name: "Chicken Masala", size: "100 g", price: 4.49 },
      { name: "Fish Masala", size: "100 g", price: 4.49 },
      { name: "Whole Cardamom", size: "50 g", price: 6.99 },
      { name: "Ginger Powder", size: "100 g", price: 3.99 },
    ],
  },
  {
    name: "Flours & Grains", blurb: "Unga for ugali, wimbi for uji, and beans for githeri.",
    image: "/images/pack-flour.png", color: "#F0B429", defaultImage: "/images/pack-flour.png",
    items: [
      { name: "Jogoo Maize Flour", size: "2 kg", price: 6.99, featured: true },
      { name: "Pembe Maize Flour", size: "2 kg", price: 6.99 },
      { name: "Brown Ugali Flour", size: "2 kg", price: 7.49 },
      { name: "Wimbi (Millet) Flour", size: "1 kg", price: 6.49 },
      { name: "Uji Porridge Mix", size: "1 kg", price: 6.49 },
      { name: "Exe Chapati Flour", size: "2 kg", price: 7.99 },
      { name: "Ndengu (Green Grams)", size: "1 kg", price: 5.99, image: "/images/grains.png" },
      { name: "Rosecoco Beans", size: "1 kg", price: 5.99, image: "/images/grains.png" },
      { name: "Njahi (Black Beans)", size: "1 kg", price: 6.49, image: "/images/grains.png" },
      { name: "Pishori Rice", size: "2 kg", price: 9.99, image: "/images/grains.png" },
    ],
  },
  {
    name: "Snacks", blurb: "Biscuits, crisps and nuts for afternoon chai.",
    image: "/images/pack-nuts.png", color: "#B8641E", defaultImage: "/images/snacks.png",
    items: [
      { name: "Manji Digestive Biscuits", size: "500 g", price: 4.99 },
      { name: "Nuvita Biscuits", size: "400 g", price: 4.49 },
      { name: "Krackles Crisps", size: "150 g", price: 3.49 },
      { name: "Tropical Heat Crisps", size: "150 g", price: 3.49 },
      { name: "Roasted Njugu", size: "250 g", price: 4.49, image: "/images/pack-nuts.png" },
      { name: "Macadamia Nuts", size: "250 g", price: 9.99, image: "/images/pack-nuts.png", featured: true },
      { name: "Cashew Nuts", size: "250 g", price: 8.99, image: "/images/pack-nuts.png" },
      { name: "Patco Sweets", size: "100 pcs", price: 5.99 },
      { name: "Big G Gum", size: "100 pcs", price: 5.99 },
      { name: "Kenyan Chevda", size: "250 g", price: 4.49 },
    ],
  },
  {
    name: "Pantry", blurb: "Dried greens, sauces and the shelf staples.",
    image: "/images/pantry.png", color: "#5E6B2E", defaultImage: "/images/pantry.png",
    items: [
      { name: "Dried Sukuma Wiki", size: "100 g", price: 5.99 },
      { name: "Thabai (Stinging Nettle)", size: "100 g", price: 6.99 },
      { name: "Dried Managu", size: "100 g", price: 6.99 },
      { name: "Mandazi Mix", size: "1 kg", price: 6.49 },
      { name: "Kenyan Honey", size: "500 g", price: 11.99 },
      { name: "Tomato Sauce", size: "400 g", price: 3.99 },
      { name: "Chilli Sauce", size: "400 g", price: 3.99 },
      { name: "Mixed Fruit Jam", size: "500 g", price: 4.99 },
      { name: "Coconut Milk Powder", size: "300 g", price: 5.49 },
      { name: "Simsim Paste", size: "300 g", price: 6.49 },
    ],
  },
  {
    name: "Body & Home", blurb: "Soaps, jellies and hair care from home.",
    image: "/images/pack-soap.png", color: "#2F6E6A", defaultImage: "/images/pack-soap.png",
    items: [
      { name: "Tetmosol Citronella Soap", size: "100 g", price: 3.99, featured: true },
      { name: "Tetmosol Medicated Soap", size: "100 g", price: 3.99 },
      { name: "Menengai Bar Soap", size: "800 g", price: 5.99 },
      { name: "Geisha Beauty Soap", size: "125 g", price: 2.99 },
      { name: "Arimis Milking Jelly", size: "200 ml", price: 5.49, image: "/images/body.svg" },
      { name: "Movit Hair Food", size: "100 g", price: 4.99, image: "/images/body.svg" },
      { name: "Kenyan Shea Butter", size: "200 g", price: 9.99, image: "/images/body.svg" },
      { name: "Sisal Body Scrubber", size: "One size", price: 6.99, image: "/images/body.svg" },
      { name: "Kikoi Bath Towel", size: "150 × 90 cm", price: 24.99, image: "/images/crafts.png" },
      { name: "Ushindi Laundry Bar", size: "800 g", price: 5.49 },
    ],
  },
  {
    name: "Crafts", blurb: "Hand-woven, beaded and carved by Kenyan makers.",
    image: "/images/crafts.png", color: "#8A5A3B", defaultImage: "/images/crafts.png",
    items: [
      { name: "Kiondo Basket", size: "Medium", price: 39.99, featured: true },
      { name: "Maasai Beaded Bracelet", size: "One size", price: 12.99 },
      { name: "Kikoi Wrap", size: "160 × 100 cm", price: 24.99 },
      { name: "Kanga Cloth", size: "2 pieces", price: 19.99 },
      { name: "Kisii Soapstone Bowl", size: "15 cm", price: 22.99 },
      { name: "Maasai Shuka Blanket", size: "200 × 150 cm", price: 34.99 },
      { name: "Akala Tire Sandals", size: "US 6–12", price: 29.99 },
      { name: "Olive Wood Salad Servers", size: "30 cm", price: 24.99 },
      { name: "Beaded Key Holder", size: "One size", price: 9.99 },
      { name: "Banana Fibre Coasters", size: "Set of 6", price: 14.99 },
    ],
  },
];

async function main() {
  for (const [i, a] of aisles.entries()) {
    const slug = slugify(a.name);
    const values = { slug, name: a.name, blurb: a.blurb, image: a.image, color: a.color, sortOrder: i };
    const [cat] = await db.insert(categories).values(values)
      .onConflictDoUpdate({ target: categories.slug, set: values }).returning();
    for (const p of a.items) {
      await db.insert(products).values({
        slug: slugify(p.name), name: p.name, size: p.size, priceCents: Math.round(p.price * 100),
        image: p.image ?? a.defaultImage, categoryId: cat.id, featured: !!p.featured,
      }).onConflictDoNothing({ target: products.slug });
    }
  }

  // Give every product that doesn't yet have a size option one, from its own size/price/stock.
  // This keeps fresh databases working after the variants table was introduced.
  const all = await db.select().from(products);
  for (const p of all) {
    const existing = await db.query.productVariants.findFirst({ where: eq(productVariants.productId, p.id) });
    if (existing) continue;
    await db.insert(productVariants).values({
      productId: p.id, label: p.size || "Standard", priceCents: p.priceCents, stock: p.stock, sortOrder: 0,
    });
  }

  const count = await db.$count(products);
  console.log(`Seeded ${aisles.length} aisles, ${count} products in total`);
  process.exit(0);
}

main().catch((e) => { console.error(e); process.exit(1); });
