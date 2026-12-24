import assert from "node:assert/strict";
import { test } from "node:test";
import { MemoryStore, SupabaseStore, type Store } from "../lib/store.ts";

/** Any store has to pass this. scripts/test-sql.ts runs it against real Postgres. */
export async function contract(store: Store) {
  const a = { walk: 1, prompt: "p", answer: "x" };
  assert.deepEqual(await store.count(a), { same: 0, total: 0 });
  assert.deepEqual(await store.record({ ...a, player: "1".repeat(64) }), { same: 1, total: 1 });
  // The same player again, even with another answer, changes nothing.
  assert.deepEqual(await store.record({ ...a, answer: "y", player: "1".repeat(64) }), { same: 0, total: 1 });
  assert.deepEqual(await store.record({ ...a, player: "2".repeat(64) }), { same: 2, total: 2 });
  assert.deepEqual(await store.record({ ...a, answer: "y", player: "3".repeat(64) }), { same: 1, total: 3 });
  assert.deepEqual(await store.count({ ...a, walk: 2 }), { same: 0, total: 0 });
  await store.miss("p", "gyro gearloose");
  await store.miss("p", "gyro gearloose");
  const day = 86_400;
  assert.equal(await store.hit("k", 2, day), true);
  assert.equal(await store.hit("k", 2, day), true);
  assert.equal(await store.hit("k", 2, day), false);
  assert.equal(await store.hit("other", 2, day), true);
}

test("memory store", () => contract(new MemoryStore()));

test("memory limits open again in the next window", async () => {
  let now = 0;
  const s = new MemoryStore(() => now);
  assert.equal(await s.hit("k", 1, 60), true);
  assert.equal(await s.hit("k", 1, 60), false);
  now = 60_000;
  assert.equal(await s.hit("k", 1, 60), true);
});

test("Supabase calls: address, key headers, and a clear error", async (t) => {
  const calls: { url: string; headers: Record<string, string>; body: string }[] = [];
  let status = 200;
  t.mock.method(globalThis, "fetch", async (url: string, init: { headers: Record<string, string>; body: string }) => {
    calls.push({ url, ...init });
    return new Response(status === 200 ? '[{"same":1,"total":4}]' : "", { status });
  });
  const a = { walk: 1, prompt: "p", answer: "x" };
  assert.deepEqual(await SupabaseStore.connect("https://db.test/", "sb_secret_x").count(a), { same: 1, total: 4 });
  assert.equal(calls[0].url, "https://db.test/rest/v1/rpc/hill_count");
  assert.equal(calls[0].headers.authorization, undefined);
  await SupabaseStore.connect("https://db.test", "eyJold").count(a);
  assert.equal(calls[1].headers.authorization, "Bearer eyJold");
  status = 500;
  await assert.rejects(SupabaseStore.connect("https://db.test", "k").count(a), /hill_count answered 500/);
});
