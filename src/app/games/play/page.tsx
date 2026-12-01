import type { Metadata } from "next";
import { GameQuestionScreen } from "@/components/v2/screens/games/GameQuestionScreen";

export const metadata: Metadata = {
  title: "Pick your plot twist. – Would You Rather?",
  description: "Answer five quick questions with your match on Date².",
};

export default function GamePlayPage() {
  return <GameQuestionScreen />;
}
