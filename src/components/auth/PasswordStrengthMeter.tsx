"use client";

import React from "react";
import {
  PASSWORD_MIN_LENGTH,
  evaluatePasswordStrength,
} from "@/lib/validation/authValidation";

interface PasswordStrengthMeterProps {
  password: string;
}

const SCORE_BAR_COLORS: Record<number, string> = {
  0: "bg-[var(--line)]",
  1: "bg-[var(--pink)]",
  2: "bg-[var(--warning)]",
  3: "bg-[var(--blue)]",
  4: "bg-[var(--lime)]",
};

const SCORE_TEXT_COLORS: Record<number, string> = {
  0: "text-[var(--muted)]",
  1: "text-[var(--pink)]",
  2: "text-[var(--warning)]",
  3: "text-[var(--blue)]",
  4: "text-[var(--ink)]",
};

export function PasswordStrengthMeter({ password }: PasswordStrengthMeterProps) {
  const { score, label, criteria } = evaluatePasswordStrength(password);

  if (!password) {
    return null;
  }

  const rules = [
    {
      key: "len",
      met: criteria.minLength,
      text: `Minimum ${PASSWORD_MIN_LENGTH} characters`,
    },
    {
      key: "upper",
      met: criteria.hasUppercase,
      text: "At least one uppercase letter (A-Z)",
    },
    {
      key: "num",
      met: criteria.hasNumber,
      text: "At least one number (0-9)",
    },
    {
      key: "sym",
      met: criteria.hasSpecial,
      text: "At least one special character (!@#$...)",
    },
  ];

  return (
    <div
      className="mt-2.5 rounded-[12px] border border-[var(--line)] bg-[var(--sage)] p-3.5"
      aria-live="polite"
    >
      <div className="flex items-center justify-between text-xs">
        <span className="font-bold text-[var(--ink)]">Password Strength</span>
        <span className={`font-bold ${SCORE_TEXT_COLORS[score]}`}>{label}</span>
      </div>

      <div className="mt-2 grid grid-cols-4 gap-1.5" role="presentation">
        {[1, 2, 3, 4].map((segment) => {
          const active = score >= segment;
          return (
            <div
              key={segment}
              className={`h-1.5 rounded-full transition-colors duration-200 ${
                active ? SCORE_BAR_COLORS[score] : "bg-[var(--white)]"
              }`}
            />
          );
        })}
      </div>

      <ul className="mt-3 space-y-1.5 text-xs">
        {rules.map((rule) => (
          <li
            key={rule.key}
            className={`flex items-center gap-2 ${
              rule.met ? "font-bold text-[var(--ink)]" : "text-[var(--muted)]"
            }`}
          >
            <span
              aria-hidden="true"
              className={`inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] ${
                rule.met
                  ? "bg-[var(--lime)] text-[var(--ink)]"
                  : "border border-[var(--line)] bg-[var(--white)] text-transparent"
              }`}
            >
              ✓
            </span>
            <span>{rule.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
