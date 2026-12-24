// Reads questions/*.yaml, checks them, and writes lib/generated/walks.json.
//   npm run check            check only
//   npm run questions        check and build
//   npm run questions:pack   print the QUESTIONS_GZ value for Vercel
// Set QUESTIONS_DIR to read another folder, e.g. QUESTIONS_DIR=questions/private
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { gzipSync } from "node:zlib";
import { parse } from "yaml";
import { checkWalk, type Walk } from "../lib/questions.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const dir = join(root, process.env.QUESTIONS_DIR ?? "questions");
const pack = process.argv.includes("--pack");
const out = pack ? console.error : console.log;

const errors: string[] = [];
const warnings: string[] = [];
const walks: Walk[] = [];
let warmup: Walk | null = null;

const files = readdirSync(dir).filter((f) => f.endsWith(".yaml")).sort();
const numbered = files.filter((f) => /^walk-\d{2,3}\.yaml$/.test(f));
for (const f of files)
  if (f !== "warmup.yaml" && !numbered.includes(f)) errors.push(`${f}: name it walk-01.yaml, walk-02.yaml and so on`);
numbered.forEach((f, i) => {
  if (Number(f.match(/\d+/)![0]) !== i + 1) errors.push(`${f}: expected walk number ${i + 1} here. There's a gap`);
});
if (!files.includes("warmup.yaml")) errors.push("warmup.yaml is missing");
if (!numbered.length) errors.push("there are no walk files");

for (const f of files) {
  let raw: unknown;
  try {
    raw = parse(readFileSync(join(dir, f), "utf8"));
  } catch (e) {
    errors.push(`${f}: can't read it. ${(e as Error).message.split("\n")[0]}`);
    continue;
  }
  const r = checkWalk(f, raw);
  errors.push(...r.errors);
  warnings.push(...r.warnings);
  if (!r.walk) continue;
  if (f === "warmup.yaml") warmup = r.walk;
  else walks.push(r.walk);
}

for (const w of warnings) out(`note   ${w}`);
if (errors.length) {
  for (const e of errors) console.error(`fix    ${e}`);
  console.error(`\n${errors.length} thing${errors.length === 1 ? "" : "s"} to fix. Nothing was built.`);
  process.exit(1);
}
const placeholders = walks.filter((w) => w.placeholder).length;
out(`${walks.length} walks and the warm-up are fine. ${placeholders} still marked placeholder.`);

const json = JSON.stringify({ walks, warmup });
if (pack) {
  const value = gzipSync(json, { level: 9 }).toString("base64");
  out(`QUESTIONS_GZ is ${(value.length / 1024).toFixed(1)} KB. Vercel allows 64 KB for all variables together.`);
  process.stdout.write(value + "\n");
} else if (!process.argv.includes("--check")) {
  const target = join(root, "lib", "generated");
  mkdirSync(target, { recursive: true });
  writeFileSync(join(target, "walks.json"), json);
}
