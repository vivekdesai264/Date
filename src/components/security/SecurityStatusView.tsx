"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { StatusBanner } from "@/components/auth/StatusBanner";
import { SubmitButton } from "@/components/auth/SubmitButton";
import {
  pushNotificationV2,
  readCompanionKycStatusV2,
} from "@/lib/v2/date2V2State";
import {
  isDevMockSimulationAllowed,
  simulateMockBackendKycApproval,
} from "@/services/security/mockSecurityService";
import {
  SecurityServiceError,
  securityService,
  type KycOverallStatus,
  type KycStatusResponse,
} from "@/services/security/securityService";
import { VerificationStatusBadge } from "./VerificationStatusBadge";

const ALL_STATUS_STEPS: readonly {
  key: KycOverallStatus;
  title: string;
  description: string;
}[] = [
  {
    key: "NOT_STARTED",
    title: "Not Started",
    description:
      "Begin by completing your Face Scan and Government ID verification.",
  },
  {
    key: "CAMERA_PERMISSION_REQUIRED",
    title: "Camera Permission Required",
    description:
      "Grant webcam access when prompted to take your live face photo.",
  },
  {
    key: "FACE_SCAN_SUBMITTED",
    title: "Face Scan Submitted",
    description: "Your face photo has been sent for backend verification.",
  },
  {
    key: "DOCUMENT_SUBMITTED",
    title: "Document Submitted",
    description:
      "Your government ID files have been sent for backend verification.",
  },
  {
    key: "VERIFICATION_PENDING",
    title: "Verification Pending",
    description: "Both checks are submitted and awaiting backend review.",
  },
  {
    key: "VERIFIED",
    title: "Verified",
    description:
      "Identity verification is complete. You can continue to Personal Information.",
  },
  {
    key: "VERIFICATION_FAILED",
    title: "Verification Failed",
    description: "One or more checks failed and require resubmission.",
  },
  {
    key: "REJECTED",
    title: "Rejected",
    description:
      "Submitted identity documents could not be verified. Please resubmit clearer photos.",
  },
  {
    key: "RETRY_REQUIRED",
    title: "Retry Required",
    description:
      "Additional capture clarity is required. Retry your live scan or document upload.",
  },
];

export function SecurityStatusView() {
  const router = useRouter();
  const [statusData, setStatusData] = useState<KycStatusResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSimulating, setIsSimulating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchStatus = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setError(null);
    try {
      const response = await securityService.getKycStatus(signal);
      setStatusData(response);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setError(
        err instanceof SecurityServiceError
          ? err.message
          : "Unable to retrieve your verification status."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void fetchStatus(controller.signal);
    return () => controller.abort();
  }, [fetchStatus]);

  const handleSimulateApproval = async () => {
    if (isSimulating || loading) return;
    setIsSimulating(true);
    setError(null);
    try {
      const updated = await simulateMockBackendKycApproval();
      setStatusData(updated);
      pushNotificationV2({
        id: `notif-kyc-verified-${Date.now()}`,
        title: "Identity Verification Approved (Demo)",
        message:
          "Your Demo Face Scan and Government ID checks passed. Personal Information is unlocked.",
        category: "safety",
        href: "/security-check/status",
      });
      await fetchStatus();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to simulate verification approval."
      );
    } finally {
      setIsSimulating(false);
    }
  };

  const currentOverall = statusData?.overallStatus ?? "NOT_STARTED";
  const isVerified = currentOverall === "VERIFIED";
  const companionKyc = readCompanionKycStatusV2();
  const canSimulateInDev =
    isDevMockSimulationAllowed() &&
    Boolean(statusData?.isMockResponse) &&
    currentOverall === "VERIFICATION_PENDING";

  return (
    <div className="space-y-6 font-helvetica">
      {error && (
        <StatusBanner
          variant="error"
          message={error}
          action={
            <button
              type="button"
              onClick={() => void fetchStatus()}
              className="text-xs font-bold underline underline-offset-2"
            >
              Retry
            </button>
          }
        />
      )}

      {isVerified ? (
        <div className="flex flex-col gap-4 rounded-[16px] border border-[var(--ink)] bg-[var(--lime-soft)] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--ink)]">
              YOU’RE VERIFIED
            </p>
            <p className="text-base font-semibold text-[var(--ink)]">
              Email, face scan and ID — All three checks are complete
            </p>
            <p className="text-xs text-[var(--muted)]">
              Your account is ready for profile setup.
            </p>
          </div>
          <Link
            href="/onboarding/personal-info"
            className="v2-btn-primary shrink-0"
          >
            Continue to personal info
          </Link>
        </div>
      ) : currentOverall === "RETRY_REQUIRED" ||
        currentOverall === "REJECTED" ||
        currentOverall === "VERIFICATION_FAILED" ? (
        <div className="flex flex-col gap-4 rounded-[16px] border border-[var(--magenta)] bg-[var(--magenta-soft)] p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--ink)]">
              RETAKE YOUR ID
            </p>
            <p className="text-base font-semibold text-[var(--ink)]">
              Get a clearer scan
            </p>
            <p className="text-xs text-[var(--muted)]">
              {statusData?.failureReason ??
                "Use even light and keep the card flat before resubmitting."}
            </p>
          </div>
          <Link
            href="/security-check/document-verification"
            className="v2-btn-primary shrink-0"
          >
            Retake ID scan
          </Link>
        </div>
      ) : (
        statusData?.isMockResponse && (
          <StatusBanner
            variant="info"
            message="Displaying local verification status. Connect the Date² backend service for live facial and government ID verification."
          />
        )
      )}

      {/* Overall Status Header Card */}
      <div className="flex flex-col gap-4 rounded-[16px] border border-[var(--line)] bg-[var(--sage)] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">
            Overall Verification Status
          </p>
          <p className="mt-1 text-base font-bold text-[var(--ink)]">
            {loading
              ? "Checking current status..."
              : ALL_STATUS_STEPS.find((s) => s.key === currentOverall)?.title ??
                "Status"}
          </p>
          <p className="mt-0.5 text-xs text-[var(--muted)]">
            {ALL_STATUS_STEPS.find((s) => s.key === currentOverall)
              ?.description ?? ""}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {!loading && <VerificationStatusBadge status={currentOverall} />}
          <button
            type="button"
            disabled={loading || isSimulating}
            onClick={() => void fetchStatus()}
            className="rounded-[10px] border border-[var(--line)] bg-[var(--white)] px-3 py-1.5 text-xs font-bold text-[var(--ink)] transition-colors hover:bg-[var(--lime-soft)] disabled:opacity-50"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Individual Check Breakdown */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-3 rounded-[16px] border border-[var(--line)] bg-[var(--white)] p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[var(--ink)]">Face Scan</h2>
            <VerificationStatusBadge
              status={statusData?.faceScan.status ?? "NOT_STARTED"}
            />
          </div>
          <p className="text-xs leading-relaxed text-[var(--muted)]">
            {statusData?.faceScan.message ?? "No face scan submitted yet."}
          </p>
          {statusData?.faceScan.status !== "VERIFIED" && (
            <Link
              href="/security-check/face-scan"
              className="inline-flex text-xs font-bold text-[var(--blue)] hover:underline"
            >
              {statusData?.faceScan.status === "FAILED" ||
              statusData?.faceScan.status === "REJECTED" ||
              statusData?.faceScan.status === "RETRY_REQUIRED"
                ? "Retry Face Scan →"
                : "Go to Face Scan →"}
            </Link>
          )}
        </div>

        <div className="space-y-3 rounded-[16px] border border-[var(--line)] bg-[var(--white)] p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-bold text-[var(--ink)]">
              Government ID Document
            </h2>
            <VerificationStatusBadge
              status={statusData?.documentVerification.status ?? "NOT_STARTED"}
            />
          </div>
          <p className="text-xs leading-relaxed text-[var(--muted)]">
            {statusData?.documentVerification.message ??
              "No identity document submitted yet."}
          </p>
          {statusData?.documentVerification.status !== "VERIFIED" && (
            <Link
              href="/security-check/document-verification"
              className="inline-flex text-xs font-bold text-[var(--blue)] hover:underline"
            >
              {statusData?.documentVerification.status === "FAILED" ||
              statusData?.documentVerification.status === "REJECTED" ||
              statusData?.documentVerification.status === "RETRY_REQUIRED"
                ? "Resubmit Document →"
                : "Go to Document Verification →"}
            </Link>
          )}
        </div>
      </div>

      {/* Development-Only Simulation Panel */}
      {canSimulateInDev && (
        <div className="flex flex-col gap-3 rounded-[16px] border border-[var(--line)] bg-[var(--lime-soft)] p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold text-[var(--ink)]">
              Development Testing Controls
            </p>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              Both checks are submitted. Simulate backend approval to mark Face
              Scan and Government ID as Verified and continue to Personal
              Information.
            </p>
          </div>
          <button
            type="button"
            disabled={isSimulating || loading}
            onClick={() => void handleSimulateApproval()}
            className="shrink-0 rounded-[10px] bg-[var(--lime)] px-4 py-2.5 text-xs font-bold text-[var(--ink)] transition-colors hover:bg-[var(--lime-hover)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSimulating
              ? "Simulating Approval..."
              : "Simulate Backend Approval"}
          </button>
        </div>
      )}

      {/* Status Reference List */}
      <div className="space-y-3 rounded-[16px] border border-[var(--line)] bg-[var(--sage)] p-4">
        <h3 className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">
          Verification Stages
        </h3>
        <div className="flex flex-wrap gap-2">
          {ALL_STATUS_STEPS.map((step) => {
            const active = step.key === currentOverall;
            return (
              <div
                key={step.key}
                className={`rounded-full border px-3 py-1 text-xs ${
                  active
                    ? "border-[var(--ink)] bg-[var(--lime)] font-bold text-[var(--ink)]"
                    : "border-[var(--line)] bg-[var(--white)] text-[var(--muted)]"
                }`}
              >
                {step.title}
              </div>
            );
          })}
        </div>
      </div>

      {/* Primary Navigation Actions */}
      <div className="flex flex-col gap-3 sm:flex-row">
        <SubmitButton
          type="button"
          variant="secondary"
          isLoading={loading}
          loadingText="Refreshing status..."
          onClick={() => void fetchStatus()}
        >
          Refresh Verification Status
        </SubmitButton>

        <SubmitButton
          type="button"
          disabled={!isVerified || loading}
          onClick={() => router.push("/onboarding/personal-info")}
        >
          Continue to Personal Information
        </SubmitButton>
      </div>

      {/* Independent Companion KYC Status Card */}
      <div className="flex flex-col gap-3 rounded-[16px] border border-[var(--line)] bg-[var(--sage)] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">
            OPTIONAL · COMPANION ESCROW PROGRAM
          </p>
          <p className="mt-1 text-sm font-bold text-[var(--ink)]">
            Companion KYC:{" "}
            {companionKyc.status === "demo_review"
              ? `Demo review (${companionKyc.referenceId ?? "Submitted"})`
              : companionKyc.status === "verified_demo"
                ? "Verified (Demo)"
                : "Not started"}
          </p>
          <p className="mt-0.5 text-xs text-[var(--muted)]">
            Separate from dating onboarding. ID numbers and photos are never persisted.
          </p>
        </div>
        <Link
          href="/security-check/companion-kyc"
          className="v2-btn-secondary shrink-0 text-xs"
        >
          Open Companion KYC
        </Link>
      </div>
    </div>
  );
}
