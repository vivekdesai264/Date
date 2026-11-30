import type { Metadata } from "next";
import { PauseDiscoveryScreen } from "@/components/v2/screens/profile/PauseDiscoveryScreen";

export const metadata: Metadata = {
  title: "Take a breather. – Privacy Settings",
  description: "Pause or resume your discovery visibility on Date².",
};

export default function ProfilePausePage() {
  return <PauseDiscoveryScreen />;
}
