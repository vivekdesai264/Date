import type { Metadata } from "next";
import { VideoCallIncomingScreen } from "@/components/v2/screens/calls/VideoCallIncomingScreen";

export const metadata: Metadata = {
  title: "Maya wants to call – Video Call",
  description: "Incoming video call request on Date².",
};

export default function VideoCallIncomingPage() {
  return <VideoCallIncomingScreen />;
}
