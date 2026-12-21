"use client";

import React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function BackButton({
  onClick,
  dark = false,
  ariaLabel = "Go back",
}: {
  onClick: () => void;
  dark?: boolean;
  ariaLabel?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className={`inline-flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] sm:h-12 sm:w-12 ${
        dark
          ? "bg-[var(--ink-hover)] text-[var(--white)] hover:opacity-90"
          : "bg-[var(--sage)] text-[var(--ink)] hover:bg-[var(--lime-soft)]"
      }`}
    >
      <ChevronLeft className="h-5 w-5" />
    </button>
  );
}

export function SegmentedProgress({
  currentStep,
  totalSteps = 4,
  eyebrow,
  stepLabel,
  dark = false,
}: {
  currentStep: number;
  totalSteps?: number;
  eyebrow?: string;
  stepLabel?: string;
  dark?: boolean;
}) {
  const safeTotal = Math.max(1, totalSteps);
  const formattedLabel =
    stepLabel ??
    `${String(Math.min(currentStep, safeTotal)).padStart(2, "0")} / ${String(
      safeTotal
    ).padStart(2, "0")}`;

  return (
    <div className="w-full space-y-2">
      <div
        role="progressbar"
        aria-valuenow={currentStep}
        aria-valuemin={1}
        aria-valuemax={safeTotal}
        className="grid gap-1.5"
        style={{
          gridTemplateColumns: `repeat(${safeTotal}, minmax(0, 1fr))`,
        }}
      >
        {Array.from({ length: safeTotal }, (_, idx) => {
          const filled = idx < currentStep;
          return (
            <div
              key={idx}
              className={`h-1 rounded-full transition-colors duration-200 ${
                filled
                  ? "bg-[var(--lime)]"
                  : dark
                    ? "bg-[var(--ink-hover)]"
                    : "bg-[var(--line)]"
              }`}
            />
          );
        })}
      </div>

      {(eyebrow || stepLabel !== undefined) && (
        <div className="flex items-center justify-between gap-2">
          {eyebrow ? (
            <p
              className={`text-[11px] font-bold uppercase leading-4 tracking-[0.08em] ${
                dark ? "text-[var(--lime)]" : "text-[var(--muted)]"
              }`}
            >
              {eyebrow}
            </p>
          ) : (
            <span />
          )}
          <span
            className={`text-[11px] font-bold tracking-[0.06em] ${
              dark ? "text-[var(--lime)]" : "text-[var(--blue)]"
            }`}
          >
            {formattedLabel}
          </span>
        </div>
      )}
    </div>
  );
}

export function HeroStatusBlock({
  variant = "lime",
  eyebrow,
  title,
  description,
  icon,
  children,
}: {
  variant?: "lime" | "pink" | "sage";
  eyebrow?: string;
  title: string;
  description?: string;
  icon?: React.ReactNode;
  children?: React.ReactNode;
}) {
  const containerStyles =
    variant === "lime"
      ? "bg-[var(--lime-soft)] border-[var(--line)] text-[var(--ink)]"
      : variant === "pink"
        ? "bg-[var(--pink-soft)] border-[var(--pink)]/25 text-[var(--ink)]"
        : "bg-[var(--sage)] border-[var(--line)] text-[var(--ink)]";

  const chipStyles =
    variant === "lime"
      ? "bg-[var(--lime)] text-[var(--ink)]"
      : variant === "pink"
        ? "bg-[var(--white)] text-[var(--pink)]"
        : "bg-[var(--white)] text-[var(--ink)]";

  const eyebrowColor =
    variant === "pink" ? "text-[var(--pink)]" : "text-[var(--muted)]";

  return (
    <div
      className={`w-full space-y-3 rounded-[20px] border p-5 sm:p-6 ${containerStyles}`}
    >
      {icon && (
        <div
          className={`inline-flex h-11 w-11 items-center justify-center rounded-[12px] ${chipStyles}`}
        >
          {icon}
        </div>
      )}
      {eyebrow && (
        <p
          className={`text-[11px] font-bold uppercase tracking-[0.08em] ${eyebrowColor}`}
        >
          {eyebrow}
        </p>
      )}
      <h2 className="text-[22px] font-extrabold leading-[1.2] tracking-[-0.02em] text-[var(--ink)] sm:text-[24px]">
        {title}
      </h2>
      {description && (
        <p className="text-sm leading-relaxed text-[var(--muted)]">
          {description}
        </p>
      )}
      {children}
    </div>
  );
}

export function InfoRowCard({
  label,
  description,
  icon,
  trailing,
  showChevron = false,
  variant = "sage",
  onClick,
}: {
  label: string;
  description?: string;
  icon?: React.ReactNode;
  trailing?: React.ReactNode;
  showChevron?: boolean;
  variant?: "sage" | "pink" | "lime";
  onClick?: () => void;
}) {
  const tone =
    variant === "pink"
      ? "bg-[var(--pink-soft)] border-[var(--pink)]/25"
      : variant === "lime"
        ? "bg-[var(--lime-soft)] border-[var(--line)]"
        : "bg-[var(--sage)] border-[var(--line)]";

  const content = (
    <div className="flex w-full items-center justify-between gap-3">
      <div className="flex min-w-0 items-start gap-3">
        {icon && (
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[var(--white)] text-[var(--ink)]">
            {icon}
          </span>
        )}
        <div className="min-w-0">
          <p className="text-sm font-bold text-[var(--ink)]">{label}</p>
          {description && (
            <p className="mt-0.5 text-xs leading-relaxed text-[var(--muted)]">
              {description}
            </p>
          )}
        </div>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {trailing}
        {showChevron && (
          <ChevronRight className="h-4 w-4 text-[var(--muted)]" />
        )}
      </div>
    </div>
  );

  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`flex min-h-[56px] w-full items-center rounded-[12px] border p-4 text-left transition-colors hover:bg-[var(--lime-soft)] ${tone}`}
      >
        {content}
      </button>
    );
  }

  return (
    <div
      className={`flex min-h-[56px] w-full items-center rounded-[12px] border p-4 ${tone}`}
    >
      {content}
    </div>
  );
}

export function StatusChip({
  variant = "sage",
  children,
}: {
  variant?: "lime" | "pink" | "sage";
  children: React.ReactNode;
}) {
  const cls =
    variant === "lime"
      ? "bg-[var(--lime-soft)] text-[var(--success)]"
      : variant === "pink"
        ? "bg-[var(--pink-soft)] text-[var(--pink)]"
        : "bg-[var(--sage)] text-[var(--muted)]";

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${cls}`}
    >
      {children}
    </span>
  );
}
