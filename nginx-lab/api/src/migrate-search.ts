import fs from "node:fs";
import path from "node:path";
import { Pool } from "pg";

const connectionString = process.env.DATABASE_URL_SEARCH;
if (!connectionString) {
  throw new Error("DATABASE_URL_SEARCH is required");
}

const pool = new Pool({ connectionString });
const migrationsDir = path.join(import.meta.dirname, "..", "migrations-search");

await pool.query(`
  CREATE TABLE IF NOT EXISTS schema_migrations (
    id text PRIMARY KEY,
    applied_at timestamptz NOT NULL DEFAULT now()
  )
`);

const applied = await pool.query<{ id: string }>(
  "select id from schema_migrations",
);
const done = new Set(applied.rows.map((row) => row.id));

const files = fs
  .readdirSync(migrationsDir)
  .filter((name) => name.endsWith(".sql"))
  .sort();

for (const file of files) {
  const id = file.replace(/\.sql$/, "");
  if (done.has(id)) {
    console.log(`skip ${id}`);
    continue;
  }

  const sql = fs.readFileSync(path.join(migrationsDir, file), "utf8");
  const client = await pool.connect();
  try {
    await client.query("begin");
    await client.query(sql);
    await client.query("insert into schema_migrations (id) values ($1)", [id]);
    await client.query("commit");
    console.log(`applied ${id}`);
  } catch (err) {
    await client.query("rollback");
    throw err;
  } finally {
    client.release();
  }
}

await pool.end();
