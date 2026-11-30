"use client";

import React, { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  IdCard,
  Lock,
  ShieldCheck,
  Smile,
} from "lucide-react";
import { FRAME_TOKENS } from "@/lib/auth/frameTokens";
import { authService } from "@/services/auth/authService";
import {
  getActiveSessionUser,
  writeLocalVerification,
} from "@/lib/local/localDataLayer";
import { profileService } from "@/services/profile/profileService";
import { securityService } from "@/services/security/securityService";
import { DocumentVerificationFlow } from "./DocumentVerificationFlow";
import { FaceScanFlow } from "./FaceScanFlow";

export function SecurityWizard() {
  const router = useRouter();
  const [step, setStep] = useState<1 | 2>(1);
  const [checking, setChecking] = useState(true);
  const [activeMode, setActiveMode] = useState<"overview" | "flow">("overview");
  const [userEmail, setUserEmail] = useState<string>("");
  const [faceDone, setFaceDone] = useState(false);
  const [docDone, setDocDone] = useState(false);

  const navigateAfterVerification = useCallback(async () => {
    const activeUser = getActiveSessionUser();
    writeLocalVerification(
      {
        version: 1,
        userId: activeUser?.id ?? "guest",
        step: "verified",
        status: "verified",
        frontScan: null,
        backScan: null,
        updatedAt: new Date().toISOString(),
      },
      activeUser?.id
    );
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
        const [kyc, session] = await Promise.all([
          securityService.getKycStatus(controller.signal),
          authService.getSession().catch(() => null),
        ]);
        if (!active) return;

        if (session?.user?.email) {
          setUserEmail(session.user.email);
        }

        const isFaceDone = kyc.faceScan.status === "VERIFIED";
        const isDocDone = kyc.documentVerification.status === "VERIFIED";
        setFaceDone(isFaceDone);
        setDocDone(isDocDone);

        if (isFaceDone && isDocDone) {
          await navigateAfterVerification();
          return;
        }
        if (isFaceDone && !isDocDone) {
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
      <div className="flex flex-col items-center justify-center gap-3 py-12 text-center font-sans">
        <div className="h-7 w-7 animate-spin rounded-full border-4 border-[#E6EFF5] border-t-[#1A5FD9]" />
        <p className="text-xs font-semibold text-[#6E6570]">
          Preparing verification step...
        </p>
      </div>
    );
  }

  const completedCount = 1 + (faceDone ? 2 : 0) + (docDone ? 1 : 0);
  const percentDone = Math.round((completedCount / 4) * 100);

  if (activeMode === "flow") {
    return (
      <div className="space-y-5 font-sans">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[16px] border border-[#E5E0E5] bg-[#F8F8F3] px-3.5 py-2.5">
          <div className="flex items-center gap-2 text-[12px] font-bold">
            <span
              className={`rounded-full px-3 py-1 ${
                step === 1
                  ? "bg-[#1A5FD9] text-white"
                  : "bg-[#E6EFF5] text-[#1A5FD9]"
              }`}
            >
              1. Face Scan
            </span>
            <span aria-hidden="true" className="text-[#6E6570]">
              →
            </span>
            <span
              className={`rounded-full px-3 py-1 ${
                step === 2
                  ? "bg-[#1A5FD9] text-white"
                  : "bg-white text-[#6E6570]"
              }`}
            >
              2. Document ID
            </span>
          </div>

          <button
            type="button"
            onClick={() =>
              step === 2 ? setStep(1) : setActiveMode("overview")
            }
            className="text-[12px] font-bold text-[#1A5FD9] hover:underline"
          >
            {step === 2 ? "← Face Scan" : "← Overview"}
          </button>
        </div>

        {step === 1 ? (
          <FaceScanFlow
            onComplete={() => {
              setFaceDone(true);
              setStep(2);
            }}
          />
        ) : (
          <DocumentVerificationFlow
            onComplete={() => {
              setDocDone(true);
              void navigateAfterVerification();
            }}
          />
        )}
      </div>
    );
  }

  const pipelineSteps = [
    {
      title: "1. Email Address Verified",
      description: userEmail || "Verified account email",
      done: true,
      href: undefined,
    },
    {
      title: "2. Live 3D Face Scan",
      description:
        "Front-camera oval alignment with distance and ambient lighting quality checks.",
      done: faceDone,
      href: "/security-check/face-scan",
    },
    {
      title: "3. Active Liveness Detection",
      description:
        "Randomized on-device prompts (blink twice, turn head ~15° left/right).",
      done: faceDone,
      href: "/security-check/face-scan",
    },
    {
      title: "4. Document Verification",
      description: "Choose and verify a valid government-issued ID.",
      done: docDone,
      href: "/security-check/document-verification",
    },
  ];

  return (
    <div className="space-y-6 font-sans">
      {/* 3 Lavender Feature Cards */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div
          className="flex items-center gap-3.5 rounded-[16px] p-4"
          style={{ backgroundColor: FRAME_TOKENS.colors.lavenderCard }}
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#E6EFF5] text-[#1A5FD9]">
            <Smile className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[14px] font-bold text-[#2A2230]">
              A quick face check
            </p>
            <p className="text-[13px] text-[#6E6570]">
              Follow a few simple on-screen prompts.
            </p>
          </div>
        </div>

        <div
          className="flex items-center gap-3.5 rounded-[16px] p-4"
          style={{ backgroundColor: FRAME_TOKENS.colors.lavenderCard }}
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#E6EFF5] text-[#1A5FD9]">
            <IdCard className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[14px] font-bold text-[#2A2230]">
              Have your ID ready
            </p>
            <p className="text-[13px] text-[#6E6570]">
              Choose a valid government-issued ID.
            </p>
          </div>
        </div>

        <div
          className="flex items-center gap-3.5 rounded-[16px] p-4"
          style={{ backgroundColor: FRAME_TOKENS.colors.lavenderCard }}
        >
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#E6EFF5] text-[#1A5FD9]">
            <Lock className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[14px] font-bold text-[#2A2230]">
              Private by design
            </p>
            <p className="text-[13px] text-[#6E6570]">
              Your verification details never appear on your profile.
            </p>
          </div>
        </div>
      </div>

      {/* Verification Pipeline */}
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.06em]">
          <span className="text-[#2A2230]">VERIFICATION PIPELINE</span>
          <span className="text-[#2A2230]">{percentDone}% DONE</span>
        </div>

        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E5E0E5]">
          <div
            className="h-full rounded-full bg-[#2A2230] transition-all duration-300"
            style={{ width: `${percentDone}%` }}
          />
        </div>

        <div className="grid grid-cols-1 gap-3 pt-1 md:grid-cols-2">
          {pipelineSteps.map((item) => (
            <div
              key={item.title}
              className={`flex items-start gap-3 rounded-[16px] border p-3.5 ${
                item.done
                  ? "border-emerald-400/70 bg-white"
                  : "border-[#E5E0E5] bg-white"
              }`}
            >
              <div
                className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                  item.done
                    ? "bg-emerald-50 text-emerald-600"
                    : "bg-[#E6EFF5] text-[#1A5FD9]"
                }`}
              >
                {item.done ? (
                  <Check className="h-4 w-4" strokeWidth={2.5} />
                ) : (
                  <ShieldCheck className="h-4 w-4" />
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-1.5 text-[13px] font-bold text-[#2A2230]">
                  <span>{item.title}</span>
                  {item.done && (
                    <Check
                      className="h-3.5 w-3.5 text-emerald-600"
                      strokeWidth={2.5}
                    />
                  )}
                </p>
                <p className="mt-0.5 text-[12px] leading-relaxed text-[#6E6570]">
                  {item.description}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Primary Action CTA */}
      <div className="pt-2">
        <button
          type="button"
          onClick={() =>
            router.push(
              step === 2
                ? "/security-check/document-verification"
                : "/security-check/face-scan"
            )
          }
          className={FRAME_TOKENS.layout.pillButtonClass}
        >
          <ShieldCheck className="h-4 w-4" />
          <span>
            {step === 2 ? "Continue to Document Verification" : "Start Security Check"}
          </span>
        </button>
      </div>
    </div>
  );
}
