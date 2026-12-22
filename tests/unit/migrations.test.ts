import { readdirSync, readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const dir = new URL("../../supabase/migrations/", import.meta.url);
const tables = [
  "assignments",
  "blocked_pairs",
  "guesses",
  "hints",
  "lihams",
  "past_pairs",
  "players",
  "prompts",
  "rate_limits",
  "reveal_state",
  "rooms",
  "wishlist_items",
];
let db: PGlite;

beforeAll(async () => {
  db = new PGlite();
  // Supabase's starting point: these roles exist and are granted everything by default,
  // so the lockdown migration has something real to undo.
  await db.exec(`
    create role anon nologin;
    create role authenticated nologin;
    create role service_role nologin bypassrls;
    grant usage on schema public to anon, authenticated, service_role;
    alter default privileges in schema public
      grant all on tables to anon, authenticated, service_role;
    alter default privileges in schema public
      grant all on functions to anon, authenticated, service_role;
  `);
  for (const file of readdirSync(dir).sort()) {
    await db.exec(readFileSync(new URL(file, dir), "utf8"));
  }
}, 60_000);
afterAll(() => db.close());

/** Runs statements as a role inside a transaction that is always rolled back. */
const as = async (role: string, sql: string, setup = "") => {
  await db.exec("begin");
  try {
    await db.exec(`${setup}; set local role ${role}`);
    return (await db.query(sql)).rows;
  } finally {
    await db.exec("rollback");
  }
};

describe("lockdown", () => {
  it("covers every table in the public schema", async () => {
    const { rows } = await db.query<{ relname: string; relrowsecurity: boolean }>(
      `select relname, relrowsecurity from pg_class
       where relnamespace = 'public'::regnamespace and relkind in ('r', 'p') order by relname`,
    );
    expect(rows.map((r) => r.relname)).toEqual(tables);
    expect(rows.filter((r) => !r.relrowsecurity)).toEqual([]);
    const policies = await db.query("select * from pg_policies where schemaname = 'public'");
    expect(policies.rows).toEqual([]);
  });

  it.each(["anon", "authenticated"])("refuses %s on every table", async (role) => {
    for (const table of tables) {
      for (const sql of [
        `select * from ${table}`,
        `delete from ${table}`,
        `insert into ${table} default values`,
      ]) {
        await expect(as(role, sql)).rejects.toThrow(/permission denied/);
      }
    }
  });

  it("still hides rows if someone grants anon access by mistake", async () => {
    const setup = `insert into prompts (text_en, text_tl) values ('a', 'b');
                   grant select on prompts to anon`;
    const sql = "select * from prompts where text_en = 'a'";
    expect(await as("anon", sql, setup)).toEqual([]);
    expect(await as("service_role", sql, setup)).toHaveLength(1);
  });

  it("locks tables and functions added later, too", async () => {
    await expect(
      as("anon", "select * from later", "create table later (id int)"),
    ).rejects.toThrow(/permission denied/);
    const setup = "create function later() returns int language sql as 'select 1'";
    await expect(as("anon", "select later()", setup)).rejects.toThrow(/permission denied/);
    expect(await as("service_role", "select later()", setup)).toHaveLength(1);
  });
});

describe("data rules", () => {
  const id = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
  const [room, otherRoom, a, b, c, stranger] = [1, 2, 11, 12, 13, 14].map(id);
  const hint = "insert into hints (room_id, giver_id, receiver_id, day, text) values";

  beforeAll(async () => {
    await db.exec(`
      insert into rooms (id, code, name, budget_php, exchange_date, delete_after) values
        ('${room}', 'PASKX', 'A', 500, '2027-12-24', now()),
        ('${otherRoom}', 'SAMPA', 'B', 500, '2027-12-24', now());
      insert into players (id, room_id, display_name, is_organizer) values
        ('${a}', '${room}', 'Ana', true), ('${b}', '${room}', 'Ben', false),
        ('${c}', '${room}', 'Carla', false), ('${stranger}', '${otherRoom}', 'Dan', true);
      insert into assignments (room_id, giver_id, receiver_id) values
        ('${room}', '${a}', '${b}'), ('${room}', '${b}', '${c}'), ('${room}', '${c}', '${a}');
      ${hint} ('${room}', '${a}', '${b}', 1, 'hi');
      insert into guesses (room_id, guesser_id, guessed_santa_id, day)
        values ('${room}', '${a}', '${b}', 1);
      insert into lihams (room_id, giver_id, receiver_id, text)
        values ('${room}', '${a}', '${b}', 'salamat');
    `);
  });

  it.each([
    ["a self-draw", `insert into assignments values ('${otherRoom}', '${stranger}', '${stranger}')`],
    ["another room's player", `insert into assignments values ('${room}', '${stranger}', '${a}')`],
    ["two Santas for one player", `update assignments set receiver_id = '${b}' where giver_id = '${b}' or giver_id = '${c}'`],
    ["a second hint on one day", `${hint} ('${room}', '${a}', '${b}', 1, 'x')`],
    ["a hint to someone else's monito", `${hint} ('${room}', '${a}', '${c}', 2, 'x')`],
    ["a hint over 140 characters", `${hint} ('${room}', '${a}', '${b}', 2, repeat('x', 141))`],
    ["a second guess on one day", `insert into guesses values ('${room}', '${a}', '${c}', 1)`],
    ["guessing yourself", `insert into guesses values ('${room}', '${a}', '${a}', 2)`],
    ["the same name twice", `insert into players (room_id, display_name) values ('${room}', 'ANA')`],
    ["a second organizer", `update players set is_organizer = true where id = '${b}'`],
    ["a fourth wish", `insert into wishlist_items (player_id, title, position) values ('${a}', 'x', 4)`],
    ["removing a player after the draw", `delete from players where id = '${a}'`],
  ])("rejects %s", async (_, sql) => {
    await expect(db.query(sql)).rejects.toThrow(/violates/);
  });

  it("deletes everything about a room with the room", async () => {
    await db.query("delete from rooms where id = $1", [room]);
    for (const table of ["players", "assignments", "hints", "guesses", "lihams"]) {
      const { rows } = await db.query(`select 1 from ${table} where room_id = $1`, [room]);
      expect(rows).toEqual([]);
    }
  });
});
