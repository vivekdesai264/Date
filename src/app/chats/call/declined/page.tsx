import type { Metadata } from "next";
import { VideoCallDeclinedScreen } from "@/components/v2/screens/calls/VideoCallDeclinedScreen";

export const metadata: Metadata = {
  title: "Call didn’t connect – Video Call",
  description: "Your match declined the video call request on Date².",
};

export default function VideoCallDeclinedPage() {
  return <VideoCallDeclinedScreen />;
}
