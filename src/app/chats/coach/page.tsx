import type { Metadata } from "next";
import { PrivateAiCoachScreen } from "@/components/v2/screens/chats/PrivateAiCoachScreen";

export const metadata: Metadata = {
  title: "Private AI Coach – AI Wingman",
  description: "Private conversation advice visible only to you on Date².",
};

export default function PrivateAiCoachPage() {
  return <PrivateAiCoachScreen />;
}
