import { GAME } from "./config.ts";

const DAY_MS = 86_400_000;

const parts = new Intl.DateTimeFormat("en-CA", {
  timeZone: GAME.timeZone,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

function toronto(at: Date) {
  const p = Object.fromEntries(parts.formatToParts(at).map((x) => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, h: +p.hour, m: +p.minute, s: +p.second };
}

/** The calendar day in Toronto, as YYYY-MM-DD. */
export const dayKey = (at: Date) => toronto(at).day;

const toUtc = (day: string) => Date.parse(`${day}T00:00:00Z`);

export const addDays = (day: string, n: number) =>
  new Date(toUtc(day) + n * DAY_MS).toISOString().slice(0, 10);

/** Which walk a day is. Works on calendar days, so 23 and 25 hour days don't matter. */
export const walkNumber = (day: string) =>
  Math.round((toUtc(day) - toUtc(GAME.firstDay)) / DAY_MS) + 1;

export const walkDay = (n: number) => addDays(GAME.firstDay, n - 1);

/** The instant the next Toronto day starts. */
export function nextMidnight(at: Date): Date {
  const target = addDays(dayKey(at), 1);
  // Toronto is 4 or 5 hours behind UTC. Only one of the two reads as 00:00 there.
  for (const offset of [4, 5]) {
    const guess = new Date(toUtc(target) + offset * 3_600_000);
    const t = toronto(guess);
    if (t.day === target && t.h === 0 && t.m === 0) return guess;
  }
  throw new Error(`No midnight found for ${target}`);
}

/**
 * Days in a row, ending today or yesterday (yesterday still counts because
 * today's walk isn't over yet).
 */
export function streak(done: Iterable<string>, today: string): number {
  const days = new Set(done);
  let day = days.has(today) ? today : addDays(today, -1);
  let n = 0;
  while (days.has(day)) {
    n++;
    day = addDays(day, -1);
  }
  return n;
}
