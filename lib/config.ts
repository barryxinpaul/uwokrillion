// Everything you'd change to rename or retune the game is in this file.
export const GAME = {
  name: "Up the Hill",
  goose: "Gus",
  /** Walk no. 1 was this day in Toronto. */
  firstDay: "2026-12-21",
  timeZone: "America/Toronto",
} as const;

export const STOPS = 4;
export const STEPS_PER_STOP = 100;
export const MAX_STEPS = STOPS * STEPS_PER_STOP;
export const TRIES = 3;
/** Our lists have gaps, so the first refused answer on each question is free. */
export const FREE_MISSES = 1;
export const MAX_ANSWER_LENGTH = 60;
