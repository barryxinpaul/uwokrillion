import { STEPS_PER_STOP } from "./config.ts";

/**
 * Five levels. People in 100 who'd give the answer, what it's worth, and its name.
 * Players see this whole table under every result, so a score is never a mystery.
 */
export const LEVELS = [
  { key: "everyone", inHundred: 40, steps: 10, route: "Main road" },
  { key: "common", inHundred: 20, steps: 30, route: "Side path" },
  { key: "some", inHundred: 8, steps: 50, route: "Forest trail" },
  { key: "few", inHundred: 3, steps: 75, route: "Shortcut" },
  { key: "hardly", inHundred: 1, steps: STEPS_PER_STOP, route: "Secret stairs" },
] as const;
export type Guess = (typeof LEVELS)[number]["key"];
export const GUESSES = Object.fromEntries(LEVELS.map((l) => [l.key, l.inHundred])) as Record<Guess, number>;

/** People in 100 to steps. The levels are exact, and real counts land between them. */
export function steps(inHundred: number): number {
  if (inHundred >= LEVELS[0].inHundred) return LEVELS[0].steps; // any right answer moves you
  for (let i = 1; i < LEVELS.length; i++) {
    const [a, b] = [LEVELS[i - 1], LEVELS[i]];
    if (inHundred < b.inHundred) continue;
    const k = Math.log(a.inHundred / inHundred) / Math.log(a.inHundred / b.inHundred);
    return Math.round(a.steps + (b.steps - a.steps) * k);
  }
  return STEPS_PER_STOP;
}

/** The nearest level to a score. */
export const levelOf = (s: number) =>
  LEVELS.reduce((best, l) => (Math.abs(l.steps - s) < Math.abs(best.steps - s) ? l : best));

/** How many players' worth of weight our guess gets against real answers. */
export const GUESS_WEIGHT = 40;
/** Below this many answers we don't show or use player counts. */
export const MIN_PLAYERS = 30;

/** Mixes the guess with real counts. The more players, the less the guess matters. */
export function blend(guess: number, same: number, total: number): number {
  if (total < MIN_PLAYERS) return guess;
  return (100 * (same + (guess / 100) * GUESS_WEIGHT)) / (total + GUESS_WEIGHT);
}
