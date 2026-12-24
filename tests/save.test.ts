import assert from "node:assert/strict";
import { test } from "node:test";
import { refuse, refusedAt, type Progress } from "../lib/save.ts";

const start: Progress = { day: "2027-01-05", daily: true, stops: [] };

test("the same wrong answer is only counted once a question", () => {
  const one = refuse(start, 0, "Hogwarts")!;
  assert.deepEqual(refusedAt(one, 0), ["Hogwarts"]);
  for (const again of ["hogwarts", " HOGWARTS! ", "the hogwarts"]) assert.equal(refuse(one, 0, again), null);
  assert.equal(refusedAt(refuse(one, 0, "narnia"), 0).length, 2);
});

test("each question keeps its own list, even after skipped ones", () => {
  const p = refuse(refuse(start, 0, "x")!, 2, "x")!;
  assert.deepEqual(p.refused, [["x"], [], ["x"]]);
  assert.deepEqual(refusedAt(start, 3), []); // also covers saves from before this was kept
});
