"use client";

import React from "react";
import { Check } from "lucide-react";
import { Button } from "@/components/v2/ui/Button";
import { Card } from "@/components/v2/ui/Card";
import { Header } from "@/components/v2/ui/Header";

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
        eyebrow="SECURITY CHECK"
        title="You’re verified"
        subtitle="Your account is ready for profile setup."
        onBack={onBack}
      />

      <div className="space-y-[24px] py-[16px]">
        <div
          className="mx-auto flex h-[64px] w-[64px] items-center justify-center rounded-full"
          style={{
            backgroundColor: "var(--lime-soft)",
            color: "#1D6B3A",
          }}
        >
          <Check className="h-7 w-7" strokeWidth={2.5} />
        </div>

        <Card variant="paper" className="flex items-center justify-between gap-[16px]">
          <div className="min-w-0">
            <p className="text-[1rem] font-semibold leading-[1.5rem]">
              Email, face scan and ID
            </p>
            <p
              className="text-[0.875rem] font-normal leading-[1.25rem]"
              style={{ color: "var(--muted)" }}
            >
              All three checks are complete
            </p>
          </div>
          <Check className="h-5 w-5 shrink-0" style={{ color: "var(--accent-purple)" }} />
        </Card>
      </div>

      <Button variant="primary" onClick={onContinue}>
        Continue to personal info
      </Button>
    </div>
  );
}
