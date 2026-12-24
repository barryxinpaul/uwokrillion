// What this browser remembers. Nothing here leaves the device.
import { STOPS } from "./config.ts";
import type { Hit } from "./game.ts";

export type Stop = Omit<Hit, "result"> | null; // null: no answer
export type Progress = { day: string | null; daily: boolean; stops: Stop[]; missed: number };
export type Save = { v: 1; walks: Record<string, Progress> };

const KEY = "up-the-hill";
let fallback: Save = { v: 1, walks: {} }; // private windows can block storage

export function load(): Save {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null");
    if (s?.v === 1 && typeof s.walks === "object") return s;
  } catch {}
  return fallback;
}
export function keep(id: string, p: Progress): void {
  const s = load();
  s.walks[id] = p;
  fallback = s;
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {}
}
/** Practice runs are kept apart so they can't touch a daily score or a streak. */
export const saveId = (n: number | "warmup", practice: boolean) => (practice ? `practice-${n}` : `${n}`);
export const finished = (p?: Progress) => !!p && p.stops.length >= STOPS;
export const total = (stops: Stop[]) => stops.reduce((a, s) => a + (s?.steps ?? 0), 0);
export const dailyDays = (s: Save) =>
  Object.values(s.walks).filter((p) => p.daily && p.day && finished(p)).map((p) => p.day!);
