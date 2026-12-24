"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { GAME, MAX_ANSWER_LENGTH, MAX_STEPS, STEPS_PER_STOP, STOPS, TRIES } from "@/lib/config";
import { streak } from "@/lib/day";
import type { Reply } from "@/lib/game";
import { dailyDays, finished, keep, load, refusedAt, refuse, saveId, total, type Progress, type Stop } from "@/lib/save";
import { barelyMoved, place } from "@/lib/hill";
import { LEVELS, levelOf } from "@/lib/scoring";
import { bars, shareText } from "@/lib/share";
import Help from "./Help";
import Scene from "./Scene";
import Wordmark from "./Wordmark";

type Walk = {
  n: number | "warmup";
  day: string | null;
  today: boolean;
  todayNumber: number;
  todayDay: string;
  rerun: boolean;
  placeholder: boolean;
  prompts: { ask: string; hint?: string; numeric: boolean }[];
  now: number;
  next: number;
};
type Reveal = { total: number; rarest: string[]; source: string[] }[];

/** Keeps the page the height you can actually see, so an iPhone keyboard doesn't cover the answer box. */
function useViewport() {
  useEffect(() => {
    const v = window.visualViewport;
    if (!v) return;
    const fit = () => {
      document.documentElement.style.setProperty("--seen", `${v.height}px`);
      if (v.offsetTop > 0) window.scrollTo(0, 0);
    };
    fit();
    v.addEventListener("resize", fit);
    return () => v.removeEventListener("resize", fit);
  }, []);
}

const two = (n: number) => String(n).padStart(2, "0");
function Countdown({ until, skew, onZero }: { until: number; skew: number; onZero: () => void }) {
  const [left, setLeft] = useState(() => until - (Date.now() + skew));
  useEffect(() => {
    const t = setInterval(() => setLeft(until - (Date.now() + skew)), 1000);
    return () => clearInterval(t);
  }, [until, skew]);
  if (left <= 0) return <button className="link" onClick={onZero}>A new walk is ready</button>;
  const s = Math.floor(left / 1000);
  return <>Next walk in <time>{Math.floor(s / 3600)}:{two(Math.floor(s / 60) % 60)}:{two(s % 60)}</time></>;
}

/** The whole scale, with this answer's level marked, so the points explain themselves. */
function Ladder({ steps }: { steps: number }) {
  const mine = levelOf(steps);
  return (
    <table className="ladder">
      <tbody>
        <tr>
          <th scope="row">People in 100</th>
          {LEVELS.map((l) => <td key={l.key} aria-current={l === mine || undefined}>{l.inHundred}</td>)}
        </tr>
        <tr>
          <th scope="row">Steps</th>
          {LEVELS.map((l) => <td key={l.key} aria-current={l === mine || undefined}>{l.steps}</td>)}
        </tr>
      </tbody>
    </table>
  );
}

function rarity(s: NonNullable<Stop>, today: boolean): string {
  if (s.basis === "mixed" && s.players)
    return `About ${s.inHundred} in 100 say this, going by ${s.players.total} players and our own guess.`;
  const guess = `We guess ${s.inHundred} in 100 people would say it.`;
  return s.players ? `${guess} ${today ? "So far, " : ""}${s.players.same} of ${s.players.total} players did.` : guess;
}

export default function Game({ which }: { which: string | null }) {
  const practice = which !== null;
  const [walk, setWalk] = useState<Walk | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [view, setView] = useState<"intro" | "ask" | "told" | "end">("intro");
  const [text, setText] = useState("");
  const [note, setNote] = useState<string | null>(null);
  const [close, setClose] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /** Why the last stop has no answer. A skip can be taken back. */
  const [blank, setBlank] = useState<{ skipped: true } | { examples: string[] } | null>(null);
  const [help, setHelp] = useState(false);
  const [reveal, setReveal] = useState<Reveal | null>(null);
  const [shared, setShared] = useState<string | null>(null);
  const [skew, setSkew] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const next = useRef<HTMLButtonElement>(null);
  useViewport();

  const start = useCallback(() => {
    setFailed(null);
    fetch(`/api/walk${which ? `?n=${which}` : ""}`, { cache: "no-store" })
      .then(async (r) => (r.ok ? r.json() : Promise.reject(new Error((await r.json()).error))))
      .then((w: Walk) => {
        const id = saveId(w.n, practice);
        const saved = load().walks[id];
        // The warm-up starts fresh every time. A finished practice walk can be redone.
        const p: Progress =
          saved && w.n !== "warmup" && !(practice && finished(saved))
            ? saved
            : { day: w.day, daily: !practice, stops: [] };
        setSkew(w.now - Date.now());
        setWalk(w);
        setProgress(p);
        setText("");
        setNote(null);
        setClose(null);
        setView(finished(p) ? "end" : p.stops.length || practice ? "ask" : "intro");
      })
      .catch((e: Error) => setFailed(/isn't out/.test(e.message) ? e.message : "Couldn’t load the walk. Check your connection."));
  }, [which, practice]);
  useEffect(start, [start]);

  useEffect(() => {
    if (view !== "end" || !walk || reveal) return;
    fetch(`/api/reveal?n=${walk.n}`).then((r) => (r.ok ? r.json() : null)).then((r) => r && setReveal(r.prompts)).catch(() => {});
  }, [view, walk, reveal]);
  useEffect(() => {
    if (view === "ask") input.current?.focus({ preventScroll: true });
    if (view === "told") next.current?.focus({ preventScroll: true });
    if (view === "end") window.scrollTo(0, 0);
  }, [view]);

  if (failed)
    return (
      <main className="page">
        <h1>No luck.</h1>
        <p role="alert">{failed}</p>
        {/isn't out/.test(failed) ? <Link className="button" href="/">Today’s walk</Link> : <button className="button" onClick={start}>Try again</button>}
      </main>
    );
  const stops = progress?.stops ?? [];
  const steps = total(stops);
  // While an answer is on screen it is already in stops, so the question is the one before.
  const stop = view === "told" ? stops.length - 1 : stops.length;
  const last = stops.at(-1);

  function save(p: Progress) {
    setProgress(p);
    if (walk!.n !== "warmup") keep(saveId(walk!.n, practice), p);
  }
  function settle(s: Stop, why: typeof blank = null, p: Partial<Progress> = {}) {
    setBlank(why);
    save({ ...progress!, stops: [...stops, s], ...p });
    setText("");
    setNote(null);
    setClose(null);
    setView("told");
  }

  function unskip() {
    if (!blank || !("skipped" in blank)) return;
    save({ ...progress!, stops: stops.slice(0, -1) });
    setBlank(null);
    setView("ask");
  }

  async function answer(guess: string) {
    if (busy || !guess.trim()) return;
    setBusy(true);
    setNote(null);
    const after = refuse(progress!, stop, guess.trim());
    if (!after) {
      setNote(`You already tried “${guess.trim()}”. That didn’t use a try.`);
      setBusy(false);
      input.current?.select();
      return;
    }
    const left = TRIES - refusedAt(after, stop).length; // if this one is refused
    const lastTry = left <= 0;
    try {
      const res = await fetch("/api/answer", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ n: walk!.n, stop, text: guess, used: stops.flatMap((s) => (s ? [s.name] : [])), last: lastTry }),
      });
      if (!res.ok) {
        setNote((await res.json().catch(() => null))?.error ?? "Something went wrong. That didn’t use a try.");
        return;
      }
      const r: Reply = await res.json();
      setClose(null);
      if (r.result === "hit") {
        const { result: _, ...s } = r;
        settle(s);
      } else if (r.result === "close") setClose(r.name);
      else if (r.result === "again") setNote(`You already used ${r.name} today. That didn’t use a try.`);
      else if (r.result === "vague") setNote("That fits more than one answer. Add a word. That didn’t use a try.");
      else if (r.result === "number") setNote("This one needs a number. That didn’t use a try.");
      else {
        if (lastTry) settle(null, { examples: r.examples ?? [] }, { refused: after.refused });
        else {
          save(after);
          setNote(`“${guess.trim()}” isn’t on our list. ${left === 1 ? "One try" : `${left} tries`} left.`);
          input.current?.select();
        }
      }
    } catch {
      setNote("Couldn’t reach the game. Check your connection. That didn’t use a try.");
    } finally {
      setBusy(false);
      if (document.activeElement === document.body) input.current?.focus({ preventScroll: true });
    }
  }

  async function share() {
    const said = shareText({
      n: walk!.n,
      stops: stops.map((s) => s?.steps ?? 0),
      practice,
      url: window.location.origin,
    });
    if (navigator.share && matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ text: said });
        return;
      } catch (e) {
        if ((e as Error).name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(said);
      setShared("Copied. Paste it in the group chat.");
    } catch {
      setShared(said);
    }
  }

  const days = view === "end" || view === "intro" ? streak(dailyDays(load()), walk?.todayDay ?? "2000-01-01") : 0;

  return (
    <main className={`game ${view}`}>
      {process.env.NODE_ENV === "development" && walk?.placeholder && <p className="banner">Test version. These questions are placeholders.</p>}
      <Scene steps={steps} />
      {view === "intro" && (
        <>
          <header className="title"><Wordmark /></header>
          <section className="panel">
            <p className="lead">Four questions about Western and London. The rarer your answer, the further {GAME.goose} the goose walks.</p>
            <button className="button" disabled={!walk} onClick={() => setView("ask")}>
              {walk ? "Start walking" : "Waking the goose"}
            </button>
            <p className="links">
              <button className="link" onClick={() => setHelp(true)}>How it works</button>
              <Link className="link" href="/practice">Practice</Link>
              {days > 0 && <span>{days}-day streak</span>}
            </p>
            <p className="fine">Not affiliated with Western University or Krillion.</p>
          </section>
        </>
      )}

      {walk && (view === "ask" || view === "told") && (
        <section className="panel">
          <p className="where">
            <span>Question {stop + 1} of {STOPS} · {steps}/{MAX_STEPS} steps{practice && (walk.n === "warmup" ? " · Warm-up" : ` · No. ${walk.n}`)}</span>
            <button className="link" onClick={() => setHelp(true)}>How it works</button>
          </p>
          <h2>{walk.prompts[stop].ask}</h2>
          {view === "ask" ? (
            <>
              {walk.prompts[stop].hint && <p className="hint">{walk.prompts[stop].hint}</p>}
              <div aria-live="polite">
                {note && <p className="note">{note}</p>}
              </div>
              {close ? (
                <div className="close" role="group" aria-labelledby="mean">
                  <p id="mean">Did you mean <b>{close}</b>?</p>
                  <button className="button" autoFocus disabled={busy} onClick={() => answer(close)}>Yes</button>
                  <button className="button plain" onClick={() => { setClose(null); setTimeout(() => input.current?.select()); }}>No</button>
                </div>
              ) : (
                <form onSubmit={(e) => { e.preventDefault(); answer(text); }}>
                  <input
                    ref={input}
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    maxLength={MAX_ANSWER_LENGTH}
                    aria-label="Your answer"
                    placeholder={walk.prompts[stop].numeric ? "A number" : "Go for the odd one"}
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    enterKeyHint="go"
                    inputMode={walk.prompts[stop].numeric ? "numeric" : "text"}
                  />
                  <button className="button" disabled={busy || !text.trim()}>Go</button>
                </form>
              )}
              {!close && <button className="link skip" disabled={busy} onClick={() => settle(null, { skipped: true })}>Skip for 0 steps</button>}
            </>
          ) : (
            <div aria-live="polite">
              {last ? (
                <>
                  <p className="result"><b>+{last.steps}</b> <span>of {STEPS_PER_STOP}. {last.route}.</span></p>
                  <p className="said"><strong>{last.name}.</strong> {rarity(last, walk.today)}</p>
                  <Ladder steps={last.steps} />
                </>
              ) : (
                <>
                  <p className="result"><b>+0</b> <span>of {STEPS_PER_STOP}. {GAME.goose} stayed put.</span></p>
                  {blank && "examples" in blank && blank.examples.length > 1 && (
                    <p className="said">You could have said <strong>{blank.examples[0]}</strong>. Hardly anyone would say <strong>{blank.examples[1]}</strong>.</p>
                  )}
                  {blank && "skipped" in blank && (
                    <p className="said">You skipped this one. <button className="link" onClick={unskip}>Go back and answer</button></p>
                  )}
                </>
              )}
              <button ref={next} className="button wide" onClick={() => setView(finished(progress!) ? "end" : "ask")}>
                {finished(progress!) ? "See how far you got" : "Keep walking"}
              </button>
            </div>
          )}
        </section>
      )}

      {walk && view === "end" && (
        <section className="panel end">
          <h2 className="made">{steps ? `You got to ${place(steps)}.` : "You’re still at the river."}</h2>
          <p className="score">
            <b>{steps}</b> of {MAX_STEPS} steps
            <span className="bars" aria-hidden="true">{bars(stops.map((s) => s?.steps ?? 0))}</span>
          </p>
          {barelyMoved(steps) && (
            <p className="nudge">
              {GAME.goose} has barely warmed up. {practice ? "Go again?" : "Take him out for another?"}{" "}
              {practice ? (
                <button className="link" onClick={() => { setReveal(null); setShared(null); start(); }}>Try this walk again</button>
              ) : (
                <Link className="link" href="/practice/warmup">Try the warm-up</Link>
              )}
            </p>
          )}
          {practice ? (
            <Link className="button wide" href="/practice">Pick another walk</Link>
          ) : (
            <button className="button wide" onClick={share}>Share</button>
          )}
          {shared && <p className="note pre" role="status">{shared}</p>}
          <p className="links">
            {practice ? (
              <><button className="link" onClick={share}>Share</button><Link className="link" href="/">Today’s walk</Link></>
            ) : (
              <>
                <span><Countdown until={walk.next} skew={skew} onZero={() => { setReveal(null); setShared(null); start(); }} /></span>
                {days > 0 && <span>{days}-day streak</span>}
                <Link className="link" href="/practice">Practice</Link>
              </>
            )}
          </p>
          <ol className="recap">
            {walk.prompts.map((p, i) => (
              <li key={p.ask}>
                <p>{p.ask}</p>
                <p className="yours"><b>{stops[i]?.name ?? (refusedAt(progress, i).length ? "Not on our list" : "Skipped")}</b><span>+{stops[i]?.steps ?? 0}</span></p>
                {!stops[i] && refusedAt(progress, i).length > 0 && (
                  <p className="fine">You tried {refusedAt(progress, i).map((g) => `“${g}”`).join(", ")}.</p>
                )}
                {reveal?.[i] && (
                  <p className="fine">
                    Rare ones: {reveal[i].rarest.filter((r) => r !== stops[i]?.name).slice(0, 3).join("; ")}.{" "}
                    {reveal[i].source.map((s, j) => (
                      <span key={s}>{j > 0 && ", "}<a href={s} target="_blank" rel="noreferrer">{j ? `source ${j + 1}` : "Source"}</a></span>
                    ))}
                  </p>
                )}
              </li>
            ))}
          </ol>
          <p className="links"><button className="link" onClick={() => setHelp(true)}>How it works</button></p>
          {walk.rerun && <p className="fine">You’ve seen this one before. We ran out of new questions and started over.</p>}
          <p className="fine">Not affiliated with Western University or Krillion.</p>
        </section>
      )}
      <Help open={help} close={() => setHelp(false)} />
    </main>
  );
}
