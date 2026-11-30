import type { Metadata } from "next";
import { HomeV2Screen } from "@/components/v2/screens/home/HomeV2Screen";

export const metadata: Metadata = {
  title: "Home – Find your next plan",
  description: "Meet someone, pick up a chat or play a game on Date².",
};

export default function HomeDashboardPage() {
  return <HomeV2Screen />;
}
