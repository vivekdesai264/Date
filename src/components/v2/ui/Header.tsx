"use client";

import React from "react";
import { BackButton, SegmentedProgress } from "./PdfPrimitives";
import { Logo } from "./Logo";

interface HeaderProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  dark?: boolean;
  onBack?: () => void;
  progressPercent?: number;
  stepCurrent?: number;
  stepTotal?: number;
  stepLabel?: string;
  accentBar?: boolean;
  hideBackSlot?: boolean;
}

export function Header({
  eyebrow,
  title,
  subtitle,
  dark = false,
  onBack,
  progressPercent,
  stepCurrent,
  stepTotal = 4,
  stepLabel,
  accentBar = false,
  hideBackSlot = false,
}: HeaderProps) {
  const computedStep =
    typeof stepCurrent === "number"
      ? stepCurrent
      : typeof progressPercent === "number"
        ? Math.max(1, Math.min(stepTotal, Math.round((progressPercent / 100) * stepTotal)))
        : undefined;

  return (
    <header className="w-full space-y-4">
      <div className="grid grid-cols-[44px_1fr_44px] items-center gap-3 sm:grid-cols-[48px_1fr_48px]">
        <div className="flex items-center justify-start">
          {onBack ? (
            <BackButton onClick={onBack} dark={dark} />
          ) : hideBackSlot ? (
            <div className="h-11 w-11 sm:h-12 sm:w-12" />
          ) : (
            <div className="h-11 w-11 sm:h-12 sm:w-12" />
          )}
        </div>

        <div className="flex items-center justify-center">
          <Logo height={24} inverted={dark} />
        </div>

        <div className="h-11 w-11 sm:h-12 sm:w-12" />
      </div>

      {typeof computedStep === "number" ? (
        <SegmentedProgress
          currentStep={computedStep}
          totalSteps={stepTotal}
          eyebrow={eyebrow}
          stepLabel={stepLabel}
          dark={dark}
        />
      ) : (
        <>
          {accentBar && (
            <div className="h-1 w-8 rounded-full bg-[var(--lime)]" />
          )}
          {eyebrow && (
            <p
              className={`text-[11px] font-bold uppercase leading-4 tracking-[0.08em] ${
                dark ? "text-[var(--lime)]" : "text-[var(--muted)]"
              }`}
            >
              {eyebrow}
            </p>
          )}
        </>
      )}

      <div className="space-y-1.5 text-left">
        <h1
          className={`text-[28px] font-extrabold leading-[1.15] tracking-[-0.02em] sm:text-[32px] ${
            dark ? "text-[var(--white)]" : "text-[var(--ink)]"
          }`}
        >
          {title}
        </h1>

        {subtitle && (
          <p
            className={`text-[15px] font-normal leading-[1.45] ${
              dark ? "text-[var(--line)]" : "text-[var(--muted)]"
            }`}
          >
            {subtitle}
          </p>
        )}
      </div>
    </header>
  );
}
