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
    <div
      data-client-theme=""
      className="relative flex min-h-[100dvh] flex-col overflow-x-hidden bg-[var(--white)] px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-[var(--ink)] md:bg-[var(--canvas)] md:px-8 md:py-7"
    >
      <div className="mx-auto w-full max-w-6xl space-y-4">
        <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center justify-between gap-3 sm:justify-start">
            <Link
              href="/security-check"
              aria-label="Back to Security Check"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--sage)] text-[var(--ink)] transition-colors hover:bg-[var(--lime-soft)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]"
            >
              <ChevronLeft className="h-5 w-5" />
            </Link>
            <Link
              href="/home"
              className="inline-flex min-h-[44px] items-center rounded-[10px] px-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]"
            >
              <Date2Logo height={24} />
            </Link>
            <div className="sm:hidden">
              <ProfileAccountMenu theme="date2" />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end">
            <ol
              aria-label="Profile onboarding progress"
              className="flex flex-wrap items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--white)] p-1"
            >
              {ONBOARDING_STEPS.map((item) => {
                const isActive = item.step === currentStep;
                const isDone = item.step < currentStep;
                return (
                  <li
                    key={item.step}
                    aria-current={isActive ? "step" : undefined}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                      isActive
                        ? "bg-[var(--lime)] font-bold text-[var(--ink)]"
                        : isDone
                          ? "bg-[var(--lime-soft)] text-[var(--ink)]"
                          : "bg-[var(--sage)] text-[var(--muted)]"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] font-bold ${
                        isActive
                          ? "bg-[var(--ink)] text-[var(--white)]"
                          : isDone
                            ? "bg-[var(--lime)] text-[var(--ink)]"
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

            <div className="hidden sm:block">
              <ProfileAccountMenu theme="date2" />
            </div>
          </div>
        </header>

        {/* Segmented Lime Progress Bar + Step Counter */}
        <div className="space-y-1.5">
          <div className="grid grid-cols-4 gap-1.5">
            {ONBOARDING_STEPS.map((item) => (
              <div
                key={item.step}
                className={`h-1 rounded-full transition-colors ${
                  item.step <= currentStep ? "bg-[var(--lime)]" : "bg-[var(--line)]"
                }`}
              />
            ))}
          </div>
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.08em]">
            <span className="text-[var(--muted)]">PROFILE ONBOARDING</span>
            <span className="tabular-nums text-[var(--blue)]">
              0{currentStep} / 04
            </span>
          </div>
        </div>
      </div>

      <main className="mx-auto my-5 w-full max-w-6xl flex-1 min-w-0 sm:my-6">
        {children}
      </main>
    </div>
  );
}
