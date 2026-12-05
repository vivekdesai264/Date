import type { Metadata } from "next";
import { MatchClickedScreen } from "@/components/v2/screens/discovery/MatchClickedScreen";

export const metadata: Metadata = {
  title: "You two clicked.",
  description: "You and Maya liked each other on Date².",
};

export default function MatchPage() {
  return <MatchClickedScreen />;
}
