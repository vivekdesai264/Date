import type { Metadata } from "next";
import { GameInvitedByMayaScreen } from "@/components/v2/screens/games/GameInvitedByMayaScreen";

export const metadata: Metadata = {
  title: "Maya’s game invite",
  description: "Accept or decline a live icebreaker invite on Date².",
};

export default function GameInvitedPage() {
  return <GameInvitedByMayaScreen />;
}
