import type { Metadata } from "next";
import PracticeList from "@/components/PracticeList";
import { GAME } from "@/lib/config";

export const metadata: Metadata = { title: `Practice | ${GAME.name}` };

export default function Practice() {
  return <PracticeList />;
}
