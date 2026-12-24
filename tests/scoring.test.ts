import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_STEPS } from "../lib/config.ts";
import { pickWalk, rarest, score } from "../lib/game.ts";
import type { Walk } from "../lib/questions.ts";
import { blend, GUESSES, MIN_PLAYERS, place, route, steps } from "../lib/scoring.ts";

test("rarer is always worth at least as much", () => {
  for (let p = 1; p < 100; p++) assert.ok(steps(p) >= steps(p + 1), `${p}`);
  assert.equal(steps(1), 100);
  assert.equal(steps(0), 100);
  assert.equal(steps(100), 10);
});

test("the five guesses are worth 10, 27, 49, 73 and 100", () => {
  assert.deepEqual(Object.values(GUESSES).map(steps), [10, 27, 49, 73, 100]);
  assert.deepEqual([10, 27, 49, 73, 100].map(route), ["Main road", "Side path", "Side path", "Shortcut", "Secret stairs"]);
});

test("real answers take over from the guess as players arrive", () => {
  assert.equal(blend(40, 0, MIN_PLAYERS - 1), 40); // too few to use
  assert.equal(blend(20, 20, 100), 20); // agreeing changes nothing
  const some = blend(1, 50, 100);
  const many = blend(1, 5000, 10000);
  assert.ok(some > 30 && some < 50 && many > 49 && many < 50);
});

test("today is scored on the guess however many people have played", () => {
  const today = score("Weldon", 40, { same: 1, total: 500 }, false);
  assert.equal(today.steps, 10);
  assert.equal(today.basis, "guess");
  assert.deepEqual(today.players, { same: 1, total: 500 });
  const past = score("Weldon", 40, { same: 1, total: 500 }, true);
  assert.equal(past.basis, "mixed");
  assert.ok(past.steps > 60);
});

test("counts stay hidden until there are enough players", () => {
  assert.equal(score("x", 8, { same: 2, total: MIN_PLAYERS - 1 }, false).players, undefined);
  assert.equal(score("x", 8, null, true).basis, "guess");
});

test("places on the way up", () => {
  assert.equal(place(0), "the river");
  assert.equal(place(59), "the river");
  assert.equal(place(60), "the bridge");
  assert.equal(place(330), "the tower door");
  assert.equal(place(MAX_STEPS), "the top of the tower");
});

test("walks start over after the last file, and say so", () => {
  const walks = ["a", "b"].map((file): Walk => ({ file, placeholder: true, prompts: [] }));
  assert.equal(pickWalk(walks, 2).walk.file, "b");
  assert.equal(pickWalk(walks, 2).rerun, false);
  assert.equal(pickWalk(walks, 3).walk.file, "a");
  assert.equal(pickWalk(walks, 3).rerun, true);
});

test("the reveal picks the rarest answers", () => {
  const a = (name: string, guess: number) => ({ id: name, name, guess, also: [] });
  const p = { id: "", ask: "", source: "", checked: "", ignore: [], lastNames: false, answers: [a("x", 40), a("y", 1), a("z", 3)] };
  assert.deepEqual(rarest(p, 2), ["y", "z"]);
});
