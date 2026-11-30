import type { Metadata } from "next";
import { WritePromptScreen } from "@/components/v2/screens/profile/WritePromptScreen";

export const metadata: Metadata = {
  title: "Make it yours. – Edit Prompt",
  description: "Write and customize your profile prompt answer on Date².",
};

export default function ProfilePromptsEditPage() {
  return <WritePromptScreen />;
}
