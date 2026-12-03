"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { DocumentVerificationFlow } from "./DocumentVerificationFlow";
import { FaceScanFlow } from "./FaceScanFlow";

export function SecurityWizard() {
  const router = useRouter();
  const [step, setStep] = useState<"id" | "face">("id");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[var(--line)] bg-[var(--sage)] px-4 py-3">
        <div className="flex items-center gap-2 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setStep("id")}
            className={`min-h-[40px] rounded-full px-4 py-1.5 transition-colors ${
              step === "id"
                ? "bg-[var(--lime)] text-[var(--ink)] font-bold"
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
                ? "bg-[var(--lime)] text-[var(--ink)] font-bold"
                : "border border-[var(--line)] bg-[var(--white)] text-[var(--ink)] hover:bg-[var(--lime-soft)]"
            }`}
          >
            Face scan
          </button>
        </div>

        <Link
          href="/security-check/status"
          className="text-xs font-semibold text-[var(--blue)] hover:underline"
        >
          View verification status →
        </Link>
      </div>

      {step === "id" ? (
        <DocumentVerificationFlow
          onComplete={() => router.push("/onboarding/personal-info")}
        />
      ) : (
        <FaceScanFlow onComplete={() => setStep("id")} />
      )}
    </div>
  );
}
