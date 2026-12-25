import type { Metadata } from "next";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { SecurityWizard } from "@/components/security/SecurityWizard";

export const metadata: Metadata = {
  title: "Verify Your Identity",
  description: "Complete Face Scan and Document Verification on Date².",
};

export default function SecurityCheckPage() {
  return (
    <OnboardingGuard requiredStage="security-check">
      <SecurityWizard />
    </OnboardingGuard>
  );
}
