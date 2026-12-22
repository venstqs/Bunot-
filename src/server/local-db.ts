import "server-only";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { PGlite, Transaction } from "@electric-sql/pglite";
import type { Db, Row, Sql } from "./db";

const wrap = (client: PGlite | Transaction): Sql => ({
  query: async <T extends Row>(text: string, params: unknown[] = []) => ({
    rows: (await client.query<T>(text, params)).rows,
  }),
});

/**
 * Postgres inside this process, for development and tests: no Docker, no account.
 * Never used on Vercel. Without `dir` it lives in memory.
 */
export async function openLocalDb(dir?: string): Promise<Db> {
  // A variable name keeps this dev dependency out of the production bundle.
  const name = "@electric-sql/pglite";
  const { PGlite: Engine } = (await import(/* turbopackIgnore: true */ name)) as {
    PGlite: typeof PGlite;
  };
  const db = new Engine(dir);
  const { rows } = await db.query<{ t: string | null }>("select to_regclass('public.rooms') as t");
  if (rows[0]!.t === null) {
    // Supabase has these roles already; the lockdown migration refers to them.
    await db.exec(`
      create role anon nologin;
      create role authenticated nologin;
      create role service_role nologin bypassrls;
    `);
    const folder = path.join(/* turbopackIgnore: true */ process.cwd(), "supabase", "migrations");
    for (const file of (await readdir(folder)).sort()) {
      await db.exec(await readFile(path.join(folder, file), "utf8"));
    }
  }
  return { ...wrap(db), tx: (fn) => db.transaction((tx) => fn(wrap(tx))) };
}
