import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_STEPS } from "../lib/config.ts";
import { along, atDoor, barelyMoved, BENCH, BRIDGE, onTop, PATH, place, PLACES, pointAt } from "../lib/hill.ts";
import { shareText } from "../lib/share.ts";

const at = (steps: number) => pointAt(along(steps));
const all = Array.from({ length: MAX_STEPS + 1 }, (_, s) => s);

test("Gus never goes backwards, and ends at the door", () => {
  for (const s of all.slice(1)) assert.ok(along(s) >= along(s - 1), `${s}`);
  assert.ok(PATH.endsWith(`${at(MAX_STEPS).x} ${at(MAX_STEPS).y}`));
});

test("the words match where Gus is drawn, for every score", () => {
  for (const s of all) {
    const { x, y } = at(s);
    const name = place(s);
    const onBridge = x >= BRIDGE.from.x && x <= BRIDGE.to.x && y >= BRIDGE.to.y - 25 && y <= BRIDGE.from.y;
    assert.equal(name === "the bridge", onBridge && s > 0, `${s}: ${name} at ${x},${y}`);
    if (name === "the bench") assert.ok(Math.hypot(x - BENCH.x, y - BENCH.y) < 125, `${s}`);
    if (name === "the foot of the hill") assert.ok(y > 585 && y < 625, `${s}`);
    if (name === "the front lawn") assert.ok(y > 270 && y < 350, `${s}`);
    assert.equal(name === "the tower door", atDoor(s) && !onTop(s));
    if (atDoor(s)) assert.equal(y, 270);
    else assert.ok(y > 285, `${s} already looks like the door`);
  }
});

test("the scores the playtester saw now read right", () => {
  assert.equal(place(37), "the bridge");
  assert.equal(place(122), "the first bend");
});

test("only walks that stop at the foot of the hill get the nudge", () => {
  assert.deepEqual([0, 99, 100, 400].map(barelyMoved), [true, true, false, false]);
  assert.equal(place(99), "the foot of the hill");
});

test("every place can be reached, and the share text uses the same words", () => {
  for (const p of PLACES.slice(1)) {
    const stops = [0, 1, 2, 3].map((i) => Math.min(100, Math.max(0, p.from - i * 100)));
    assert.ok(shareText({ n: 1, stops, practice: false, url: "" }).includes(`got to ${p.name}\n`), p.name);
  }
});
