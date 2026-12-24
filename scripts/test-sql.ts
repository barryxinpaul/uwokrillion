// Runs supabase/schema.sql and the store contract against a throwaway Postgres.
// Needs PSQL_URL, e.g. PSQL_URL=postgres://postgres@localhost:5433/postgres npm run test:sql
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { SupabaseStore } from "../lib/store.ts";
import { contract } from "../tests/store.test.ts";

const url = process.env.PSQL_URL;
if (!url || !/@(localhost|127\.0\.0\.1)/.test(url)) throw new Error("Set PSQL_URL to a local, throwaway database");
const psql = (sql: string, vars: string[] = []) =>
  execFileSync("psql", [url, "-XqAt", "-v", "ON_ERROR_STOP=1", ...vars.flatMap((v) => ["-v", v])], { input: sql, encoding: "utf8" }).trim();

psql(`do $$ begin create role anon; exception when duplicate_object then null; end $$;
do $$ begin create role authenticated; exception when duplicate_object then null; end $$;
do $$ begin create role service_role bypassrls; exception when duplicate_object then null; end $$;`);
const schema = ["-f", "supabase/schema.sql"];
for (let i = 0; i < 2; i++) execFileSync("psql", [url, "-Xq", "-v", "ON_ERROR_STOP=1", ...schema], { stdio: ["ignore", "ignore", "pipe"] });
psql("truncate public.hill_answers, public.hill_counts, public.hill_misses, public.hill_hits");

const q = (v: unknown) => (typeof v === "number" ? String(v) : `'${String(v).replaceAll("'", "''")}'`);
const store = new SupabaseStore(async (fn, args) => {
  const list = Object.entries(args).map(([k, v]) => `${k} => ${q(v)}`).join(", ");
  const out = psql(`set role service_role; select coalesce(json_agg(r), '[]') from public.${fn}(${list}) r;`);
  const rows = out ? JSON.parse(out) : null;
  return fn === "hill_hit" ? rows[0] : rows;
});
await contract(store);
assert.equal(psql("select n from public.hill_misses where guess = 'gyro gearloose'"), "2");

// Odd input stays data.
await store.miss("p", "'); drop table hill_counts; --");
assert.equal(psql("select count(*) from public.hill_counts"), "2");

// The refused-guess table can't be filled up.
psql("select public.hill_miss('full', g::text) from generate_series(1, 600) g");
assert.equal(psql("select count(*) from public.hill_misses where prompt_id = 'full'"), "500");

// The public keys can do nothing.
for (const role of ["anon", "authenticated"])
  for (const sql of [
    "select * from public.hill_counts",
    "insert into public.hill_counts values (1,'p','x',999)",
    "select public.hill_hit('k', 1, 60)",
    `select * from public.hill_record(1, 'p', 'x', '${"9".repeat(64)}')`,
  ])
    assert.throws(() => psql(`set role ${role}; ${sql}`), /permission denied/, `${role}: ${sql}`);

// Tidy drops old player rows and keeps the counts.
psql("update public.hill_answers set created_at = now() - interval '31 days'; set role service_role; select public.hill_tidy()");
assert.equal(psql("select count(*) from public.hill_answers"), "0");
assert.equal(psql("select sum(n) from public.hill_counts"), "3");
console.log("SQL: schema applies twice, contract passes, public roles are refused, caps and tidy work.");
