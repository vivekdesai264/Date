import type { Metadata } from "next";
import { NewMatchOpenerScreen } from "@/components/v2/screens/discovery/NewMatchOpenerScreen";

export const metadata: Metadata = {
  title: "Make the first move.",
  description: "Start a conversation with your new match on Date².",
};

export default function MatchOpenerPage() {
  return <NewMatchOpenerScreen />;
}
