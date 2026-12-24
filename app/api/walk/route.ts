import { NextResponse, type NextRequest } from "next/server";
import { GAME } from "@/lib/config";
import { nextMidnight, walkDay } from "@/lib/day";
import { isNumeric } from "@/lib/game";
import { findWalk, now, todayNumber, walkCount } from "@/lib/server";

export const dynamic = "force-dynamic";

export function GET(req: NextRequest) {
  const found = findWalk(req.nextUrl.searchParams.get("n"));
  if (!found) return NextResponse.json({ error: "That walk isn't out yet." }, { status: 404 });
  const at = now();
  return NextResponse.json(
    {
      n: found.n,
      day: found.n === "warmup" ? null : walkDay(found.n),
      today: found.today,
      todayNumber: todayNumber(),
      todayDay: walkDay(todayNumber()),
      firstDay: GAME.firstDay,
      walkCount,
      rerun: found.rerun,
      placeholder: found.walk.placeholder,
      prompts: found.walk.prompts.map((p) => ({ ask: p.ask, hint: p.hint, numeric: isNumeric(p) })),
      now: at.getTime(),
      next: nextMidnight(at).getTime(),
    },
    { headers: { "cache-control": "no-store" } },
  );
}
