// The rules, with no web or database code in them.
import { MAX_ANSWER_LENGTH } from "./config.ts";
import { buildIndex, match, normalize, type Index, type Prompt } from "./match.ts";
import type { Walk } from "./questions.ts";
import { blend, levelOf, MIN_PLAYERS, steps } from "./scoring.ts";
import type { Count } from "./store.ts";

export type Hit = {
  result: "hit";
  name: string;
  steps: number;
  route: string;
  inHundred: number;
  /** guess: ours alone. mixed: ours and real answers. */
  basis: "guess" | "mixed";
  /** Only once enough people have answered. */
  players?: Count;
};
export type Reply =
  | Hit
  | { result: "close"; name: string }
  | { result: "again"; name: string }
  | { result: "vague" }
  | { result: "number" } // only a number can be right here
  /** examples come with the last try: an easy one and a rare one */
  | { result: "miss"; examples?: string[] };

const indexes = new WeakMap<Prompt, Index>();
const indexFor = (p: Prompt) => {
  if (!indexes.has(p)) indexes.set(p, buildIndex(p));
  return indexes.get(p)!;
};

export const isNumeric = (p: Prompt) => p.answers.every((a) => /^\d+$/.test(a.name));

export type Judged = Exclude<Reply, Hit> | { result: "hit"; id: string; name: string; guess: number };

export function judge(prompt: Prompt, text: string, used: string[]): Judged {
  if (isNumeric(prompt) && !/\d/.test(text)) return { result: "number" };
  const m = match(indexFor(prompt), text.slice(0, MAX_ANSWER_LENGTH));
  if (m.kind === "miss" || m.kind === "vague") return { result: m.kind };
  const { id, name, guess } = m.answer;
  if (used.some((u) => normalize(u) === normalize(name))) return { result: "again", name };
  return m.kind === "close" ? { result: "close", name } : { result: "hit", id, name, guess };
}

/**
 * Today's walk is scored on our guess all day, so two friends with the same
 * answer always get the same steps. Past walks mix in what people really said.
 */
export function score(name: string, guess: number, count: Count | null, past: boolean): Hit {
  const enough = !!count && count.total >= MIN_PLAYERS;
  const inHundred = past && enough ? blend(guess, count.same, count.total) : guess;
  const s = steps(inHundred);
  return {
    result: "hit",
    name,
    steps: s,
    route: levelOf(s).route,
    inHundred: Math.max(1, Math.round(inHundred)),
    basis: past && enough ? "mixed" : "guess",
    ...(enough ? { players: count } : {}),
  };
}

/** Which file a walk uses. After the last one we start over and say so. */
export function pickWalk(walks: Walk[], n: number): { walk: Walk; rerun: boolean } {
  return { walk: walks[(n - 1) % walks.length], rerun: n > walks.length };
}

export function rarest(prompt: Prompt, howMany = 4): string[] {
  return [...prompt.answers]
    .sort((a, b) => a.guess - b.guess)
    .slice(0, howMany)
    .map((a) => a.name);
}

/** What to show someone who ran out of tries. */
export function examples(prompt: Prompt): string[] {
  const byGuess = [...prompt.answers].sort((a, b) => b.guess - a.guess);
  return [byGuess[0].name, byGuess.at(-1)!.name];
}
