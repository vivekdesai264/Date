"use client";

import React from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/v2/ui/Button";
import { Header } from "@/components/v2/ui/Header";
import { HeroStatusBlock, InfoRowCard } from "@/components/v2/ui/PdfPrimitives";

interface VerifiedScreenProps {
  onContinue: () => void;
  onBack: () => void;
}

export function VerifiedScreen({
  onContinue,
  onBack,
}: VerifiedScreenProps) {
  return (
    <div className="flex flex-1 flex-col justify-between gap-[24px]">
      <Header
        stepCurrent={4}
        stepTotal={4}
        stepLabel="04 / 04"
        eyebrow="SECURITY VERIFICATION"
        title="You’re verified"
        subtitle="Your identity check is complete. You can now finish setting up your profile."
        onBack={onBack}
      />

      <div className="space-y-3 py-2">
        <HeroStatusBlock
          variant="lime"
          eyebrow="VERIFIED"
          title="You’re verified"
          description="Your identity check is complete. You can now finish setting up your profile."
          icon={<Check className="h-5 w-5" strokeWidth={2.5} />}
        />

        <InfoRowCard
          label="Email, face scan and ID"
          description="All three checks are complete"
          trailing={<Check className="h-5 w-5 text-[var(--success)]" />}
        />
      </div>

      <Button variant="primary" onClick={onContinue}>
        Set up my profile
      </Button>
    </div>
  );
}
