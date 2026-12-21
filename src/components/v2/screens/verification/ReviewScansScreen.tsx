"use client";

import React from "react";
import { FileText } from "lucide-react";
import { Button } from "@/components/v2/ui/Button";
import { Card } from "@/components/v2/ui/Card";
import { Header } from "@/components/v2/ui/Header";
import type { LocalScanAsset } from "@/lib/local/localDataLayer";

interface ReviewScansScreenProps {
  frontScan: LocalScanAsset | null;
  backScan: LocalScanAsset | null;
  onRetakeFront: () => void;
  onRetakeBack: () => void;
  onSubmit: () => void;
}

function ScanPreviewThumb({
  asset,
  alt,
}: {
  asset: LocalScanAsset | null;
  alt: string;
}) {
  if (asset?.previewUrl) {
    return (
      /* eslint-disable-next-line @next/next/no-img-element */
      <img
        src={asset.previewUrl}
        alt={alt}
        className="h-12 w-16 shrink-0 rounded-[8px] border border-[var(--sky-border)] object-cover"
      />
    );
  }
  if (asset?.isPdf) {
    return (
      <div
        style={{
          backgroundColor: "var(--mist)",
          borderColor: "var(--sky-border)",
          color: "var(--ink)",
        }}
        className="flex h-12 w-16 shrink-0 items-center justify-center rounded-[8px] border"
      >
        <FileText className="h-5 w-5" />
      </div>
    );
  }
  return null;
}

export function ReviewScansScreen({
  frontScan,
  backScan,
  onRetakeFront,
  onRetakeBack,
  onSubmit,
}: ReviewScansScreenProps) {
  const canSubmit = Boolean(frontScan && backScan);

  return (
    <div className="flex flex-1 flex-col justify-between gap-[24px]">
      <div className="space-y-[24px]">
        <Header
          stepCurrent={4}
          stepTotal={4}
          stepLabel="04 / 04"
          eyebrow="SECURITY VERIFICATION"
          title="Review your details"
          subtitle="Make sure both photos are readable and show the entire document."
          onBack={onRetakeBack}
        />

        <div className="space-y-[12px]">
          <Card variant="mist" className="flex items-center justify-between gap-[16px]">
            <div className="flex min-w-0 items-center gap-3">
              <ScanPreviewThumb asset={frontScan} alt="Front of ID preview" />
              <div className="min-w-0">
                <p className="text-[1rem] font-bold leading-[1.5rem] text-[var(--ink)]">
                  Front
                </p>
                <p className="truncate text-[0.875rem] font-normal leading-[1.25rem] text-[var(--muted)]">
                  {frontScan ? frontScan.fileName : "All corners visible"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRetakeFront}
              className="min-h-[48px] min-w-[48px] shrink-0 cursor-pointer rounded-[8px] px-3 text-[0.875rem] font-semibold leading-[1.25rem] text-[var(--blue)] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]"
            >
              Retake
            </button>
          </Card>

          <Card variant="mist" className="flex items-center justify-between gap-[16px]">
            <div className="flex min-w-0 items-center gap-3">
              <ScanPreviewThumb asset={backScan} alt="Back of ID preview" />
              <div className="min-w-0">
                <p className="text-[1rem] font-bold leading-[1.5rem] text-[var(--ink)]">
                  Back
                </p>
                <p className="truncate text-[0.875rem] font-normal leading-[1.25rem] text-[var(--muted)]">
                  {backScan ? backScan.fileName : "All corners visible"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onRetakeBack}
              className="min-h-[48px] min-w-[48px] shrink-0 cursor-pointer rounded-[8px] px-3 text-[0.875rem] font-semibold leading-[1.25rem] text-[var(--blue)] hover:underline focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]"
            >
              Retake
            </button>
          </Card>

          <Card variant="sky" className="space-y-[4px]">
            <p className="text-[1rem] font-bold leading-[1.5rem] text-[var(--ink)]">
              Check for blur or glare
            </p>
            <p className="text-[0.875rem] font-normal leading-[1.25rem] text-[var(--muted)]">
              If any details are hard to read, retake the affected side before
              submitting.
            </p>
          </Card>
        </div>
      </div>

      <Button variant="primary" disabled={!canSubmit} onClick={onSubmit}>
        Submit for review
      </Button>
    </div>
  );
}
