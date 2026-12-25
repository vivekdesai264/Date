"use client";

import React from "react";

interface FormFieldProps {
  id: string;
  label: string;
  error?: string | null;
  hint?: string;
  rightAccessory?: React.ReactNode;
  required?: boolean;
  labelVariant?: "eyebrow" | "sentence";
  showRequiredMark?: boolean;
  children: React.ReactNode;
}

export function FormField({
  id,
  label,
  error,
  hint,
  rightAccessory,
  required = false,
  labelVariant = "eyebrow",
  showRequiredMark = true,
  children,
}: FormFieldProps) {
  const labelClasses =
    labelVariant === "sentence"
      ? "block text-[13px] font-semibold text-[var(--d2-ink,var(--ink))]"
      : "block text-[11px] font-bold uppercase tracking-[0.11em] text-[var(--ink)]";

  return (
    <div className="space-y-1.5 font-helvetica">
      <div className="flex items-center justify-between gap-2">
        <label htmlFor={id} className={labelClasses}>
          {label}
          {required && showRequiredMark && (
            <span aria-hidden="true" className="ml-0.5 text-[var(--danger)]">
              *
            </span>
          )}
        </label>
        {rightAccessory}
      </div>

      {children}

      {error ? (
        <div
          id={`${id}-error`}
          role="alert"
          className="flex items-start gap-2 rounded-[10px] border border-[var(--pink)]/25 bg-[var(--pink-soft)] px-3 py-2 text-xs font-semibold text-[var(--pink)]"
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 20 20"
            fill="currentColor"
            className="mt-0.5 h-3.5 w-3.5 shrink-0"
          >
            <path
              fillRule="evenodd"
              d="M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-8-5a.75.75 0 0 1 .75.75v4.5a.75.75 0 0 1-1.5 0v-4.5A.75.75 0 0 1 10 5Zm0 10a1 1 0 1 0 0-2 1 1 0 0 0 0 2Z"
              clipRule="evenodd"
            />
          </svg>
          <span>{error}</span>
        </div>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-[var(--muted)]">
          {hint}
        </p>
      ) : null}
    </div>
  );
}
