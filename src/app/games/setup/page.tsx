import type { Metadata } from "next";
import { GameSetupScreen } from "@/components/v2/screens/games/GameSetupScreen";

export const metadata: Metadata = {
  title: "Would You Rather? – Setup",
  description: "Play solo or invite one of your matches on Date².",
};

export default function GameSetupPage() {
  return <GameSetupScreen />;
}
