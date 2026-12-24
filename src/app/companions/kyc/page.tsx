import type { Metadata } from "next";
import { CompanionKycWizardV2 } from "@/components/companions/CompanionKycWizardV2";

export const metadata: Metadata = {
  title: "Companion KYC Wizard",
  description: "Complete Companion KYC verification (Demo review).",
};

export default function CompanionKycWizardPage() {
  return <CompanionKycWizardV2 />;
}
