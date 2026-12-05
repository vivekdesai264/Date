import type { Metadata } from "next";
import { GameRematchScreen } from "@/components/v2/screens/games/GameRematchScreen";

export const metadata: Metadata = {
  title: "Run it back? – Icebreakers",
  description: "Send another round of icebreaker questions on Date².",
};

export default function GameRematchPage() {
  return <GameRematchScreen />;
}
