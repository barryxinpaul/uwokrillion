import { STOPS } from "./config.ts";
import { buildIndex, normalize, type Answer, type Prompt } from "./match.ts";
import { GUESSES, type Guess } from "./scoring.ts";

export type Walk = { file: string; placeholder: boolean; prompts: Prompt[] };
export type Checked = { walk: Walk | null; errors: string[]; warnings: string[] };

export const MIN_ANSWERS = 5;

export const slug = (s: string) => normalize(s).replace(/ /g, "-").slice(0, 60);

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

const WALK_KEYS = ["placeholder", "questions"];
const PROMPT_KEYS = ["ask", "hint", "source", "checked", "ignore", "last_names", "answers"];

/** Turns one parsed questions file into a walk, collecting every problem it finds. */
export function checkWalk(file: string, raw: unknown): Checked {
  const errors: string[] = [];
  const warnings: string[] = [];
  const bad = (msg: string) => void errors.push(`${file}: ${msg}`);
  if (!isObject(raw)) {
    bad("the file is empty or isn't laid out like the others");
    return { walk: null, errors, warnings };
  }
  for (const k of Object.keys(raw)) if (!WALK_KEYS.includes(k)) bad(`don't know what "${k}" is`);
  if (raw.placeholder !== undefined && typeof raw.placeholder !== "boolean")
    bad("placeholder must be true or false");
  const list = Array.isArray(raw.questions) ? raw.questions : [];
  if (list.length !== STOPS) bad(`needs exactly ${STOPS} questions, found ${list.length}`);

  const prompts: Prompt[] = [];
  list.forEach((q: unknown, i: number) => {
    const where = `question ${i + 1}`;
    if (!isObject(q)) return bad(`${where} is empty`);
    for (const k of Object.keys(q))
      if (!PROMPT_KEYS.includes(k)) bad(`${where}: don't know what "${k}" is`);
    const text = (k: string) => (typeof q[k] === "string" ? (q[k] as string).trim() : "");
    const ask = text("ask");
    if (!ask) bad(`${where}: "ask" is missing`);
    else if (ask.length > 90) warnings.push(`${file}: ${where} is ${ask.length} characters. Under 90 fits a phone`);
    const source = (Array.isArray(q.source) ? q.source : [q.source ?? ""]).map((s) => String(s).trim());
    if (!source.length || source.some((s) => !/^https?:\/\/\S+$/.test(s)))
      bad(`${where}: "source" must be a link, or a list of links`);
    const checked = q.checked === undefined ? "" : String(q.checked);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(checked) || Number.isNaN(Date.parse(checked)))
      bad(`${where}: "checked" must be the date you checked the source, like 2027-01-05`);
    const ignore = q.ignore ?? [];
    if (!Array.isArray(ignore) || ignore.some((w) => typeof w !== "string" || /\s/.test(w.trim())))
      bad(`${where}: "ignore" must be a list of single words`);

    const answers: Answer[] = [];
    if (!isObject(q.answers)) bad(`${where}: "answers" is missing`);
    else
      for (const [level, names] of Object.entries(q.answers)) {
        if (!(level in GUESSES)) {
          bad(`${where}: "${level}" isn't a level. Use ${Object.keys(GUESSES).join(", ")}`);
          continue;
        }
        if (names === null) continue;
        if (!Array.isArray(names)) {
          bad(`${where}: "${level}" must be a list with a dash before each answer`);
          continue;
        }
        for (const line of names) {
          if (typeof line !== "string" && typeof line !== "number") {
            bad(`${where}: can't read an answer under "${level}". Put quotes around it if it has a colon`);
            continue;
          }
          const [name, ...also] = String(line).split("|").map((s) => s.trim());
          if (!name || also.some((a) => !a) || !normalize(name)) {
            bad(`${where}: "${line}" has an empty name or nickname`);
            continue;
          }
          answers.push({ id: slug(name), name, guess: GUESSES[level as Guess], also });
        }
      }
    if (answers.length < MIN_ANSWERS)
      bad(`${where}: needs at least ${MIN_ANSWERS} answers, found ${answers.length}`);

    const prompt: Prompt = {
      id: slug(ask) || `q${i + 1}`,
      ask,
      ...(text("hint") ? { hint: text("hint") } : {}),
      source,
      checked,
      ignore: Array.isArray(ignore) ? ignore.map(String) : [],
      lastNames: q.last_names === true,
      answers,
    };
    const { exact, loose } = buildIndex(prompt);
    for (const [key, owners] of exact)
      if (owners.size > 1)
        bad(`${where}: "${key}" belongs to ${[...owners].map((a) => a.name).join(" and ")}. Give it to one`);
    const seen = new Set<string>();
    for (const a of answers) {
      if (seen.has(a.id)) bad(`${where}: ${a.name} is listed twice`);
      seen.add(a.id);
    }
    for (const [key, owners] of loose)
      if (owners.size > 1 && !exact.has(key))
        warnings.push(
          `${file}: ${where}: "${key}" could be ${[...owners].map((a) => a.name).join(" or ")}. Players will be asked for more`,
        );
    prompts.push(prompt);
  });
  if (new Set(prompts.map((p) => p.id)).size !== prompts.length) bad("two questions are the same");
  return {
    walk: errors.length ? null : { file, placeholder: raw.placeholder === true, prompts },
    errors,
    warnings,
  };
}
