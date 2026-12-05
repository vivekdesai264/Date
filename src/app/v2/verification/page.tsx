import type { Metadata } from "next";
import { BatchAVerificationFlow } from "@/components/v2/screens/verification/BatchAVerificationFlow";

export const metadata: Metadata = {
  title: "Security Check · Verification",
  description: "Date² V2 Verification flow.",
};

export default function V2VerificationPage() {
  return <BatchAVerificationFlow />;
}
