/** Where real answers are counted. The game works without one; it just has no counts. */
export type Count = { same: number; total: number };
export type Given = { walk: number; prompt: string; answer: string };

export interface Store {
  /** Counts a player's first answer to a question. Later ones are ignored. */
  record(a: Given & { player: string }): Promise<Count>;
  count(a: Given): Promise<Count>;
  /** Keeps a refused guess, without who made it. */
  miss(prompt: string, guess: string): Promise<void>;
  /** False once a key has gone past its limit in this window. */
  hit(key: string, limit: number, seconds: number): Promise<boolean>;
}

/** For local play. On Vercel each instance has its own copy, so counts and limits don't add up there. */
export class MemoryStore implements Store {
  private answers = new Map<string, Map<string, string>>();
  private misses = new Map<string, number>();
  private hits = new Map<string, number>();
  private now: () => number;
  constructor(now: () => number = Date.now) {
    this.now = now;
  }

  async record({ player, ...a }: Given & { player: string }) {
    const k = `${a.walk}/${a.prompt}`;
    if (!this.answers.has(k)) this.answers.set(k, new Map());
    const given = this.answers.get(k)!;
    if (!given.has(player) && given.size < 20_000) given.set(player, a.answer);
    return this.count(a);
  }
  async count(a: Given) {
    const given = [...(this.answers.get(`${a.walk}/${a.prompt}`)?.values() ?? [])];
    return { same: given.filter((x) => x === a.answer).length, total: given.length };
  }
  async miss(prompt: string, guess: string) {
    const k = `${prompt}/${guess}`;
    if (this.misses.has(k) || this.misses.size < 5_000) this.misses.set(k, (this.misses.get(k) ?? 0) + 1);
  }
  async hit(key: string, limit: number, seconds: number) {
    if (this.hits.size > 20_000) this.hits.clear();
    const k = `${key}/${seconds}/${Math.floor(this.now() / 1000 / seconds)}`;
    const n = (this.hits.get(k) ?? 0) + 1;
    this.hits.set(k, n);
    return n <= limit;
  }
}

type Rpc = (fn: string, args: Record<string, unknown>) => Promise<unknown>;

/** Calls the functions in supabase/schema.sql. */
export class SupabaseStore implements Store {
  private rpc: Rpc;
  constructor(rpc: Rpc) {
    this.rpc = rpc;
  }

  static connect(url: string, secretKey: string, timeoutMs = 1500): SupabaseStore {
    return new SupabaseStore(async (fn, args) => {
      const res = await fetch(`${url.replace(/\/$/, "")}/rest/v1/rpc/${fn}`, {
        method: "POST",
        headers: {
          apikey: secretKey,
          // New sb_secret_ keys go in apikey only. Older service_role keys are JWTs and need both.
          ...(secretKey.startsWith("sb_") ? {} : { authorization: `Bearer ${secretKey}` }),
          "content-type": "application/json",
        },
        body: JSON.stringify(args),
        cache: "no-store",
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!res.ok) throw new Error(`${fn} answered ${res.status}`);
      const text = await res.text();
      return text ? JSON.parse(text) : null;
    });
  }

  private static row(v: unknown): Count {
    const r = (Array.isArray(v) ? v[0] : v) as Partial<Count> | undefined;
    if (typeof r?.same !== "number" || typeof r.total !== "number") throw new Error("Unexpected count");
    return { same: r.same, total: r.total };
  }
  async record(a: Given & { player: string }) {
    return SupabaseStore.row(
      await this.rpc("hill_record", { p_walk: a.walk, p_prompt: a.prompt, p_answer: a.answer, p_player: a.player }),
    );
  }
  async count(a: Given) {
    return SupabaseStore.row(await this.rpc("hill_count", { p_walk: a.walk, p_prompt: a.prompt, p_answer: a.answer }));
  }
  async miss(prompt: string, guess: string) {
    await this.rpc("hill_miss", { p_prompt: prompt, p_guess: guess });
  }
  async hit(key: string, limit: number, seconds: number) {
    return (await this.rpc("hill_hit", { p_key: key, p_limit: limit, p_seconds: seconds })) === true;
  }
}
