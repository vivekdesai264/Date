import type { Metadata } from "next";
import { PickPromptScreen } from "@/components/v2/screens/profile/PickPromptScreen";

export const metadata: Metadata = {
  title: "Pick a prompt. – Edit Profile",
  description: "Choose a conversation prompt for your Date² profile.",
};

export default function ProfilePromptsPage() {
  return <PickPromptScreen />;
}
