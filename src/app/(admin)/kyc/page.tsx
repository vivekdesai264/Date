"use client";

import React from "react";
import { ModulePlaceholder } from "@/components/common/ModulePlaceholder";

export default function KycPage() {
  return (
    <ModulePlaceholder
      moduleName="M1: KYC Companion Review Queue"
      stageName="Coming in Stage 5"
      weeks="Weeks 11–12"
      description="Prioritized companion verification queue displaying OCR data and match confidence scores with zero raw biometric selfie exposure."
      features={[
        "Government ID OCR field extraction & validation (Aadhaar, PAN, Voter ID, Passport)",
        "Automated liveness and face match confidence score indicators (0.00–1.00)",
        "Strict regulatory masking (only last-4 digits of ID shown)",
        "Approval & Rejection modals requiring mandatory justification reason codes",
        "Immutable audit logging of every operator decision",
        "NON-NEGOTIABLE: Zero raw biometric selfies ever requested, rendered, or cached",
      ]}
    />
  );
}
