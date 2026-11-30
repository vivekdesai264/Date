import type { Metadata } from "next";
import { ExpiredConversationScreen } from "@/components/v2/screens/chats/ExpiredConversationScreen";

export const metadata: Metadata = {
  title: "Pick it back up? – Expired Conversation",
  description: "Request a rematch for an expired chat on Date².",
};

export default function ExpiredConversationPage() {
  return <ExpiredConversationScreen />;
}
