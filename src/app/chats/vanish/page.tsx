import type { Metadata } from "next";
import { VanishChatScreen } from "@/components/v2/screens/chats/VanishChatScreen";

export const metadata: Metadata = {
  title: "Vanish Mode",
  description: "Disappearing messages on Date².",
};

export default function VanishChatPage() {
  return <VanishChatScreen />;
}
