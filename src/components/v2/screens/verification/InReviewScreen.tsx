"use client";

import React from "react";
import { Clock } from "lucide-react";
import { Button } from "@/components/v2/ui/Button";
import { Header } from "@/components/v2/ui/Header";
import { HeroStatusBlock, InfoRowCard } from "@/components/v2/ui/PdfPrimitives";

interface InReviewScreenProps {
  onCheckStatus: () => void;
  onSimulateGlare: () => void;
  onBack: () => void;
}

export function InReviewScreen({
  onCheckStatus,
  onSimulateGlare,
  onBack,
}: InReviewScreenProps) {
  return (
    <div className="flex flex-1 flex-col justify-between gap-[24px]">
      <Header
        stepCurrent={4}
        stepTotal={4}
        stepLabel="04 / 04"
        eyebrow="SECURITY VERIFICATION"
        title="Verification pending"
        subtitle="We’ve received your selfie and ID. We’ll let you know when the review is finished."
        onBack={onBack}
      />

      <div className="space-y-3 py-2">
        <HeroStatusBlock
          variant="lime"
          eyebrow="IN REVIEW"
          title="Verification pending"
          description="We’ve received your selfie and ID. We’ll let you know when the review is finished."
          icon={<Clock className="h-5 w-5" />}
        />

        <InfoRowCard
          label="No action needed"
          description="You don’t need to submit your documents again."
        />
      </div>

      <div className="space-y-2.5">
        <Button variant="primary" onClick={onCheckStatus}>
          Check status
        </Button>
        <Button variant="secondary" onClick={onSimulateGlare}>
          Simulate glare (test retake)
        </Button>
      </div>
    </div>
  );
}
