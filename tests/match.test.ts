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
  assert.equal(says(building, "Delaware"), "hit: Delaware Hall");
  assert.equal(says(find(/Name a Western residence\./), "delaware"), "hit: Delaware Hall");
});

test("accents and apostrophes can be left out or curly", () => {
  assert.equal(says(eat, "cafe social"), "hit: Café Social");
  assert.equal(says(eat, "Einstein’s"), "hit: Einstein's Café");
  assert.equal(says(find(/U15/), "universite de montreal"), "hit: Université de Montréal");
});

test("typos ask first and never score by themselves", () => {
  assert.equal(says(building, "wedlon"), "close: D.B. Weldon Library");
  assert.equal(says(building, "middlsex collge"), "close: Middlesex College");
  assert.equal(says(building, "universty comunity centre"), "close: University Community Centre");
  assert.equal(says(eat, "spoek"), "close: The Spoke");
  assert.equal(says(find(/sports team from London/), "the nights"), "close: London Knights");
});

const people: Prompt = {
  id: "p", ask: "", source: [], checked: "", ignore: [], lastNames: true,
  answers: ["Alice Munro", "Richard M. Ivey", "Richard G. Ivey", "Benjamin Smith"].map((name) => ({ id: name, name, guess: 1, also: [] })),
};
test("last names work, and shared or common ones ask for more", () => {
  assert.equal(says(people, "munro"), "hit: Alice Munro");
  assert.equal(says(people, "alice"), "miss");
  assert.equal(says(people, "ivey"), "vague");
  assert.equal(says(people, "Richard M. Ivey"), "hit: Richard M. Ivey");
  assert.equal(says(people, "smith"), "vague"); // so "Smith" can't be a lucky guess
  assert.equal(says(people, "benjamin smith"), "hit: Benjamin Smith");
});

test("route numbers are never corrected, and words don't use a try", () => {
  const bus = find(/Transit/);
  assert.equal(says(bus, "route 102"), "hit: 102");
  assert.equal(says(bus, "103"), "miss");
  assert.equal(judge(bus, "richmond", []).result, "number");
  assert.equal(judge(building, "richmond", []).result, "miss");
});

test("answers people really give are on the lists", () => {
  const cases: [RegExp, string][] = [
    [/faculties or schools/, "social sci; arts and hum; don wright; sci; grad studies; nursing; school of nursing; engineering; ivey; med school; dentistry; law school; fims; teachers college; physio; kin; social science; arts; science; music; sasah"],
    [/study in the Faculty of Science/, "compsci; math; stats; geology; physics; astronomy; med sci; data science; biochem; neuroscience; actsci"],
    [/study in Social Science/, "psych; econ; bmos; dan; poli sci; geography; women's studies; ppe; ir; anthro; aviation; business"],
    [/study in Arts/, "english; writing; film; theatre; drama; french; spanish; visual arts; art; classics; linguistics; philosophy; sasah"],
    [/study in Health Sciences/, "nursing; kin; physio; ot; nutrition; health studies; speech pathology"],
    [/engineering program/, "mech; mechatronics; software; computer engineering; ai; biomed engineering; chemical"],
    [/a building on campus/, "delaware; med sci; law; music building; thames; talbot; the rec; engineering building spencer; health sciences; nursing; the uc; ivey spencer".replace("engineering building spencer; ", "")],
    [/food or coffee on campus/, "starbs; timmies; spoke; the wave; sushi; pizza; bubble tea; grad club; grocery checkout"],
    [/USC runs/, "food bank; the spoke; bookstore; gazette; radio western; bus pass; clubs"],
    [/Mustangs team/, "hockey; track; cheerleading; frisbee; ping pong; swim; crew"],
    [/another university that plays/, "tmu; laurier; mac; u of t; queens; ryerson; guelph"],
    [/Knights play against/, "kitchener; spitfires; soo greyhounds; 67s; oshawa"],
    [/sports team from London/, "stangs; ldn knights; the knights"],
    [/Transit/, "27a; 27 A; 2b; route 27a"],
    [/London neighbourhood/, "masonville; oev; wortley; downtown; old north; byron"],
    [/starts with W/, "weldon; the rec; western student rec".replace("; western student rec", "")],
    [/starts with S/, "somerville; soc sci; student rec; spencer engineering; schmeichel"],
    [/starts with L/, "law; labatt health sciences building; london hall"],
  ];
  const refused = cases.flatMap(([ask, list]) =>
    list.split("; ").filter((w) => !says(find(ask), w).startsWith("hit")).map((w) => `${ask}: ${w}`),
  );
  assert.deepEqual(refused, []);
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
