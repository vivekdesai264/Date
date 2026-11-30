import type { Metadata } from "next";
import { BatchAVerificationFlow } from "@/components/v2/screens/verification/BatchAVerificationFlow";

export const metadata: Metadata = {
  title: "Scan your ID",
  description: "Verify your government-issued ID for Date².",
};

export default function DocumentVerificationPage() {
  return <BatchAVerificationFlow />;
}
