// Applies the SQL migrations in ./drizzle to DATABASE_URL. Safe to run on every deploy.
import "./env";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { migrate as migratePg } from "drizzle-orm/node-postgres/migrator";
import { migrate as migratePglite } from "drizzle-orm/pglite/migrator";
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { PGlite } from "@electric-sql/pglite";
import { Pool } from "pg";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  if (url.startsWith("pglite:")) {
    const dir = url.slice("pglite:".length);
    if (dir) mkdirSync(dirname(dir), { recursive: true });
    const client = new PGlite(dir || undefined);
    await migratePglite(drizzlePglite(client), { migrationsFolder: "./drizzle" });
    await client.close();
  } else {
    const pool = new Pool({ connectionString: url });
    await migratePg(drizzlePg(pool), { migrationsFolder: "./drizzle" });
    await pool.end();
  }
  console.log("Migrations applied");
}

main().catch((e) => { console.error(e); process.exit(1); });
