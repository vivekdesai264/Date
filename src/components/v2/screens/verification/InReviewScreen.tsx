"use client";

import React from "react";
import { Button } from "@/components/v2/ui/Button";
import { Card } from "@/components/v2/ui/Card";
import { Header } from "@/components/v2/ui/Header";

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
        eyebrow="SECURITY CHECK"
        title="Review in progress"
        subtitle="We’ll let you know when your ID is verified."
        onBack={onBack}
      />

      <div className="space-y-[24px] py-[16px]">
        <div
          className="mx-auto flex h-[64px] w-[64px] items-center justify-center rounded-full text-[24px] font-semibold"
          style={{
            backgroundColor: "var(--mist)",
            color: "var(--accent-purple)",
          }}
        >
          …
        </div>

        <Card variant="mist" className="space-y-[8px]">
          <p className="text-[1rem] font-semibold leading-[1.5rem]">
            Submitted for review
          </p>
          <ul
            className="space-y-[4px] text-[0.875rem] font-normal leading-[1.25rem]"
            style={{ color: "var(--slate)" }}
          >
            <li>Email verified</li>
            <li>Face scan verified</li>
            <li>Government ID under review</li>
          </ul>
        </Card>
      </div>

      <div className="space-y-[10px]">
        <Button variant="primary" onClick={onCheckStatus}>
          Check status
        </Button>
        <Button variant="mist" onClick={onSimulateGlare}>
          Simulate glare (test retake)
        </Button>
      </div>
    </div>
  );
}
