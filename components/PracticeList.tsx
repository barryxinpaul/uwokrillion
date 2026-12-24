"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { MAX_STEPS } from "@/lib/config";
import { walkDay } from "@/lib/day";
import { finished, load, saveId, total } from "@/lib/save";

type Row = { n: number; label: string; score: number | null };

export default function PracticeList() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    fetch("/api/walk")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((w: { todayNumber: number; walkCount: number }) => {
        const saved = load().walks;
        const list: Row[] = [];
        // Reruns repeat the same questions, so the list only goes back one full set.
        for (let n = w.todayNumber - 1; n >= Math.max(1, w.todayNumber - w.walkCount + 1); n--) {
          const p = [saved[saveId(n, false)], saved[saveId(n, true)]].find(finished);
          const label = new Date(`${walkDay(n)}T12:00:00Z`).toLocaleDateString("en-CA", {
            weekday: "short", month: "short", day: "numeric", timeZone: "UTC",
          });
          list.push({ n, label, score: p ? total(p.stops) : null });
        }
        setRows(list);
      })
      .catch(() => setFailed(true));
  }, []);
  return (
    <main className="page">
      <Link className="quiet" href="/">Today’s walk</Link>
      <h1>Practice</h1>
      <p>Walk a day you missed. These don’t touch your streak.</p>
      <ul className="walks">
        <li><Link href="/practice/warmup"><b>Warm-up</b><span>Four easy-going questions</span></Link></li>
        {rows?.map((r) => (
          <li key={r.n}>
            <Link href={`/practice/${r.n}`}>
              <b>No. {r.n}</b><span>{r.label}</span>
              {r.score !== null && <em>{r.score}/{MAX_STEPS}</em>}
            </Link>
          </li>
        ))}
      </ul>
      {failed && <p role="alert">Couldn’t load past walks. Check your connection and refresh.</p>}
    </main>
  );
}
