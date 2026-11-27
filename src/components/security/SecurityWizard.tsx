"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { profileService } from "@/services/profile/profileService";
import { securityService } from "@/services/security/securityService";
import { DocumentVerificationFlow } from "./DocumentVerificationFlow";
import { FaceScanFlow } from "./FaceScanFlow";

export function SecurityWizard() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [checking, setChecking] = useState(true);

  const navigateAfterVerification = useCallback(async () => {
    try {
      const profile = await profileService.getPersonalInfo();
      if (profile?.profileCompleted) {
        router.replace("/home");
        return;
      }
    } catch {
      // Fallback to personal-info onboarding
    }
    router.replace("/onboarding/personal-info");
  }, [router]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function hydrateStep() {
      try {
        const kyc = await securityService.getKycStatus(controller.signal);
        if (!active) return;

        const faceDone = kyc.faceScan.status === "VERIFIED";
        const docDone = kyc.documentVerification.status === "VERIFIED";

        if (faceDone && docDone) {
          await navigateAfterVerification();
          return;
        }
        if (faceDone && !docDone) {
          setStep(2);
        } else {
          setStep(1);
        }
      } catch {
        // Default to Step 1 (Face Scan)
      } finally {
        if (active) setChecking(false);
      }
    }

    void hydrateStep();
    return () => {
      active = false;
      controller.abort();
    };
  }, [navigateAfterVerification]);

  if (checking) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-12 text-center font-helvetica">
        <div className="h-7 w-7 animate-spin rounded-full border-4 border-[#CFE5F7] border-t-[#1E2246]" />
        <p className="text-xs font-bold text-[#5C6066]">
          Preparing verification step...
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6 font-helvetica">
      {/* Clean 2-Step Sequential Indicator: Face Scan -> Document Verification */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E5E4DF] bg-[#F5F4F0] px-4 py-3">
        <div className="flex items-center gap-2 text-xs font-bold">
          <span
            className={`rounded-full px-3 py-1 ${
              step === 1
                ? "bg-[#1E2246] text-white"
                : "bg-[#CFE5F7] text-[#18191B]"
            }`}
          >
            Step 1 of 2: Face Scan
          </span>
          <span aria-hidden="true" className="text-[#5C6066]">
            →
          </span>
          <span
            className={`rounded-full px-3 py-1 ${
              step === 2
                ? "bg-[#1E2246] text-white"
                : "bg-white text-[#5C6066]"
            }`}
          >
            Step 2 of 2: Document Verification
          </span>
        </div>

        {step === 2 && (
          <button
            type="button"
            onClick={() => setStep(1)}
            className="text-xs font-bold text-[#1E2246] hover:underline"
          >
            ← Back to Face Scan
          </button>
        )}
      </div>

      {step === 1 ? (
        <FaceScanFlow onComplete={() => setStep(2)} />
      ) : (
        <DocumentVerificationFlow
          onComplete={() => void navigateAfterVerification()}
        />
      )}
    </div>
  );
}
