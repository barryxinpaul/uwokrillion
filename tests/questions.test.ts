import assert from "node:assert/strict";
import { execFileSync, spawnSync } from "node:child_process";
import { cpSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";
import { test } from "node:test";
import { checkWalk } from "../lib/questions.ts";

const root = fileURLToPath(new URL("..", import.meta.url));
const question = (over: object = {}) => ({
  ask: `Name a thing ${Math.random()}`,
  source: "https://example.test/list",
  checked: "2027-01-05",
  answers: { everyone: ["One", "Two | 2"], hardly: ["Three", "Four", "Five"] },
  ...over,
});
const walk = (over: object = {}) => ({ questions: [question(over), question(), question(), question()] });
const errors = (raw: unknown) => checkWalk("t.yaml", raw).errors.join("\n");

test("a good file passes and reads nicknames and levels", () => {
  const r = checkWalk("t.yaml", { placeholder: true, ...walk() });
  assert.deepEqual(r.errors, []);
  assert.equal(r.walk!.placeholder, true);
  assert.deepEqual(r.walk!.prompts[0].answers[1], { id: "two", name: "Two", guess: 40, also: ["2"] });
});

test("each mistake gets its own message", () => {
  assert.match(errors(null), /empty/);
  assert.match(errors({ questions: [question()] }), /exactly 4 questions, found 1/);
  assert.match(errors(walk({ ask: "" })), /"ask" is missing/);
  assert.match(errors(walk({ source: "wikipedia" })), /"source" must be a link/);
  assert.match(errors(walk({ source: ["https://a.test", "nope"] })), /"source" must be a link/);
  assert.match(errors(walk({ checked: "yesterday" })), /"checked" must be the date/);
  assert.match(errors(walk({ awnsers: 1 })), /don't know what "awnsers" is/);
  assert.match(errors(walk({ answers: { rare: ["x"] } })), /"rare" isn't a level/);
  assert.match(errors(walk({ answers: { everyone: ["One", "Two"] } })), /at least 5 answers, found 2/);
  assert.match(errors(walk({ answers: { everyone: ["One", "Two", "Three", "Four", { a: 1 }] } })), /quotes around it/);
  assert.match(errors(walk({ answers: { everyone: ["One | ", "Two", "Three", "Four", "Five"] } })), /empty name or nickname/);
});

test("duplicates are caught through nicknames, accents and case", () => {
  assert.match(errors(walk({ answers: { everyone: ["Café One", "cafe one", "a", "b", "c"] } })), /belongs to/);
  assert.match(errors(walk({ answers: { everyone: ["Weldon Library | DBW", "Other | dbw", "a", "b", "c"] } })), /"dbw" belongs to/);
  const same = question();
  assert.match(errors({ questions: [same, same, question(), question()] }), /two questions are the same/);
});

test("the files in this repo pass the real command", () => {
  const out = execFileSync("node", ["scripts/build-questions.ts", "--check"], { cwd: root, encoding: "utf8" });
  assert.match(out, /14 walks and the warm-up are fine\. 14 still marked placeholder/);
});

test("a broken file stops the build, and a packed one unpacks", () => {
  const dir = mkdtempSync(join(tmpdir(), "walks-"));
  try {
    cpSync(join(root, "questions"), dir, { recursive: true });
    const env = { ...process.env, QUESTIONS_DIR: relative(root, dir) };
    const pack = spawnSync("node", ["scripts/build-questions.ts", "--pack"], { cwd: root, env, encoding: "utf8" });
    assert.equal(pack.status, 0, pack.stderr);
    assert.equal(JSON.parse(gunzipSync(Buffer.from(pack.stdout, "base64")).toString()).walks.length, 14);
    writeFileSync(join(dir, "walk-03.yaml"), "questions: [\n");
    rmSync(join(dir, "walk-05.yaml"));
    const bad = spawnSync("node", ["scripts/build-questions.ts", "--check"], { cwd: root, env, encoding: "utf8" });
    assert.equal(bad.status, 1);
    assert.match(bad.stderr, /walk-03\.yaml: can't read it/);
    assert.match(bad.stderr, /There's a gap/);
  } finally {
    rmSync(dir, { recursive: true });
  }
});
