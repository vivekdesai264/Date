import type { Metadata } from "next";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { CompanionKycWizard } from "@/components/security/CompanionKycWizard";

export const metadata: Metadata = {
  title: "Companion KYC Verification",
  description:
    "Trust & Safety Escrow requirements for Companion KYC (Demo review) on Date².",
};

export default function CompanionKycPage() {
  return (
    <OnboardingGuard requiredStage="security-check">
      <CompanionKycWizard />
    </OnboardingGuard>
  );
}
