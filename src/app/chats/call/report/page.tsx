import type { Metadata } from "next";
import { VideoCallReportScreen } from "@/components/v2/screens/calls/VideoCallReportScreen";

export const metadata: Metadata = {
  title: "Report a concern – Video Call Safety",
  description: "Report a safety concern from a video call on Date².",
};

export default function VideoCallReportPage() {
  return <VideoCallReportScreen />;
}
