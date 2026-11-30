import type { Metadata } from "next";
import { GameCompleteScreen } from "@/components/v2/screens/games/GameCompleteScreen";

export const metadata: Metadata = {
  title: "4 out of 5. In sync. – Game Complete",
  description: "Your icebreaker results are ready on Date².",
};

export default function GameCompletePage() {
  return <GameCompleteScreen />;
}
