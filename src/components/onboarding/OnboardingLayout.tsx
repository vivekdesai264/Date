"use client";

import React from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { ProfileAccountMenu } from "@/components/auth/ProfileAccountMenu";
import { Date2Logo } from "@/components/auth/Date2Logo";

interface OnboardingLayoutProps {
  currentStep: 1 | 2 | 3 | 4;
  children: React.ReactNode;
}

const ONBOARDING_STEPS = [
  { step: 1, label: "Identity" },
  { step: 2, label: "Meet" },
  { step: 3, label: "Interests" },
  { step: 4, label: "Photos" },
] as const;

export function OnboardingLayout({
  currentStep,
  children,
}: OnboardingLayoutProps) {
  return (
    <div className="relative flex min-h-[100dvh] flex-col overflow-x-hidden bg-[var(--white)] px-6 py-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-[var(--ink)] sm:py-8 lg:px-10">
      <header className="mx-auto flex w-full max-w-6xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/security-check"
            aria-label="Back to Security Check"
            className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--white)] text-[var(--ink)] transition-colors hover:bg-[var(--sage)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]"
          >
            <ChevronLeft className="h-5 w-5" />
          </Link>
          <Link
            href="/home"
            className="inline-flex min-h-[48px] items-center rounded-[12px] px-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]"
          >
            <Date2Logo height={24} />
          </Link>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-xs font-bold text-[var(--blue)]">
              0{currentStep} / 04
            </span>
            <ol
              aria-label="Profile onboarding progress"
              className="flex flex-wrap items-center gap-1.5 rounded-[16px] border border-[var(--line)] bg-[var(--white)] p-1.5"
            >
              {ONBOARDING_STEPS.map((item) => {
                const isActive = item.step === currentStep;
                const isDone = item.step < currentStep;
                return (
                  <li
                    key={item.step}
                    aria-current={isActive ? "step" : undefined}
                    className={`inline-flex items-center gap-1.5 rounded-[12px] px-3 py-1.5 text-xs font-semibold transition-colors ${
                      isActive
                        ? "bg-[var(--lime)] text-[var(--ink)]"
                        : isDone
                          ? "bg-[var(--blue)] text-[var(--white)]"
                          : "bg-[var(--sage)] text-[var(--muted)]"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold ${
                        isActive
                          ? "bg-[var(--ink)] text-[var(--white)]"
                          : isDone
                            ? "bg-[var(--white)] text-[var(--blue)]"
                            : "bg-[var(--white)] text-[var(--muted)]"
                      }`}
                    >
                      {isDone ? "✓" : item.step}
                    </span>
                    <span>{item.label}</span>
                  </li>
                );
              })}
            </ol>
          </div>

          <ProfileAccountMenu theme="date2" />
        </div>
      </header>

      {/* Segmented Blue Progress Bar */}
      <div className="mx-auto mt-4 grid w-full max-w-6xl grid-cols-4 gap-1.5">
        {ONBOARDING_STEPS.map((item) => (
          <div
            key={item.step}
            className={`h-1.5 rounded-full transition-colors ${
              item.step <= currentStep ? "bg-[var(--blue)]" : "bg-[var(--line)]"
            }`}
          />
        ))}
      </div>

      <main className="mx-auto my-6 w-full max-w-6xl flex-1 min-w-0 sm:my-7">
        {children}
      </main>
    </div>
  );
}
