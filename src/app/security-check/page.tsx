import type { Metadata } from "next";
import { Shield } from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { SecurityLayout } from "@/components/security/SecurityLayout";
import { SecurityWizard } from "@/components/security/SecurityWizard";

export const metadata: Metadata = {
  title: "Security Check",
  description: "Complete Face Scan and Document Verification on Date².",
};

export default function SecurityCheckPage() {
  return (
    <OnboardingGuard requiredStage="security-check">
      <SecurityLayout
        headerTitle="Security Check"
        eyebrow="SAFETY FIRST"
        topIcon={
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-[16px] bg-[#E6EFF5] text-[#1A5FD9]">
            <Shield className="h-5 w-5" />
          </div>
        }
        kicker="REAL PEOPLE. REAL CONNECTION."
        title="A safer space starts with you."
        subtitle="A quick identity check helps keep Date² genuine. It only takes a moment."
      >
        <SecurityWizard />
      </SecurityLayout>
    </OnboardingGuard>
  );
}
