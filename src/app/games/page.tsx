import type { Metadata } from "next";
import { BreakTheIceScreen } from "@/components/v2/screens/games/BreakTheIceScreen";

export const metadata: Metadata = {
  title: "Break the ice.",
  description: "Play solo or invite one of your matches on Date².",
};

export default function GamesPage() {
  return <BreakTheIceScreen />;
}
