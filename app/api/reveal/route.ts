import { NextResponse, type NextRequest } from "next/server";
import { rarest } from "@/lib/game";
import { findWalk } from "@/lib/server";

export const dynamic = "force-dynamic";

/** Shown after a walk ends. A determined cheat could call this early; there are no prizes to protect. */
export function GET(req: NextRequest) {
  const found = findWalk(req.nextUrl.searchParams.get("n"));
  if (!found) return NextResponse.json({ error: "That walk isn't out yet." }, { status: 404 });
  return NextResponse.json(
    { prompts: found.walk.prompts.map((p) => ({ total: p.answers.length, rarest: rarest(p), source: p.source })) },
    { headers: { "cache-control": "no-store" } },
  );
}
