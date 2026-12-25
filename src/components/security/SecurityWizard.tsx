"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Check, Lock, ShieldCheck } from "lucide-react";
import { AuthBannerLayout } from "@/components/auth/AuthBannerLayout";
import { SubmitButton } from "@/components/auth/SubmitButton";
import { DocumentVerificationFlow } from "./DocumentVerificationFlow";
import { FaceScanFlow } from "./FaceScanFlow";
import { SecurityLayout } from "./SecurityLayout";

const VERIFICATION_POINTS = [
  {
    id: "id-ready",
    icon: "check" as const,
    title: "Have your ID ready",
    description: "Use a valid government-issued photo ID.",
  },
  {
    id: "selfie",
    icon: "check" as const,
    title: "Take a quick selfie",
    description: "Use a well-lit space so your face is easy to see.",
  },
  {
    id: "private",
    icon: "lock" as const,
    title: "Your identity stays private",
    description: "Your ID and selfie won't appear on your profile.",
  },
] as const;

export function SecurityWizard() {
  const router = useRouter();
  const [stage, setStage] = useState<"intro" | "steps">("intro");
  const [step, setStep] = useState<"id" | "face">("id");

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push("/login");
  };

  if (stage === "intro") {
    return (
      <AuthBannerLayout
        headerBadge={
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-[12px] bg-[var(--d2-lime)] text-[var(--d2-ink-on-lime)]">
            <ShieldCheck aria-hidden="true" className="h-5 w-5" strokeWidth={2} />
          </span>
        }
        eyebrow="TRUST & SAFETY"
        title="Verify your identity"
        subtitle="Help keep date² a space for real people and real connections."
        footer={
          <button
            type="button"
            onClick={handleBack}
            className="inline-flex min-h-[36px] cursor-pointer items-center font-medium text-[var(--d2-ink)] underline underline-offset-4 transition-opacity hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--d2-blue)]"
          >
            Back
          </button>
        }
      >
        <div className="space-y-4 font-helvetica">
          <div className="space-y-3.5 rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-4 sm:px-5 sm:py-4">
            {VERIFICATION_POINTS.map((point) => (
              <div key={point.id} className="flex items-start gap-3.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center text-[var(--d2-ink)]">
                  {point.icon === "lock" ? (
                    <Lock aria-hidden="true" className="h-4 w-4" strokeWidth={1.9} />
                  ) : (
                    <Check aria-hidden="true" className="h-4 w-4" strokeWidth={2.1} />
                  )}
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-semibold leading-snug text-[var(--d2-ink)]">
                    {point.title}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-[var(--d2-muted)] sm:text-[13px]">
                    {point.description}
                  </p>
                </div>
              </div>
            ))}
          </div>

          <SubmitButton type="button" onClick={() => setStage("steps")}>
            <span className="inline-flex items-center gap-2">
              <span>Start verification</span>
              <ArrowRight aria-hidden="true" className="h-4 w-4" strokeWidth={2.1} />
            </span>
          </SubmitButton>
        </div>
      </AuthBannerLayout>
    );
  }

  return (
    <SecurityLayout
      title="Identity Verification"
      subtitle="Complete your live face scan first, then verify your government ID."
    >
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[var(--line)] bg-[var(--sage)] px-4 py-3">
          <div className="flex items-center gap-2 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setStep("id")}
              className={`min-h-[40px] rounded-full px-4 py-1.5 transition-colors ${
                step === "id"
                  ? "bg-[var(--lime)] font-bold text-[var(--ink)]"
                  : "border border-[var(--line)] bg-[var(--white)] text-[var(--ink)] hover:bg-[var(--lime-soft)]"
              }`}
            >
              Scan your ID
            </button>
            <button
              type="button"
              onClick={() => setStep("face")}
              className={`min-h-[40px] rounded-full px-4 py-1.5 transition-colors ${
                step === "face"
                  ? "bg-[var(--lime)] font-bold text-[var(--ink)]"
                  : "border border-[var(--line)] bg-[var(--white)] text-[var(--ink)] hover:bg-[var(--lime-soft)]"
              }`}
            >
              Face scan
            </button>
          </div>

          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setStage("intro")}
              className="text-xs font-medium text-[var(--muted)] underline underline-offset-4 hover:text-[var(--ink)]"
            >
              Overview
            </button>
            <Link
              href="/security-check/status"
              className="text-xs font-semibold text-[var(--blue)] hover:underline"
            >
              View verification status →
            </Link>
          </div>
        </div>

        {step === "id" ? (
          <DocumentVerificationFlow
            onComplete={() => router.push("/onboarding/personal-info")}
          />
        ) : (
          <FaceScanFlow onComplete={() => setStep("id")} />
        )}
      </div>
    </SecurityLayout>
  );
}
