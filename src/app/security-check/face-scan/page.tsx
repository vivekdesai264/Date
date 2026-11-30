import type { Metadata } from "next";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { FaceScanFlow } from "@/components/security/FaceScanFlow";

export const metadata: Metadata = {
  title: "Face Check",
  description: "Complete your Date² face scan verification.",
};

export default function FaceScanPage() {
  return (
    <OnboardingGuard requiredStage="security-check">
      <div className="min-h-dvh bg-[#121318] px-[20px] py-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.25rem,env(safe-area-inset-bottom))] font-sans text-white">
        <div className="mx-auto w-full min-[600px]:max-w-[440px]">
          <FaceScanFlow />
        </div>
      </div>
    </OnboardingGuard>
  );
}
