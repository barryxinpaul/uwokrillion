import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { bars, shareText } from "../lib/share.ts";

const url = "https://example.test";

test("the exact text", () => {
  assert.equal(
    shareText({ n: 4, stops: [10, 73, 0, 100], practice: false, url }),
    "Up the Hill no. 4\n▁ ▆ · █  183/400 steps\nGus got to the bottom of the hill\nhttps://example.test",
  );
});

test("practice and the warm-up say what they are", () => {
  assert.match(shareText({ n: 2, stops: [1, 1, 1, 1], practice: true, url }), /^Up the Hill no\. 2 \(practice\)\n/);
  assert.match(shareText({ n: "warmup", stops: [1, 1, 1, 1], practice: true, url }), /^Up the Hill, warm-up\n/);
});

test("a walk that went nowhere", () => {
  assert.match(shareText({ n: 4, stops: [0, 0, 0, 0], practice: false, url }), /· · · ·  0\/400 steps\nGus never left the river/);
});

test("bars cover the whole range", () => {
  assert.equal(bars([0, 1, 12, 13, 50, 99, 100]), "· ▁ ▁ ▁ ▄ █ █");
});

test("no question or answer words get in", () => {
  // shareText isn't given any, so this guards against someone adding them later.
  const said = shareText({ n: 4, stops: [10, 73, 0, 100], practice: false, url }).toLowerCase();
  const dir = new URL("../questions/", import.meta.url);
  const names = readdirSync(dir)
    .filter((f) => f.endsWith(".yaml"))
    .flatMap((f) => [...readFileSync(new URL(f, dir), "utf8").matchAll(/^ {8}- (.+)$/gm)].map((m) => m[1].split(" | ")[0].toLowerCase()))
    .filter((n) => /[a-z]{4}/.test(n));
  assert.ok(names.length > 500);
  for (const n of names) assert.ok(!said.includes(n), n);
});
