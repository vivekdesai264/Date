import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, IdCard, Shield, ShieldCheck, Smile } from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { SecurityLayout } from "@/components/security/SecurityLayout";

export const metadata: Metadata = {
  title: "Companion KYC Verification",
  description: "Trust & Safety Escrow requirements for Companion KYC on Date².",
};

const REQUIREMENTS = [
  {
    title: "1. Country-Aware Government ID Capture",
    description:
      "Capture crisp front (and back where required) views or upload PDF/image.",
    icon: IdCard,
  },
  {
    title: "2. Live Biometric Liveness Selfie",
    description:
      "Completed via real front-camera oval & randomized anti-spoofing challenges.",
    icon: Smile,
  },
  {
    title: "3. Background & Safety Affirmation",
    description:
      "Explicit safety consent before companion KYC submission.",
    icon: ShieldCheck,
  },
] as const;

export default function CompanionKycPage() {
  return (
    <OnboardingGuard requiredStage="security-check">
      <SecurityLayout
        backHref="/security-check/face-scan"
        title="Companion KYC Verification"
        subtitle="Trust & Safety Escrow requirements for Companion KYC on Date²."
      >
        <div className="space-y-6 font-sans">
          {/* Step Progress */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.06em] text-[#2A2230]">
              <span>STEP 1 OF 4: INTRODUCTION</span>
              <span className="text-[#1A5FD9]">25%</span>
            </div>
            <div className="h-1 w-full overflow-hidden rounded-full bg-[#E5E0E5]">
              <div className="h-full w-1/4 rounded-full bg-[#2A2230]" />
            </div>
          </div>

          {/* Trust & Safety Escrow Dark Banner */}
          <div className="rounded-[20px] bg-gradient-to-br from-[#0F2027] via-[#132930] to-[#0B171D] p-5 text-white shadow-sm sm:p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#89D4E3]/15 text-[#89D4E3]">
                <Shield className="h-5 w-5" />
              </div>
              <h1 className="text-[20px] font-bold tracking-tight text-white">
                Trust &amp; Safety Escrow
              </h1>
            </div>
            <p className="mt-3 text-[13px] leading-relaxed text-white/80">
              Companion KYC is independent of regular dating onboarding.
              Applicants pair an eligible Government ID with an active camera
              liveness selfie.
            </p>
          </div>

          {/* Requirements */}
          <div className="space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#2A2230]">
              COMPANION KYC REQUIREMENTS
            </p>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {REQUIREMENTS.map((req) => {
                const Icon = req.icon;
                return (
                  <div
                    key={req.title}
                    className="flex items-start gap-3.5 rounded-[16px] border border-[#E5E0E5] bg-white p-4"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#E6EFF5] text-[#2A2230]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-[14px] font-bold text-[#2A2230]">
                        {req.title}
                      </p>
                      <p className="mt-1 text-[12px] leading-relaxed text-[#6E6570]">
                        {req.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Primary CTA */}
          <div className="pt-1">
            <Link
              href="/security-check/document-verification"
              className="inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-[#2A2230] px-6 py-3 text-center text-[15px] font-semibold leading-snug text-white transition-opacity hover:opacity-95"
            >
              <ArrowRight className="h-4 w-4" />
              <span>Continue to ID Capture</span>
            </Link>
          </div>
        </div>
      </SecurityLayout>
    </OnboardingGuard>
  );
}
