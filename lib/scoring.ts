import { STEPS_PER_STOP } from "./config.ts";

/**
 * The five guesses a question writer can make about an answer, and how many
 * people in 100 we take that to mean. These are guesses, and the game says so.
 */
export const GUESSES = {
  everyone: 40,
  common: 20,
  some: 8,
  few: 3,
  hardly: 1,
} as const;
export type Guess = keyof typeof GUESSES;

const FLOOR = 10; // any right answer moves you
const TOP = 60; // said by 60 in 100 or more: the floor

/** People in 100 who'd say it, to steps. 1 in 100 or rarer is 100 steps; 60 or more is 10. */
export function steps(inHundred: number): number {
  const p = Math.min(TOP, Math.max(1, inHundred));
  const raw = (Math.log(TOP / p) / Math.log(TOP)) * STEPS_PER_STOP;
  return Math.max(FLOOR, Math.round(raw));
}

export function route(s: number): string {
  if (s >= 85) return "Secret stairs";
  if (s >= 60) return "Shortcut";
  if (s >= 25) return "Side path";
  return "Main road";
}

/** How many players' worth of weight our guess gets against real answers. */
export const GUESS_WEIGHT = 40;
/** Below this many answers we don't show or use player counts. */
export const MIN_PLAYERS = 30;

/** Mixes the guess with real counts. The more players, the less the guess matters. */
export function blend(guess: number, same: number, total: number): number {
  if (total < MIN_PLAYERS) return guess;
  return (100 * (same + (guess / 100) * GUESS_WEIGHT)) / (total + GUESS_WEIGHT);
}

const PLACES: [number, string][] = [
  [380, "the top of the tower"],
  [330, "the tower door"],
  [260, "the front lawn"],
  [190, "the bench"],
  [120, "the bottom of the hill"],
  [60, "the bridge"],
  [0, "the river"],
];
export const place = (total: number) => PLACES.find(([min]) => total >= min)![1];
