import type { Metadata } from "next";
import { LegalDocumentView } from "@/components/settings/LegalDocumentView";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "Date² Privacy Policy and web client disclosures.",
};

export default function PrivacyPolicyPage() {
  return <LegalDocumentView kind="privacy-policy" />;
}
