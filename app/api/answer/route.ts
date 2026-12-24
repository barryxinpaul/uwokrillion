import { NextResponse, type NextRequest } from "next/server";
import { MAX_ANSWER_LENGTH, STOPS } from "@/lib/config";
import { examples, judge, score, type Reply } from "@/lib/game";
import { LIMITS, MAX_BODY } from "@/lib/limits";
import { normalize } from "@/lib/match";
import { address, findWalk, hash, knownPlayer, newPlayer, PLAYER_COOKIE, quietly, store } from "@/lib/server";

export const dynamic = "force-dynamic";

const no = (status: number, error: string) => NextResponse.json({ error }, { status });

export async function POST(req: NextRequest) {
  const origin = req.headers.get("origin");
  if (origin && origin.replace(/^https?:\/\//, "") !== req.headers.get("host"))
    return no(403, "Play from the game's own page.");

  const raw = await req.text();
  if (raw.length > MAX_BODY) return no(413, "That's too long.");
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return no(400, "That didn't make sense.");
  }
  const { n, stop, text, used, last } = body ?? {};
  if (
    typeof text !== "string" ||
    !text.trim() ||
    text.length > MAX_ANSWER_LENGTH ||
    !Number.isInteger(stop) ||
    (stop as number) < 0 ||
    (stop as number) >= STOPS ||
    !Array.isArray(used) ||
    used.length > STOPS ||
    used.some((u) => typeof u !== "string")
  )
    return no(400, "That didn't make sense.");
  const found = findWalk(n);
  if (!found) return no(404, "That walk isn't out yet.");

  const known = knownPlayer(req.cookies.get(PLAYER_COOKIE)?.value);
  const fresh = known ? null : newPlayer();
  const who = hash(`player:${known ?? fresh!.id}`);
  const day = new Date().toISOString().slice(0, 10); // address hashes change daily
  const where = hash(`address:${day}:${address(req)}`);

  const [playerOk, addressOk, countable] = await Promise.all([
    known ? quietly(store.hit(`p:${who}`, LIMITS.player.limit, LIMITS.player.seconds), true) : true,
    quietly(store.hit(`a:${where}`, LIMITS.address.limit, LIMITS.address.seconds), true),
    known ? true : quietly(store.hit(`n:${where}`, LIMITS.newcomers.limit, LIMITS.newcomers.seconds), true),
  ]);
  if (!playerOk || !addressOk) {
    const res = no(429, "Slow down a little. Try again in a minute.");
    res.headers.set("retry-after", "60");
    return res;
  }

  const prompt = found.walk.prompts[stop as number];
  const judged = judge(prompt, text, used as string[]);
  let reply: Reply;
  if (judged.result === "hit") {
    const { id, name, guess } = judged;
    let count = null;
    if (found.n !== "warmup") {
      const given = { walk: found.n, prompt: prompt.id, answer: id };
      // Only today's players count: on a past walk people may have seen the answers.
      count = await quietly(
        found.today && countable ? store.record({ ...given, player: who }) : store.count(given),
        null,
      );
    }
    reply = score(name, guess, count, !found.today);
  } else {
    reply = judged.result === "miss" && last === true ? { ...judged, examples: examples(prompt) } : judged;
    if (judged.result === "miss" && found.today)
      await quietly(store.miss(prompt.id, normalize(text).slice(0, MAX_ANSWER_LENGTH)), undefined);
  }

  const res = NextResponse.json(reply, { headers: { "cache-control": "no-store" } });
  if (fresh && countable)
    res.cookies.set(PLAYER_COOKIE, fresh.cookie, {
      httpOnly: true,
      sameSite: "lax",
      secure: req.nextUrl.protocol === "https:",
      maxAge: 60 * 60 * 24 * 365,
      path: "/api",
    });
  return res;
}
