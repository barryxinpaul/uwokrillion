import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { parse } from "yaml";
import { judge } from "../lib/game.ts";
import { buildIndex, distance, match, normalize, type Prompt } from "../lib/match.ts";
import { checkWalk } from "../lib/questions.ts";

const dir = new URL("../questions/", import.meta.url);
const prompts: Prompt[] = readdirSync(dir)
  .filter((f) => f.endsWith(".yaml"))
  .flatMap((f) => checkWalk(f, parse(readFileSync(new URL(f, dir), "utf8"))).walk!.prompts);
const find = (ask: RegExp) => prompts.find((p) => ask.test(p.ask))!;
const says = (p: Prompt, text: string) => {
  const m = match(buildIndex(p), text);
  return "answer" in m ? `${m.kind}: ${m.answer.name}` : m.kind;
};
const building = find(/a building on campus/);
const eat = find(/food or coffee on campus/);

test("normalize drops case, accents, punctuation and a leading the", () => {
  assert.equal(normalize("  The  D.B. Weldon—Library "), "db weldon library");
  assert.equal(normalize("Café Social"), "cafe social");
  assert.equal(normalize("Arts & Humanities"), "arts and humanities");
  assert.equal(normalize("The"), "the");
});

test("nicknames", () => {
  assert.equal(says(building, "ucc"), "hit: University Community Centre");
  assert.equal(says(building, "Weldon"), "hit: D.B. Weldon Library");
  assert.equal(says(building, "the weldon library"), "hit: D.B. Weldon Library");
  assert.equal(says(building, "ivey"), "hit: Richard Ivey Building");
  assert.equal(says(building, "natsci"), "hit: Natural Sciences Centre");
  assert.equal(says(building, "Delaware"), "miss"); // buildings don't drop "hall"
  assert.equal(says(find(/Name a Western residence\./), "delaware"), "hit: Delaware Hall");
});

test("accents and apostrophes can be left out or curly", () => {
  assert.equal(says(eat, "cafe social"), "hit: Café Social");
  assert.equal(says(eat, "Einstein’s"), "hit: Einstein's Café");
  assert.equal(says(find(/U15/), "universite de montreal"), "hit: Université de Montréal");
  assert.equal(says(find(/writer/), "andre narbonne"), "hit: André Narbonne");
});

test("typos ask first and never score by themselves", () => {
  assert.equal(says(building, "wedlon"), "close: D.B. Weldon Library");
  assert.equal(says(building, "middlsex collge"), "close: Middlesex College");
  assert.equal(says(building, "universty comunity centre"), "close: University Community Centre");
});

test("last names work, and shared ones ask for more", () => {
  assert.equal(says(find(/writer/), "munro"), "hit: Alice Munro");
  assert.equal(says(find(/writer/), "alice"), "miss");
  assert.equal(says(find(/chancellor/), "ivey"), "vague");
  assert.equal(says(find(/chancellor/), "Richard M. Ivey"), "hit: Richard M. Ivey");
  assert.equal(says(find(/Hec Crighton/), "marshall"), "vague");
  // A common last name needs a first name, so "Smith" can't be a lucky guess.
  assert.equal(says(find(/business leader/), "smith"), "vague");
  assert.equal(says(find(/business leader/), "ben smith"), "miss");
  assert.equal(says(find(/business leader/), "benjamin smith"), "hit: Benjamin Smith");
});

test("years and route numbers are never corrected", () => {
  const won = find(/won the Vanier/);
  assert.equal(says(won, "1989"), "hit: 1989");
  assert.equal(says(won, "89"), "hit: 1989");
  assert.equal(says(won, "1988"), "miss");
  assert.equal(says(find(/Transit/), "route 102"), "hit: 102");
  assert.equal(says(find(/Transit/), "103"), "miss");
});

test("typing the same nonsense into every question gets nowhere", () => {
  // These were used to get rare answers out of Krillion's autocorrect. See docs/research.md.
  const words = ["james", "earl", "marl", "merle", "sonos", "bonos", "john", "smith", "banana", "asdf", "hello", "test", "the", "a", "hall", "university"];
  for (const p of prompts)
    for (const w of words)
      assert.notEqual(match(buildIndex(p), w).kind, "hit", `"${w}" scored on "${p.ask}"`);
});

test("every listed name and nickname finds its own answer", () => {
  for (const p of prompts) {
    const index = buildIndex(p);
    for (const a of p.answers)
      for (const name of [a.name, ...a.also]) {
        const m = match(index, name);
        assert.ok(m.kind === "hit" && m.answer === a, `${name} in "${p.ask}"`);
      }
  }
});

test("an answer counts once a walk, whatever you call it", () => {
  const used = ["D.B. Weldon Library"];
  assert.deepEqual(judge(building, "weldon", used), { result: "again", name: used[0] });
  assert.deepEqual(judge(building, "DB Weldon", used), { result: "again", name: used[0] });
  assert.equal(judge(building, "ucc", used).result, "hit");
});

test("junk input is a miss, not a crash", () => {
  for (const t of ["", "   ", "🪿🪿", "'; drop table", "x".repeat(5000), "\u0000", "__proto__"])
    assert.equal(judge(building, t, []).result, "miss");
});

test("distance counts a swap as one edit", () => {
  assert.equal(distance("wedlon", "weldon", 2), 1);
  assert.equal(distance("abc", "abc", 2), 0);
  assert.ok(distance("abcdef", "uvwxyz", 2) > 2);
});
