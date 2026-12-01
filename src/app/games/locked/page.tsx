import type { Metadata } from "next";
import { GameLockedScreen } from "@/components/v2/screens/games/GameLockedScreen";

export const metadata: Metadata = {
  title: "Over to Maya. – Answer locked",
  description: "Your answer is locked in while your match picks.",
};

export default function GameLockedPage() {
  return <GameLockedScreen />;
}
