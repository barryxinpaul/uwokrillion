import { GAME, MAX_STEPS } from "./config.ts";
import { place } from "./scoring.ts";

const BARS = "▁▂▃▄▅▆▇█";

/** One bar a stop, taller for rarer. A missed stop is a dot. */
export const bars = (stops: number[]) =>
  stops.map((s) => (s <= 0 ? "·" : BARS[Math.min(7, Math.floor(((s - 1) / 100) * 8))])).join(" ");

export type ShareInput = { n: number | "warmup"; stops: number[]; practice: boolean; url: string };

/** Never includes a question or an answer. */
export function shareText({ n, stops, practice, url }: ShareInput): string {
  const total = stops.reduce((a, b) => a + b, 0);
  const title = n === "warmup" ? `${GAME.name}, warm-up` : `${GAME.name} no. ${n}${practice ? " (practice)" : ""}`;
  return [title, `${bars(stops)}  ${total}/${MAX_STEPS} steps`, total ? `${GAME.goose} got to ${place(total)}` : `${GAME.goose} never left the river`, url].join("\n");
}
