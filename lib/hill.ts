// The one place that says where a score puts Gus. The drawing and the words both read it.
import { MAX_STEPS } from "./config.ts";

export type Point = { x: number; y: number };
/** The path, as cubic curves: a start point, then three points for each curve. */
const CURVES: Point[] = (
  "96 716 120 690 150 664 178 640 236 596 470 612 462 556 454 502 150 540 122 474 98 412 400 446 412 380 420 336 300 340 300 270"
    .match(/\d+ \d+/g)!
).map((p) => {
  const [x, y] = p.split(" ").map(Number);
  return { x, y };
});
export const PATH =
  `M ${CURVES[0].x} ${CURVES[0].y} C ` + CURVES.slice(1).map((p) => `${p.x} ${p.y}`).join(" ");
export const BRIDGE = { from: { x: 92, y: 704 }, to: { x: 204, y: 656 } };
export const BENCH: Point = { x: 72, y: 452 };
export const TOWER_TOP: Point = { x: 300, y: 62 };

/** start and end are how far along the path that stretch runs, from 0 to 1. */
type Place = { from: number; start: number; end: number; name: string };
export const PLACES: Place[] = [
  { from: 0, start: 0, end: 0, name: "the river" },
  { from: 10, start: 0.03, end: 0.09, name: "the bridge" },
  { from: 45, start: 0.13, end: 0.27, name: "the foot of the hill" },
  { from: 100, start: 0.3, end: 0.36, name: "the first bend" },
  { from: 140, start: 0.4, end: 0.54, name: "the lower slope" },
  { from: 185, start: 0.57, end: 0.65, name: "the bench" },
  { from: 235, start: 0.68, end: 0.81, name: "the upper slope" },
  { from: 285, start: 0.84, end: 0.89, name: "the last bend" },
  { from: 315, start: 0.91, end: 0.97, name: "the front lawn" },
  { from: 350, start: 1, end: 1, name: "the tower door" },
  { from: 380, start: 1, end: 1, name: "the top of the tower" },
];

export const placeAt = (steps: number) => PLACES.findLast((p) => steps >= p.from)!;
export const place = (steps: number) => placeAt(steps).name;
/** Didn't make it past the foot of the hill. */
export const barelyMoved = (steps: number) => steps < PLACES[3].from;
export const atDoor = (steps: number) => steps >= PLACES.at(-2)!.from;
export const onTop = (steps: number) => steps >= PLACES.at(-1)!.from;

/** How far along the path a score is, 0 to 1. */
export function along(steps: number): number {
  const p = placeAt(steps);
  const last = (PLACES[PLACES.indexOf(p) + 1]?.from ?? MAX_STEPS + 1) - 1;
  return last === p.from ? p.start : p.start + ((p.end - p.start) * (steps - p.from)) / (last - p.from);
}

const samples: (Point & { l: number })[] = [{ ...CURVES[0], l: 0 }];
for (let i = 0; i + 3 < CURVES.length; i += 3) {
  const [a, b, c, d] = CURVES.slice(i, i + 4);
  for (let k = 1; k <= 60; k++) {
    const t = k / 60;
    const u = 1 - t;
    const mix = (n: "x" | "y") => u ** 3 * a[n] + 3 * u * u * t * b[n] + 3 * u * t * t * c[n] + t ** 3 * d[n];
    const p = { x: mix("x"), y: mix("y") };
    const prev = samples.at(-1)!;
    samples.push({ ...p, l: prev.l + Math.hypot(p.x - prev.x, p.y - prev.y) });
  }
}
/** The point at a fraction of the path, and whether Gus faces left there. */
export function pointAt(fraction: number): Point & { left: boolean } {
  const l = Math.min(1, Math.max(0, fraction)) * samples.at(-1)!.l;
  const i = Math.max(1, samples.findIndex((s) => s.l >= l));
  const [a, b] = [samples[i - 1], samples[i]];
  const k = (l - a.l) / (b.l - a.l);
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, left: b.x < a.x - 0.05 };
}
