import type { Metadata } from "next";
import { VideoCallRequestScreen } from "@/components/v2/screens/calls/VideoCallRequestScreen";

export const metadata: Metadata = {
  title: "Video call requested – Date²",
  description: "Waiting for your match to accept the video call.",
};

export default function VideoCallRequestPage() {
  return <VideoCallRequestScreen />;
}
