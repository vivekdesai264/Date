"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { StatusBanner } from "@/components/auth/StatusBanner";
import { authService } from "@/services/auth/authService";
import {
  SecurityServiceError,
  securityService,
  type KycStatusResponse,
} from "@/services/security/securityService";
import { CountryVerificationRouter } from "./CountryVerificationRouter";
import { VerificationStatusBadge } from "./VerificationStatusBadge";

export function SecurityOverview() {
  const [statusData, setStatusData] = useState<KycStatusResponse | null>(null);
  const [userEmail, setUserEmail] = useState<string>("");
  const [emailVerified, setEmailVerified] = useState<boolean>(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadStatus = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const [kycResult, sessionResult] = await Promise.all([
        securityService.getKycStatus(signal),
        authService.getSession(signal).catch(() => null),
      ]);
      setStatusData(kycResult);
      if (sessionResult?.user?.email) {
        setUserEmail(sessionResult.user.email);
        setEmailVerified(Boolean(sessionResult.user.emailVerified));
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setError(
        err instanceof SecurityServiceError
          ? err.message
          : "Unable to load your verification progress."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadStatus(controller.signal);
    return () => controller.abort();
  }, [loadStatus]);

  const faceStatus = statusData?.faceScan.status ?? "NOT_STARTED";
  const docStatus = statusData?.documentVerification.status ?? "NOT_STARTED";
  const overallStatus = statusData?.overallStatus ?? "NOT_STARTED";

  const isFaceDone =
    faceStatus === "SUBMITTED" ||
    faceStatus === "PENDING" ||
    faceStatus === "VERIFIED";
  const isDocDone =
    docStatus === "SUBMITTED" ||
    docStatus === "PENDING" ||
    docStatus === "VERIFIED";

  const completedStepsCount =
    (emailVerified ? 1 : 0) + (isFaceDone ? 2 : 0) + (isDocDone ? 1 : 0);
  const progressPercent = Math.round((completedStepsCount / 4) * 100);

  const steps = [
    {
      num: "1",
      title: "Email Address Verified",
      subtitle: userEmail || "Verified email address",
      completed: emailVerified,
      href: "/verify-email",
      icon: (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="h-5 w-5"
        >
          <rect x="3" y="5" width="18" height="14" rx="2.5" />
          <path d="m4 7 8 6 8-6" />
        </svg>
      ),
    },
    {
      num: "2",
      title: "Live Webcam Face Scan",
      subtitle:
        "Browser getUserMedia webcam oval alignment with distance and lighting checks.",
      completed: isFaceDone,
      href: "/security-check/face-scan",
      icon: (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="h-5 w-5"
        >
          <path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2" />
          <circle cx="12" cy="11" r="3" />
          <path d="M8.5 17c1-1.6 6-1.6 7 0" />
        </svg>
      ),
    },
    {
      num: "3",
      title: "Active Liveness Detection",
      subtitle:
        "Guided liveness prompts (blink twice, turn head ~15° left/right).",
      completed: isFaceDone,
      href: "/security-check/face-scan",
      icon: (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="h-5 w-5"
        >
          <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
          <circle cx="12" cy="12" r="2.5" />
        </svg>
      ),
    },
    {
      num: "4",
      title: "Government ID Verification",
      subtitle:
        "Country-aware document selection, webcam capture or PDF/image upload.",
      completed: isDocDone,
      href: "/security-check/document-verification",
      icon: (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="h-5 w-5"
        >
          <rect x="3" y="4" width="18" height="16" rx="2.5" />
          <path d="M7 9h4M7 13h10M7 16h6" />
          <circle cx="15.5" cy="9" r="1.5" />
        </svg>
      ),
    },
  ];

  return (
    <div className="space-y-6 font-helvetica">
      {error && (
        <StatusBanner
          variant="error"
          message={error}
          action={
            <button
              type="button"
              onClick={() => void loadStatus()}
              className="text-xs font-bold underline underline-offset-2"
            >
              Retry
            </button>
          }
        />
      )}

      {/* Identity Assurance Hero Block */}
      <div className="rounded-[20px] border border-[var(--line)] bg-[var(--lime-soft)] p-5 text-[var(--ink)] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-[12px] bg-[var(--lime)] text-[var(--ink)]">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="h-6 w-6"
              >
                <path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-3Z" />
                <path d="m9.5 12 2 2 3.5-4" />
              </svg>
            </span>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">
                SECURITY VERIFICATION
              </p>
              <h2 className="text-lg font-extrabold tracking-tight text-[var(--ink)]">
                Identity Assurance
              </h2>
            </div>
          </div>

          {loading ? (
            <span className="rounded-full bg-[var(--white)] px-3 py-1 text-xs font-bold text-[var(--muted)]">
              Checking status...
            </span>
          ) : (
            <VerificationStatusBadge status={overallStatus} />
          )}
        </div>

        <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
          Date² is an affirming, verified community. Complete the live face
          scan, active liveness check, and Government ID verification before
          unlocking Personal Info.
        </p>
      </div>

      {/* Verification Pipeline Segmented Progress */}
      <div className="space-y-2">
        <div className="grid grid-cols-4 gap-1.5" role="progressbar" aria-valuenow={progressPercent} aria-valuemin={0} aria-valuemax={100}>
          {[25, 50, 75, 100].map((threshold) => (
            <div
              key={threshold}
              className={`h-1 rounded-full transition-colors ${
                progressPercent >= threshold ? "bg-[var(--lime)]" : "bg-[var(--line)]"
              }`}
            />
          ))}
        </div>
        <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-[0.08em]">
          <span className="text-[var(--muted)]">Verification Pipeline</span>
          <span className="text-[var(--blue)]">{progressPercent}% Done</span>
        </div>
      </div>

      {/* Country-Aware Document Verification (India DigiLocker vs Global ID) */}
      <CountryVerificationRouter
        initialCountry={statusData?.documentVerification.country ?? "IN"}
        isVerified={statusData?.documentVerification.status === "VERIFIED"}
        verificationProvider={
          statusData?.documentVerification.verificationProvider ??
          (statusData?.documentVerification.verificationMethod === "digilocker"
            ? "digilocker"
            : undefined)
        }
        verifiedDocType={statusData?.documentVerification.verifiedDocType}
        verifiedAt={statusData?.documentVerification.verifiedAt}
        onVerifiedSuccess={() => void loadStatus()}
      />

      {/* 4 Verification Steps */}
      <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        {steps.map((step) => (
          <Link
            key={step.num}
            href={step.href}
            className={`flex items-start gap-3.5 rounded-[12px] border p-4 transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] ${
              step.completed
                ? "border-[var(--line)] bg-[var(--lime-soft)]"
                : "border-[var(--line)] bg-[var(--sage)] hover:bg-[var(--lime-soft)]/60"
            }`}
          >
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] ${
                step.completed
                  ? "bg-[var(--lime)] text-[var(--ink)]"
                  : "bg-[var(--white)] text-[var(--ink)]"
              }`}
            >
              {step.completed ? (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="h-5 w-5"
                >
                  <path
                    fillRule="evenodd"
                    d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z"
                    clipRule="evenodd"
                  />
                </svg>
              ) : (
                step.icon
              )}
            </span>

            <div className="min-w-0 flex-1">
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-bold text-[var(--ink)]">
                  {step.num}. {step.title}
                </p>
                {step.completed && (
                  <span className="text-xs font-bold text-[var(--success)]">
                    ✓
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
                {step.subtitle}
              </p>
            </div>
          </Link>
        ))}
      </div>

      {/* Strict Biometric Privacy & Camera Permission Card */}
      <div className="divide-y divide-[var(--line)] rounded-[12px] border border-[var(--line)] bg-[var(--sage)] p-4 text-xs">
        <div className="flex items-start gap-3 pb-3.5">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[var(--white)] text-[var(--ink)]">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-4 w-4"
            >
              <path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-3Z" />
            </svg>
          </span>
          <div>
            <p className="font-bold text-[var(--ink)]">Strict Biometric Privacy</p>
            <p className="mt-0.5 leading-relaxed text-[var(--muted)]">
              Camera frames are processed strictly in memory and never saved to
              your browser storage or permanent gallery. Backend uploads
              require transient verification over HTTPS without saving raw
              selfies permanently.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 pt-3.5">
          <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-[var(--white)] text-[var(--ink)]">
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-4 w-4"
            >
              <path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z" />
              <circle cx="12" cy="13" r="4" />
            </svg>
          </span>
          <div>
            <p className="font-bold text-[var(--ink)]">
              Camera Permission Needed Next
            </p>
            <p className="mt-0.5 leading-relaxed text-[var(--muted)]">
              On the next screen, we request camera access exclusively for
              guided face scan and Government ID framing.
            </p>
          </div>
        </div>
      </div>

      {/* Primary Action Buttons */}
      <div className="space-y-3">
        {overallStatus === "VERIFIED" ? (
          <Link
            href="/onboarding/personal-info"
            className="v2-btn-primary w-full"
          >
            Continue to Personal Information
          </Link>
        ) : isFaceDone && !isDocDone ? (
          <Link
            href="/security-check/document-verification"
            className="v2-btn-primary w-full"
          >
            Continue to Government ID
          </Link>
        ) : isFaceDone && isDocDone ? (
          <Link
            href="/security-check/status"
            className="v2-btn-primary w-full"
          >
            View Verification Status
          </Link>
        ) : (
          <Link
            href="/security-check/face-scan"
            className="v2-btn-primary w-full"
          >
            Start Live Face Scan
          </Link>
        )}

        <div className="flex flex-col items-center justify-between gap-2 rounded-[12px] border border-[var(--line)] bg-[var(--sage)] px-4 py-3 text-xs sm:flex-row">
          <span className="text-[var(--muted)]">
            Already submitted your checks? Track live verification updates.
          </span>
          <Link
            href="/security-check/status"
            className="font-bold text-[var(--blue)] hover:underline"
          >
            View Verification Status →
          </Link>
        </div>
      </div>
    </div>
  );
}
