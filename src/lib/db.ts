import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { drizzle as drizzlePg, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { drizzle as drizzlePglite } from "drizzle-orm/pglite";
import { PGlite } from "@electric-sql/pglite";
import { Pool } from "pg";
import * as schema from "@/db/schema";

export type DB = NodePgDatabase<typeof schema>;

// DATABASE_URL="pglite:./.data/dev" runs an embedded Postgres in a local folder
// (no install needed, development only). Anything else is a normal Postgres URL.
function create(): DB {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  if (url.startsWith("pglite:")) {
    const dir = url.slice("pglite:".length);
    if (dir) mkdirSync(dirname(dir), { recursive: true });
    return drizzlePglite(new PGlite(dir || undefined), { schema }) as unknown as DB;
  }
  return drizzlePg(new Pool({ connectionString: url, max: 5 }), { schema });
}

const g = globalThis as unknown as { db?: DB };
export const db: DB = g.db ?? create();
if (process.env.NODE_ENV !== "production") g.db = db;

export { schema };
