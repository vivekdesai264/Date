import type { Metadata } from "next";
import { LegalDocumentView } from "@/components/settings/LegalDocumentView";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: "Date² Terms of Service and web client disclosures.",
};

export default function TermsPage() {
  return <LegalDocumentView kind="terms" />;
}
