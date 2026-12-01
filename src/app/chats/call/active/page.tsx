import type { Metadata } from "next";
import { VideoCallActiveScreen } from "@/components/v2/screens/calls/VideoCallActiveScreen";

export const metadata: Metadata = {
  title: "Video Call – Date²",
  description: "Active encrypted video call on Date².",
};

export default function VideoCallActivePage() {
  return <VideoCallActiveScreen />;
}
