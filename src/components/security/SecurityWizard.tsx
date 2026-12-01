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
      {/* Clean Toggle between Date2.pdf ID Scan & Face Scan */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#EAE7DF] bg-[#FBFBF5] px-4 py-3">
        <div className="flex items-center gap-2 text-xs font-semibold">
          <button
            type="button"
            onClick={() => setStep("id")}
            className={`rounded-full px-3.5 py-1.5 transition-colors ${
              step === "id"
                ? "bg-[#4F39CE] text-white"
                : "bg-[#E8E2FA] text-[#4F39CE] hover:bg-[#DDD4F7]"
            }`}
          >
            Scan your ID
          </button>
          <button
            type="button"
            onClick={() => setStep("face")}
            className={`rounded-full px-3.5 py-1.5 transition-colors ${
              step === "face"
                ? "bg-[#4F39CE] text-white"
                : "bg-[#E8E2FA] text-[#4F39CE] hover:bg-[#DDD4F7]"
            }`}
          >
            Face scan
          </button>
        </div>

        <Link
          href="/security-check/status"
          className="text-xs font-semibold text-[#4F39CE] hover:underline"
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
