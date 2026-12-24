import "server-only";
import { createHmac, randomUUID } from "node:crypto";
import { gunzipSync } from "node:zlib";
import type { NextRequest } from "next/server";
import built from "./generated/walks.json";
import { dayKey, walkNumber } from "./day.ts";
import { pickWalk } from "./game.ts";
import type { Walk } from "./questions.ts";
import { MemoryStore, SupabaseStore, type Store } from "./store.ts";

type Questions = { walks: Walk[]; warmup: Walk };

/** QUESTIONS_GZ keeps the real questions out of a public repo. See docs/writing-questions.md. */
const questions: Questions = process.env.QUESTIONS_GZ
  ? JSON.parse(gunzipSync(Buffer.from(process.env.QUESTIONS_GZ, "base64")).toString("utf8"))
  : (built as Questions);

const { SUPABASE_URL, SUPABASE_SECRET_KEY } = process.env;
const connected = Boolean(SUPABASE_URL && SUPABASE_SECRET_KEY);
export const store: Store = connected
  ? SupabaseStore.connect(SUPABASE_URL!, SUPABASE_SECRET_KEY!)
  : new MemoryStore();

const secret = process.env.HASH_SECRET ?? "";
if (connected && secret.length < 16)
  throw new Error("Set HASH_SECRET to a long random value before connecting Supabase");
const localSecret = secret || randomUUID();
export const hash = (s: string) => createHmac("sha256", localSecret).update(s).digest("hex");

/** Runs a store call, and carries on without it if the store is down. */
export async function quietly<T>(work: Promise<T>, otherwise: T): Promise<T> {
  try {
    return await work;
  } catch (e) {
    console.error("store:", (e as Error).message);
    return otherwise;
  }
}

/**
 * Allowed only outside production, so day changes can be tried by hand:
 * TEST_NOW=2027-03-14T04:59:50Z npm run dev
 */
const offset =
  process.env.NODE_ENV !== "production" && process.env.TEST_NOW
    ? Date.parse(process.env.TEST_NOW) - Date.now()
    : 0;
export const now = () => new Date(Date.now() + offset);

export const todayNumber = () => Math.max(1, walkNumber(dayKey(now())));
export const walkCount = questions.walks.length;

/** A walk by number, or the warm-up. Null if it isn't out yet. */
export function findWalk(which: unknown) {
  const today = todayNumber();
  if (which === "warmup") return { n: "warmup" as const, walk: questions.warmup, rerun: false, today: false };
  const n = which === null || which === undefined ? today : Number(which);
  // Refusing the future is what stops anyone reading tomorrow's questions.
  if (!Number.isInteger(n) || n < 1 || n > today) return null;
  return { n, ...pickWalk(questions.walks, n), today: n === today };
}

export const PLAYER_COOKIE = "hill_player";
const seal = (id: string) => hash(`cookie:${id}`).slice(0, 32);
export function newPlayer() {
  const id = randomUUID();
  return { id, cookie: `${id}.${seal(id)}` };
}
/** The id in a cookie we issued. Made-up cookies don't count as players. */
export function knownPlayer(cookie: string | undefined): string | null {
  const [id, mark] = cookie?.split(".") ?? [];
  return id && mark === seal(id) ? id : null;
}

export function address(req: NextRequest): string {
  // Vercel sets these itself, so a visitor can't fake them there.
  return req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
}
