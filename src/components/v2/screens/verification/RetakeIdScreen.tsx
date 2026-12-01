"use client";

import React from "react";
import { Button } from "@/components/v2/ui/Button";
import { Card } from "@/components/v2/ui/Card";
import { Header } from "@/components/v2/ui/Header";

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
        eyebrow="SECURITY CHECK"
        title="Retake your ID"
        subtitle="Glare on the back made some details hard to read."
        onBack={onBack}
      />

      <div className="space-y-[24px] py-[16px]">
        <div
          className="mx-auto flex h-[64px] w-[64px] items-center justify-center rounded-full text-[24px] font-semibold"
          style={{
            backgroundColor: "var(--pink-soft)",
            color: "var(--ink)",
          }}
        >
          !
        </div>

        <Card variant="mist" className="space-y-[4px]">
          <p className="text-[1rem] font-semibold leading-[1.5rem]">
            Get a clearer scan
          </p>
          <p
            className="text-[0.875rem] font-normal leading-[1.25rem]"
            style={{ color: "var(--slate)" }}
          >
            Use even light and keep the card flat.
          </p>
          <p
            className="text-[0.875rem] font-normal leading-[1.25rem]"
            style={{ color: "var(--slate)" }}
          >
            You only need to retake the back.
          </p>
        </Card>
      </div>

      <Button variant="primary" onClick={onRetakeBack}>
        Retake back of ID
      </Button>
    </div>
  );
}
