import type { Metadata } from "next";
import { VideoCallEndedScreen } from "@/components/v2/screens/calls/VideoCallEndedScreen";

export const metadata: Metadata = {
  title: "Call ended – Video Call",
  description: "Your video call has ended on Date².",
};

export default function VideoCallEndedPage() {
  return <VideoCallEndedScreen />;
}
