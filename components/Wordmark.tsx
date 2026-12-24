import { GAME } from "@/lib/config";

/** The name, with each letter a step higher than the last. */
export default function Wordmark({ small = false }: { small?: boolean }) {
  return (
    <h1 className={small ? "wordmark small" : "wordmark"} aria-label={GAME.name}>
      {[...GAME.name].map((c, i) => (
        <span key={i} aria-hidden="true" style={{ "--i": i } as React.CSSProperties}>
          {c === " " ? "\u00a0" : c}
        </span>
      ))}
    </h1>
  );
}
