"use client";

import React from "react";
import { AlertCircle } from "lucide-react";
import { Button } from "@/components/v2/ui/Button";
import { Header } from "@/components/v2/ui/Header";
import { HeroStatusBlock, InfoRowCard, StatusChip } from "@/components/v2/ui/PdfPrimitives";

interface RetakeIdScreenProps {
  onRetakeBack: () => void;
  onBack: () => void;
}

export function RetakeIdScreen({
  onRetakeBack,
  onBack,
}: RetakeIdScreenProps) {
  return (
    <div className="flex flex-1 flex-col justify-between gap-[24px]">
      <Header
        stepCurrent={3}
        stepTotal={4}
        stepLabel="03 / 04"
        eyebrow="SECURITY VERIFICATION"
        title="Retake your ID photos"
        subtitle="Glare hides part of the back of your ID. Try again without flash."
        onBack={onBack}
      />

      <div className="space-y-3 py-2">
        <HeroStatusBlock
          variant="pink"
          eyebrow="PHOTO QUALITY"
          title="Retake your ID photos"
          description="Use even light and keep the card flat. You only need to retake the back."
          icon={<AlertCircle className="h-5 w-5" />}
        />

        <div className="space-y-2">
          <InfoRowCard
            label="Sharpness"
            description="Text is readable"
            trailing={<StatusChip variant="lime">Passed</StatusChip>}
          />
          <InfoRowCard
            variant="pink"
            label="Glare"
            description="Reflection on back"
            trailing={<StatusChip variant="pink">Needs attention</StatusChip>}
          />
          <InfoRowCard
            label="Framing"
            description="All edges visible"
            trailing={<StatusChip variant="lime">Passed</StatusChip>}
          />
          <InfoRowCard
            label="Lighting"
            description="Even exposure"
            trailing={<StatusChip variant="lime">Passed</StatusChip>}
          />
        </div>
      </div>

      <Button variant="primary" onClick={onRetakeBack}>
        Retake photos
      </Button>
    </div>
  );
}
