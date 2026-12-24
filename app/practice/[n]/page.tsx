import { notFound } from "next/navigation";
import Game from "@/components/Game";

export default async function PracticeWalk({ params }: { params: Promise<{ n: string }> }) {
  const { n } = await params;
  if (n !== "warmup" && !/^[1-9]\d{0,4}$/.test(n)) notFound();
  return <Game which={n} />;
}
