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
        <div className="space-y-6">
          {/* Step Progress */}
          <div className="space-y-2">
            <div className="grid grid-cols-4 gap-1.5">
              <div className="h-1 rounded-full bg-[var(--lime)]" />
              <div className="h-1 rounded-full bg-[var(--line)]" />
              <div className="h-1 rounded-full bg-[var(--line)]" />
              <div className="h-1 rounded-full bg-[var(--line)]" />
            </div>
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.08em]">
              <span className="text-[var(--muted)]">SECURITY VERIFICATION</span>
              <span className="text-[var(--blue)]">01 / 04</span>
            </div>
          </div>

          {/* Trust & Safety Escrow Hero Block */}
          <div className="rounded-[20px] border border-[var(--line)] bg-[var(--lime-soft)] p-5 text-[var(--ink)] sm:p-6">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[var(--lime)] text-[var(--ink)]">
                <Shield className="h-5 w-5" />
              </div>
              <h2 className="text-[20px] font-extrabold tracking-tight text-[var(--ink)]">
                Trust &amp; Safety Escrow
              </h2>
            </div>
            <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
              Companion KYC is independent of regular dating onboarding.
              Applicants pair an eligible Government ID with an active camera
              liveness selfie.
            </p>
          </div>

          {/* Requirements */}
          <div className="space-y-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">
              COMPANION KYC REQUIREMENTS
            </p>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {REQUIREMENTS.map((req) => {
                const Icon = req.icon;
                return (
                  <div
                    key={req.title}
                    className="flex items-start gap-3.5 rounded-[12px] border border-[var(--line)] bg-[var(--sage)] p-4"
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[var(--white)] text-[var(--ink)]">
                      <Icon className="h-5 w-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[var(--ink)]">
                        {req.title}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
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
              className="v2-btn-primary w-full"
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
