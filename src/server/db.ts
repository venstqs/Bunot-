import "server-only";
import { rootCertificates } from "node:tls";
import { attachDatabasePool } from "@vercel/functions";
import { Pool, type PoolClient } from "pg";
import supabaseCa from "./supabase-ca.json";

export type Row = Record<string, unknown>;
export type Sql = {
  query<T extends Row>(text: string, params?: unknown[]): Promise<{ rows: T[] }>;
};
export type Db = Sql & {
  /** Inside `fn`, use only the `q` it receives. */
  tx<T>(fn: (q: Sql) => Promise<T>): Promise<T>;
};

const wrap = (client: Pool | PoolClient): Sql => ({
  query: async <T extends Row>(text: string, params: unknown[] = []) => ({
    rows: (await client.query(text, params)).rows as T[],
  }),
});

function connect(url: string): Db {
  const parsed = new URL(url);
  const isLocal = ["localhost", "127.0.0.1"].includes(parsed.hostname);
  // `ssl` below decides; pg would let the URL's own setting override it.
  parsed.searchParams.delete("sslmode");
  const pool = new Pool({
    connectionString: parsed.toString(),
    max: 5,
    idleTimeoutMillis: 5_000,
    connectionTimeoutMillis: 10_000,
    // Supabase signs with its own authority, so trust that one too. Never skip the check.
    ssl: isLocal ? false : { ca: [...rootCertificates, supabaseCa.pem] },
  });
  pool.on("error", (error) => console.error("db pool", error.message));
  if (process.env.VERCEL) attachDatabasePool(pool);
  return {
    ...wrap(pool),
    async tx(fn) {
      const client = await pool.connect();
      try {
        await client.query("begin");
        const result = await fn(wrap(client));
        await client.query("commit");
        return result;
      } catch (error) {
        await client.query("rollback").catch(() => {});
        throw error;
      } finally {
        client.release();
      }
    },
  };
}

async function open(): Promise<Db> {
  const url = process.env.POSTGRES_URL ?? process.env.DATABASE_URL;
  if (url) return connect(url);
  const localAllowed =
    !process.env.VERCEL &&
    (process.env.NODE_ENV !== "production" || process.env.BUNOT_LOCAL_DB === "1");
  if (!localAllowed) throw new Error("POSTGRES_URL is not set");
  const { openLocalDb } = await import("./local-db");
  return openLocalDb(process.env.BUNOT_LOCAL_DB_DIR ?? ".bunot-db");
}

// On globalThis, so hot reload in development does not open a second database.
const store = globalThis as typeof globalThis & { __bunotDb?: Promise<Db> | undefined };

export function getDb(): Promise<Db> {
  store.__bunotDb ??= open().catch((error: unknown) => {
    store.__bunotDb = undefined;
    throw error;
  });
  return store.__bunotDb;
}

/** Tests only. */
export function setDb(db: Db) {
  store.__bunotDb = Promise.resolve(db);
}
