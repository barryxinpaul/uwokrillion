import assert from "node:assert/strict";
import { test } from "node:test";
import { addDays, dayKey, nextMidnight, streak, walkDay, walkNumber } from "../lib/day.ts";

const at = (iso: string) => new Date(iso);
const HOUR = 3_600_000;

test("the day turns over at midnight in Toronto, not UTC", () => {
  assert.equal(dayKey(at("2026-12-25T04:59:59Z")), "2026-12-24"); // 11:59:59 pm, UTC-5
  assert.equal(dayKey(at("2026-12-25T05:00:00Z")), "2026-12-25");
  assert.equal(dayKey(at("2027-07-01T03:59:59Z")), "2027-06-30"); // UTC-4 in summer
  assert.equal(dayKey(at("2027-07-01T04:00:00Z")), "2027-07-01");
});

test("the clocks going forward make a 23 hour day", () => {
  const start = at("2027-03-14T05:00:00Z");
  assert.equal(dayKey(start), "2027-03-14");
  assert.equal(+nextMidnight(start) - +start, 23 * HOUR);
  assert.equal(nextMidnight(start).toISOString(), "2027-03-15T04:00:00.000Z");
});

test("the clocks going back make a 25 hour day", () => {
  const start = at("2027-11-07T04:00:00Z");
  assert.equal(dayKey(start), "2027-11-07");
  assert.equal(+nextMidnight(start) - +start, 25 * HOUR);
  // 1:30 am happens twice, and both are the same day
  assert.equal(dayKey(at("2027-11-07T05:30:00Z")), dayKey(at("2027-11-07T06:30:00Z")));
});

test("every hour for two years: walk numbers go up by one at each midnight", () => {
  let t = +at("2026-12-21T05:00:00Z");
  let n = walkNumber(dayKey(new Date(t)));
  assert.equal(n, 1);
  for (let i = 0; i < 2 * 366 * 24; i++) {
    const next = +nextMidnight(new Date(t));
    assert.ok(next > t && next - t <= 25 * HOUR);
    assert.equal(walkNumber(dayKey(new Date(next))), n + 1);
    assert.equal(walkNumber(dayKey(new Date(next - 1))), n);
    t += HOUR;
    n = walkNumber(dayKey(new Date(t)));
  }
});

test("walk numbers and days are the same thing both ways", () => {
  assert.equal(walkDay(1), "2026-12-21");
  assert.equal(walkNumber(walkDay(400)), 400);
  assert.equal(addDays("2028-02-28", 1), "2028-02-29");
});

test("streaks", () => {
  const today = "2027-03-15";
  assert.equal(streak([], today), 0);
  assert.equal(streak([today], today), 1);
  assert.equal(streak(["2027-03-13", "2027-03-14"], today), 2); // today isn't over
  assert.equal(streak(["2027-03-13", "2027-03-14", today], today), 3); // across a clock change
  assert.equal(streak(["2027-03-13"], today), 0); // missed a day
  assert.equal(streak([today, "2027-03-13"], today), 1);
  assert.equal(streak(["2026-12-31", "2027-01-01"], "2027-01-01"), 2);
});
