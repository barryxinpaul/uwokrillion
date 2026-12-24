export type Answer = { id: string; name: string; guess: number; also: string[] };
export type Prompt = {
  id: string;
  ask: string;
  hint?: string;
  source: string[];
  checked: string;
  ignore: string[];
  lastNames: boolean;
  answers: Answer[];
};

export type Match =
  | { kind: "hit"; answer: Answer }
  | { kind: "close"; answer: Answer } // a likely typo: ask before counting it
  | { kind: "vague" } // fits more than one answer
  | { kind: "miss" };

/** Lower case, no accents, no punctuation, "&" as "and", no leading "the". */
export function normalize(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/['’‘`.]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .replace(/^the (?=.)/, "")
    .replace(/\bsaint\b/g, "st");
}

/** Short forms students type. Used on the guess only, after it fails as typed. */
const SHORT: Record<string, string> = {
  sci: "science", hum: "humanities", ldn: "london", eng: "engineering", grad: "graduate", stangs: "mustangs",
  bldg: "building", lib: "library", uni: "university", rez: "residence", soc: "social", med: "medical", phys: "physics",
};
const spellOut = (key: string) => key.split(" ").map((w) => SHORT[w] ?? w).join(" ");

const squash = (s: string) => s.replace(/ /g, "");

function without(key: string, ignore: Set<string>): string {
  const kept = key.split(" ").filter((w) => !ignore.has(w));
  return kept.length ? kept.join(" ") : key;
}

const SUFFIX = new Set(["jr", "sr", "ii", "iii"]);

/**
 * Typing "Smith" at every question about people would land one sooner or later,
 * and as a rare answer. For these, a first name is needed too.
 */
const COMMON = new Set(
  ("smith brown lee wilson martin roy tremblay johnson williams jones taylor anderson clark campbell macdonald " +
    "thompson young king scott wright walker white hall james john david michael stuart mark kerr russell simpson " +
    "miller davis moore jackson harris lewis allen baker green adams nelson hill mitchell roberts carter phillips " +
    "evans turner parker edwards collins stewart morris murphy cook rogers morgan cooper reid bailey bell kelly " +
    "howard ward cox peterson gray grey watson brooks bennett wood ross graham ferguson murray hamilton wells ford " +
    "marshall wallace matthews peters newman").split(" "),
);

export type Index = {
  exact: Map<string, Set<Answer>>; // full names and nicknames
  loose: Map<string, Set<Answer>>; // with "hall" and the like dropped, and last names
  ignore: Set<string>;
  common: Set<string>; // last names too common to count alone
};

export function buildIndex(prompt: Prompt): Index {
  const ignore = new Set(prompt.ignore.map(normalize));
  const exact: Index["exact"] = new Map();
  const loose: Index["loose"] = new Map();
  const common = new Set<string>();
  const add = (map: Index["exact"], key: string, a: Answer) => {
    const k = squash(key);
    if (!k) return;
    if (!map.has(k)) map.set(k, new Set());
    map.get(k)!.add(a);
  };
  for (const a of prompt.answers) {
    for (const name of [a.name, ...a.also]) {
      const key = normalize(name);
      add(exact, key, a);
      add(loose, without(key, ignore), a);
    }
    if (prompt.lastNames) {
      const words = normalize(a.name).split(" ").filter((w) => !SUFFIX.has(w));
      if (words.length > 1) {
        const last = words.at(-1)!;
        add(loose, last, a);
        if (COMMON.has(last)) common.add(last);
      }
    }
  }
  return { exact, loose, ignore, common };
}

/** Edits to turn a into b, counting a swap of two neighbours as one. Stops past max. */
export function distance(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev2: number[] = [];
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      let v = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        v = Math.min(v, prev2[j - 2] + 1);
      row.push(v);
    }
    if (Math.min(...row) > max) return max + 1;
    prev2 = prev;
    prev = row;
  }
  return prev[b.length];
}

/** Short words get almost no typo help. That is what keeps "James" from scoring. */
const allowed = (length: number) => (length >= 9 ? 2 : length >= 6 ? 1 : 0);

/** Two neighbouring letters the wrong way round, and nothing else: "spoek" for "spoke". */
function swapped(a: string, b: string): boolean {
  if (a.length !== b.length || a === b) return false;
  const i = [...a].findIndex((c, j) => c !== b[j]);
  return a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2);
}

/** How far a typo is from an answer, or null if it's too far to ask about. */
function typo(key: string, candidate: string): number | null {
  if (key.length >= 5 && swapped(key, candidate)) return 1;
  // A first letter you can't hear: "nights" for "knights".
  if (key.length >= 6 && /^[kgwph]/.test(candidate) && candidate.slice(1) === key) return 1;
  const max = Math.min(allowed(key.length), allowed(candidate.length));
  if (!max || candidate[0] !== key[0]) return null;
  const d = distance(key, candidate, max);
  return d <= max ? d : null;
}

export function match(index: Index, text: string): Match {
  const full = normalize(text);
  if (!full) return { kind: "miss" };
  const long = spellOut(full);
  const keys: [Index["exact"], string][] = [
    [index.exact, squash(full)],
    [index.loose, squash(without(full, index.ignore))],
    [index.exact, squash(long)],
    [index.loose, squash(without(long, index.ignore))],
  ];
  // "27a" is route 27.
  const branch = full.match(/(\d+) ?[a-z]$/);
  if (branch) keys.push([index.exact, branch[1]]);
  for (const [map, key] of keys) {
    const found = map.get(key);
    if (found && map === index.loose && index.common.has(key)) return { kind: "vague" };
    if (found?.size === 1) return { kind: "hit", answer: [...found][0] };
    if (found) return { kind: "vague" };
  }

  let best = 3;
  let near = new Set<Answer>();
  for (const [map, key] of keys) {
    if (/\d/.test(key)) continue; // years and route numbers are right or wrong
    for (const [candidate, answers] of map) {
      const d = typo(key, candidate);
      if (d === null || d > best) continue;
      if (d < best) near = new Set();
      best = d;
      for (const a of answers) near.add(a);
    }
  }
  if (near.size === 1) return { kind: "close", answer: [...near][0] };
  return near.size ? { kind: "vague" } : { kind: "miss" };
}
