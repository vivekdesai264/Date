import type { Metadata } from "next";
import { GameInviteSentScreen } from "@/components/v2/screens/games/GameInviteSentScreen";

export const metadata: Metadata = {
  title: "Invite sent – Icebreakers",
  description: "Waiting for your match to accept the game invite.",
};

export default function GameInviteSentPage() {
  return <GameInviteSentScreen />;
}
