"use client";
// Our own drawing. A made-up, simplified hill and tower: no crest, logo or real sign.
import { useEffect, useRef, useState } from "react";
import { MAX_STEPS } from "@/lib/config";

const PATH =
  "M 96 716 C 120 690 150 664 178 640 C 236 596 470 612 462 556 C 454 502 150 540 122 474 C 98 412 400 446 412 380 C 420 336 300 340 300 270";
const DOOR = 330; // steps that bring you to the door
const TOP = 380;

function Goose({ walking }: { walking: boolean }) {
  return (
    <g className={walking ? "goose walking" : "goose"}>
      <ellipse cx="0" cy="1" rx="22" ry="3.5" fill="#1f1b24" opacity=".14" />
      <g stroke="#1f1b24" strokeWidth="3" strokeLinecap="round" fill="none">
        <path className="leg a" d="M-4 -10V0H2" />
        <path className="leg b" d="M4 -10V0H10" />
      </g>
      <g className="gbody">
        <path d="M-32 -26C-24 -34 -8 -37 6 -33C18 -30 20 -18 12 -12C2 -5 -16 -8 -23 -16Z" fill="#8f7f6a" />
        <path d="M-20 -24C-10 -30 2 -28 6 -20C-2 -13 -14 -14 -20 -24Z" fill="#74665a" />
        <path d="M-32 -26L-23 -16L-19 -23Z" fill="#fff" />
        <path d="M6 -25C10 -36 7 -46 9 -55C11 -64 24 -65 26 -56C27 -50 21 -48 19 -42C17 -35 19 -28 17 -21Z" fill="#1f1b24" />
        <path d="M25 -59L37 -54L25 -52Z" fill="#1f1b24" />
        <path d="M11 -53C14 -47 20 -48 21 -53C19 -58 13 -58 11 -53Z" fill="#fff" />
        <circle cx="21" cy="-58.5" r="1.5" fill="#fff" />
        <path d="M6 -35C11 -31 17 -31 20 -35L20 -28C15 -25 9 -25 5 -29Z" fill="#5a2e8c" />
        <path className="scarf" d="M7 -31C-2 -32 -8 -28 -15 -31L-14 -24C-7 -22 -1 -26 7 -25Z" fill="#5a2e8c" />
      </g>
    </g>
  );
}

const Tree = ({ x, y, s = 1, bare = false }: { x: number; y: number; s?: number; bare?: boolean }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {bare ? (
      <path d="M0 0V-44M0 -18L-13 -34M0 -24L12 -40M0 -34L-8 -50M0 -40L6 -54" stroke="#6f6757" strokeWidth="3" strokeLinecap="round" fill="none" />
    ) : (
      <>
        <path d="M0 0V-26" stroke="#6f6757" strokeWidth="4" strokeLinecap="round" />
        <path d="M0 -74C16 -58 23 -42 19 -28C15 -17 -15 -17 -19 -28C-23 -42 -16 -58 0 -74Z" fill="#8c9a7c" />
      </>
    )}
  </g>
);

const Window = ({ x, y, w = 9, h = 18, lit = false }: { x: number; y: number; w?: number; h?: number; lit?: boolean }) => (
  <path d={`M${x} ${y + h}V${y + 5}Q${x + w / 2} ${y - 5} ${x + w} ${y + 5}V${y + h}Z`} fill={lit ? "#5a2e8c" : "#6d6151"} />
);

function College({ open }: { open: boolean }) {
  return (
    <g>
      {/* wings */}
      <path d="M112 270V206L128 192H472L488 206V270Z" fill="#d5c6ac" />
      <path d="M112 206L128 192H472L488 206Z" fill="#a89a83" />
      {[130, 154, 178, 202, 226, 366, 390, 414, 438, 462].map((x) => (
        <Window key={x} x={x - 4} y={222} h={24} />
      ))}
      <path d="M112 262H488V270H112Z" fill="#bcac91" />
      {/* tower */}
      <path d="M254 270V74H346V270Z" fill="#e4d8c1" />
      <path d="M330 270V74H346V270Z" fill="#cfc0a5" />
      <path d="M248 270V96H258V270ZM342 270V96H352V270Z" fill="#c4b498" />
      <path d="M248 78H352V70H344V62H334V70H320V62H308V70H292V62H280V70H266V62H256V70H248Z" fill="#c4b498" />
      <path d="M248 96V60L253 46L258 60V96ZM342 96V60L347 46L352 60V96Z" fill="#a89a83" />
      <Window x={272} y={100} w={20} h={52} lit />
      <Window x={308} y={100} w={20} h={52} lit />
      <path d="M254 164H346V169H254Z" fill="#c4b498" />
      <Window x={276} y={184} w={12} h={26} />
      <Window x={312} y={184} w={12} h={26} />
      {/* door */}
      <path d="M278 270V244Q300 216 322 244V270Z" fill="#a89a83" />
      <path d="M284 270V247Q300 226 316 247V270Z" fill={open ? "#5a2e8c" : "#3a3240"} />
      {/* flag */}
      <path d="M300 62V8" stroke="#6f6757" strokeWidth="3" strokeLinecap="round" />
      <path className="flag" d="M301 10C314 5 324 16 340 10V28C324 34 314 23 301 28Z" fill="#5a2e8c" />
    </g>
  );
}

export default function Scene({ steps, className = "" }: { steps: number; className?: string }) {
  const box = useRef<SVGSVGElement>(null);
  const path = useRef<SVGPathElement>(null);
  const [at, setAt] = useState({ x: 96, y: 716, left: false });
  const [walking, setWalking] = useState(false);
  const [tight, setTight] = useState(false);
  const shown = useRef(0);

  useEffect(() => {
    const el = path.current!;
    const length = el.getTotalLength();
    const from = shown.current;
    const put = (s: number) => {
      shown.current = s;
      const l = Math.min(1, s / DOOR) * length;
      const p = el.getPointAtLength(l);
      const q = el.getPointAtLength(Math.min(length, l + 4));
      const r = el.getPointAtLength(Math.max(0, l - 4));
      setAt({ x: p.x, y: p.y, left: q.x - r.x < -0.5 });
    };
    if (from === steps || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      put(steps);
      return;
    }
    setWalking(true);
    const ms = Math.min(2600, 500 + Math.abs(steps - from) * 14);
    const start = performance.now();
    let frame = requestAnimationFrame(function tick(t) {
      const k = Math.min(1, Math.max(0, (t - start) / ms));
      put(from + (steps - from) * (k < 0.5 ? 2 * k * k : 1 - (2 - 2 * k) ** 2 / 2));
      if (k < 1) frame = requestAnimationFrame(tick);
      else setWalking(false);
    });
    return () => {
      cancelAnimationFrame(frame);
      setWalking(false);
    };
  }, [steps]);

  // With a phone keyboard open there's only a strip left, so look closely at Gus.
  useEffect(() => {
    const watch = new ResizeObserver(([e]) => setTight(e.contentRect.height < 230));
    watch.observe(box.current!);
    return () => watch.disconnect();
  }, []);

  const onTop = steps >= TOP && !walking;
  const x = onTop ? 300 : at.x;
  const y = onTop ? 62 : at.y;
  const size = 0.72 + 0.5 * ((y - 270) / 446);
  const scale = onTop ? 0.62 : size;
  return (
    <svg
      ref={box}
      className={`scene ${className}`}
      viewBox={tight ? `${x - 150} ${y - 92} 300 128` : "0 0 600 726"}
      role="img"
      aria-label={`Gus the goose is ${steps} of ${MAX_STEPS} steps up the path to University College.`}
    >
      <circle cx="486" cy="86" r="34" fill="#fbf8f1" />
      <path d="M-3000 300C-1500 250 -600 262 -200 250C40 240 100 262 300 262C520 262 640 226 900 244C1500 270 2400 230 3600 300V900H-3000Z" fill="#dcdccb" />
      <g opacity=".75">
        <Tree x={-60} y={268} s={0.7} /><Tree x={-22} y={272} s={0.9} /><Tree x={20} y={272} s={0.7} />
        <Tree x={560} y={266} s={0.8} /><Tree x={596} y={262} s={0.65} /><Tree x={660} y={264} s={0.9} />
        <Tree x={-190} y={272} s={0.8} bare /><Tree x={-320} y={278} s={0.9} /><Tree x={-360} y={280} s={0.7} />
        <Tree x={-520} y={284} s={0.9} bare /><Tree x={-640} y={286} s={1} /><Tree x={900} y={266} s={1} />
      </g>
      <College open={steps >= DOOR} />
      <path d="M-3000 640C-1200 520 -400 470 -120 372C0 300 120 268 300 268C480 268 600 300 740 372C1000 470 1800 520 3600 640V900H-3000Z" fill="#c3c9ae" />
      <path d="M-3000 700C-1000 640 -300 560 0 520C200 494 420 510 620 470C900 440 1800 600 3600 660V900H-3000Z" fill="#b6bd9f" />
      {/* river */}
      <path d="M-3000 660C-900 640 -200 650 160 652C420 654 1200 640 3600 668V716C1200 690 420 700 160 698C-200 696 -900 690 -3000 712Z" fill="#c9d3d3" />
      <g stroke="#f3efe6" strokeWidth="2.5" strokeLinecap="round" opacity=".9">
        <path d="M-40 668H-4M-300 672H-250M300 676H340M420 668H440M560 680H610M-130 684H-104M720 670H770M-520 676H-470" />
      </g>
      <path d="M-3000 712C-900 690 -200 696 160 698C420 700 1200 690 3600 716V4000H-3000Z" fill="#a9b190" />
      {/* the way up */}
      <path d={PATH} fill="none" stroke="#a3ab8b" strokeWidth="27" strokeLinecap="round" />
      <path ref={path} d={PATH} fill="none" stroke="#f3ecdc" strokeWidth="21" strokeLinecap="round" />
      {/* bridge */}
      <g>
        <path d="M92 704C112 672 146 640 184 624" fill="none" stroke="#a89a83" strokeWidth="6" strokeLinecap="round" />
        <path d="M126 726C144 700 166 676 204 656" fill="none" stroke="#a89a83" strokeWidth="6" strokeLinecap="round" />
        <path d="M100 694V680M126 664V650M156 640V626M136 712V698M162 684V670M190 664V650" stroke="#8b7e69" strokeWidth="4" strokeLinecap="round" />
      </g>
      {/* bench */}
      <g stroke="#7c5f45" strokeWidth="4" strokeLinecap="round">
        <path d="M52 452H92M52 440H92M58 452V464M86 452V464" />
      </g>
      <Tree x={40} y={600} s={1.15} /><Tree x={300} y={586} s={0.85} bare /><Tree x={540} y={624} s={1.3} />
      <Tree x={330} y={486} s={0.7} /><Tree x={516} y={452} s={1} /><Tree x={20} y={380} s={0.85} bare />
      <Tree x={210} y={400} s={0.8} /><Tree x={480} y={336} s={0.75} /><Tree x={130} y={326} s={0.7} />
      <Tree x={-90} y={560} s={1.3} /><Tree x={-170} y={470} s={1} bare /><Tree x={-260} y={600} s={1.4} />
      <Tree x={690} y={560} s={1.2} bare /><Tree x={760} y={470} s={1} /><Tree x={-420} y={590} s={1.2} bare />
      <Tree x={-560} y={620} s={1.4} /><Tree x={860} y={600} s={1.4} />
      <g transform={`translate(${x} ${y}) scale(${at.left && !onTop ? -scale : scale} ${scale})`}>
        <Goose walking={walking} />
      </g>
    </svg>
  );
}
