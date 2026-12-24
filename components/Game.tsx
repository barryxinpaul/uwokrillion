"use client";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { GAME, MAX_ANSWER_LENGTH, MAX_STEPS, STOPS, TRIES } from "@/lib/config";
import { streak } from "@/lib/day";
import type { Reply } from "@/lib/game";
import { dailyDays, finished, keep, load, saveId, total, type Progress, type Stop } from "@/lib/save";
import { place } from "@/lib/scoring";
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
  prompts: { ask: string; hint?: string }[];
  now: number;
  next: number;
};
type Reveal = { total: number; rarest: string[]; source: string }[];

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

function rarity(s: NonNullable<Stop>, today: boolean): string {
  if (s.basis === "mixed" && s.players)
    return `About ${s.inHundred} in 100 say this, going by ${s.players.total} players and our own guess.`;
  const guess = `Our guess: ${s.inHundred} in 100 people would say this.`;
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
            : { day: w.day, daily: !practice, stops: [], missed: 0 };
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
  function settle(s: Stop) {
    save({ ...progress!, stops: [...stops, s], missed: 0 });
    setText("");
    setNote(null);
    setClose(null);
    setView("told");
  }

  async function answer(guess: string) {
    if (busy || !guess.trim()) return;
    setBusy(true);
    setNote(null);
    try {
      const res = await fetch("/api/answer", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ n: walk!.n, stop, text: guess, used: stops.flatMap((s) => (s ? [s.name] : [])) }),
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
      else {
        const missed = progress!.missed + 1;
        if (missed >= TRIES) settle(null);
        else {
          save({ ...progress!, missed });
          setNote(`“${guess.trim()}” isn’t on my list. ${TRIES - missed === 1 ? "One try" : `${TRIES - missed} tries`} left.`);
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
      {walk?.placeholder && <p className="banner">Test version. These questions are placeholders.</p>}
      <Scene steps={steps} />
      {view === "intro" && (
        <>
          <header className="title"><Wordmark /></header>
          <section className="panel">
            <p className="lead">Four questions about Western. The rarer your answer, the further {GAME.goose} the goose walks.</p>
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
            <span>Question {stop + 1} of {STOPS}{practice && (walk.n === "warmup" ? ", warm-up" : `, practice no. ${walk.n}`)}</span>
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
                    placeholder="Go for the odd one"
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    enterKeyHint="go"
                  />
                  <button className="button" disabled={busy || !text.trim()}>Go</button>
                </form>
              )}
              {!close && <button className="link skip" disabled={busy} onClick={() => settle(null)}>Skip for 0 steps</button>}
            </>
          ) : (
            <div aria-live="polite">
              {last ? (
                <>
                  <p className="result"><b>+{last.steps}</b> <span>{last.route}</span></p>
                  <p className="said"><strong>{last.name}.</strong> {rarity(last, walk.today)}</p>
                </>
              ) : (
                <>
                  <p className="result"><b>+0</b> <span>Stood still</span></p>
                  <p className="said">{GAME.goose} waited here. On to the next one.</p>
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
                <p className="yours"><b>{stops[i]?.name ?? "No answer"}</b><span>+{stops[i]?.steps ?? 0}</span></p>
                {reveal?.[i] && (
                  <p className="fine">
                    Rare ones: {reveal[i].rarest.filter((r) => r !== stops[i]?.name).slice(0, 3).join("; ")}.{" "}
                    <a href={reveal[i].source} target="_blank" rel="noreferrer">Source</a>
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
