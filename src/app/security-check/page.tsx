import type { Metadata } from "next";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { SecurityLayout } from "@/components/security/SecurityLayout";
import { SecurityWizard } from "@/components/security/SecurityWizard";

export const metadata: Metadata = {
  title: "Identity Verification",
  description: "Complete Face Scan and Document Verification on Date².",
};

export default function SecurityCheckPage() {
  return (
    <OnboardingGuard requiredStage="security-check">
      <SecurityLayout
        title="Identity Verification"
        subtitle="Complete your live face scan first, then verify your government ID."
      >
        <SecurityWizard />
      </SecurityLayout>
    </OnboardingGuard>
  );
}
