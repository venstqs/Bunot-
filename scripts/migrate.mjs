// Applies supabase/migrations/*.sql, in order, each one once and in its own transaction.
// Usage: node --env-file=<file with POSTGRES_URL_NON_POOLING> scripts/migrate.mjs
import { readdir, readFile } from "node:fs/promises";
import { rootCertificates } from "node:tls";
import pg from "pg";
import supabaseCa from "../src/server/supabase-ca.json" with { type: "json" };

const raw = process.env.POSTGRES_URL_NON_POOLING ?? process.env.POSTGRES_URL;
if (!raw) throw new Error("Set POSTGRES_URL_NON_POOLING");
const url = new URL(raw);
url.searchParams.delete("sslmode");
const client = new pg.Client({
  connectionString: url.toString(),
  ssl: { ca: [...rootCertificates, supabaseCa.pem] },
});
await client.connect();
try {
  // Outside `public`, so the API roles have no path to it.
  await client.query("create schema if not exists bunot_meta");
  await client.query(
    "create table if not exists bunot_meta.migrations (name text primary key, applied_at timestamptz not null default now())",
  );
  const { rows } = await client.query("select name from bunot_meta.migrations");
  const done = new Set(rows.map((r) => r.name));
  const dir = new URL("../supabase/migrations/", import.meta.url);
  for (const name of (await readdir(dir)).sort()) {
    if (done.has(name)) continue;
    await client.query("begin");
    try {
      await client.query(await readFile(new URL(name, dir), "utf8"));
      await client.query("insert into bunot_meta.migrations (name) values ($1)", [name]);
      await client.query("commit");
    } catch (error) {
      await client.query("rollback");
      throw error;
    }
    console.log("applied", name);
  }
  const check = await client.query(
    `select count(*)::int as tables, count(*) filter (where not relrowsecurity)::int as without_rls
     from pg_class where relnamespace = 'public'::regnamespace and relkind in ('r', 'p')`,
  );
  console.log("tables in public:", check.rows[0].tables, "without RLS:", check.rows[0].without_rls);
} finally {
  await client.end();
}
