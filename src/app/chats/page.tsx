import type { Metadata } from "next";
import { ChatsV2Screen } from "@/components/v2/screens/chats/ChatsV2Screen";

export const metadata: Metadata = {
  title: "Chats – Your conversations",
  description: "Chat, AI Wingman, Date Planner, and Vanish Mode on Date².",
};

export default function ChatsPage() {
  return <ChatsV2Screen />;
}
