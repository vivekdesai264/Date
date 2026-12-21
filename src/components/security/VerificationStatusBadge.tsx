"use client";

import React from "react";
import type {
  KycOverallStatus,
  StepVerificationStatus,
} from "@/services/security/types";

type AnyStatus = KycOverallStatus | StepVerificationStatus;

interface StatusMeta {
  label: string;
  classes: string;
  dotColor: string;
}

const STATUS_META: Record<AnyStatus, StatusMeta> = {
  NOT_STARTED: {
    label: "Not Started",
    classes: "border-[var(--line)] bg-[var(--sage)] text-[var(--muted)]",
    dotColor: "bg-[var(--muted)]",
  },
  CAMERA_PERMISSION_REQUIRED: {
    label: "Camera Permission Required",
    classes: "border-[var(--warning)]/30 bg-[var(--warning-soft)] text-[var(--warning)]",
    dotColor: "bg-[var(--warning)]",
  },
  FACE_SCAN_SUBMITTED: {
    label: "Face Scan Submitted",
    classes: "border-[var(--line)] bg-[var(--lime-soft)] text-[var(--ink)]",
    dotColor: "bg-[var(--blue)]",
  },
  DOCUMENT_SUBMITTED: {
    label: "Document Submitted",
    classes: "border-[var(--line)] bg-[var(--lime-soft)] text-[var(--ink)]",
    dotColor: "bg-[var(--blue)]",
  },
  SUBMITTED: {
    label: "Submitted",
    classes: "border-[var(--line)] bg-[var(--lime-soft)] text-[var(--ink)]",
    dotColor: "bg-[var(--blue)]",
  },
  VERIFICATION_PENDING: {
    label: "Verification Pending",
    classes: "border-[var(--line)] bg-[var(--lime-soft)] text-[var(--ink)]",
    dotColor: "bg-[var(--blue)]",
  },
  PENDING: {
    label: "Verification Pending",
    classes: "border-[var(--line)] bg-[var(--lime-soft)] text-[var(--ink)]",
    dotColor: "bg-[var(--blue)]",
  },
  VERIFIED: {
    label: "Verified",
    classes: "border-[var(--line)] bg-[var(--lime)] text-[var(--ink)]",
    dotColor: "bg-[var(--ink)]",
  },
  VERIFICATION_FAILED: {
    label: "Verification Failed",
    classes: "border-[var(--pink)]/30 bg-[var(--pink-soft)] text-[var(--pink)]",
    dotColor: "bg-[var(--pink)]",
  },
  FAILED: {
    label: "Verification Failed",
    classes: "border-[var(--pink)]/30 bg-[var(--pink-soft)] text-[var(--pink)]",
    dotColor: "bg-[var(--pink)]",
  },
  REJECTED: {
    label: "Rejected",
    classes: "border-[var(--pink)]/30 bg-[var(--pink-soft)] text-[var(--pink)]",
    dotColor: "bg-[var(--pink)]",
  },
  RETRY_REQUIRED: {
    label: "Retry Required",
    classes: "border-[var(--pink)]/30 bg-[var(--pink-soft)] text-[var(--pink)]",
    dotColor: "bg-[var(--pink)]",
  },
};

interface VerificationStatusBadgeProps {
  status: AnyStatus;
}

export function VerificationStatusBadge({
  status,
}: VerificationStatusBadgeProps) {
  const meta = STATUS_META[status] ?? STATUS_META.NOT_STARTED;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${meta.classes}`}
    >
      {status === "VERIFIED" ? (
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="currentColor"
          className="h-3.5 w-3.5 text-[var(--ink)]"
        >
          <path
            fillRule="evenodd"
            d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm3.857-9.809a.75.75 0 0 0-1.214-.882l-3.483 4.79-1.88-1.88a.75.75 0 1 0-1.06 1.061l2.5 2.5a.75.75 0 0 0 1.137-.089l4-5.5Z"
            clipRule="evenodd"
          />
        </svg>
      ) : status === "VERIFICATION_FAILED" ||
        status === "FAILED" ||
        status === "REJECTED" ? (
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="currentColor"
          className="h-3.5 w-3.5 text-[var(--pink)]"
        >
          <path
            fillRule="evenodd"
            d="M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM8.28 7.22a.75.75 0 0 0-1.06 1.06L8.94 10l-1.72 1.72a.75.75 0 1 0 1.06 1.06L10 11.06l1.72 1.72a.75.75 0 1 0 1.06-1.06L11.06 10l1.72-1.72a.75.75 0 0 0-1.06-1.06L10 8.94 8.28 7.22Z"
            clipRule="evenodd"
          />
        </svg>
      ) : (
        <span
          aria-hidden="true"
          className={`h-2 w-2 rounded-full ${meta.dotColor}`}
        />
      )}
      <span>{meta.label}</span>
    </span>
  );
}
