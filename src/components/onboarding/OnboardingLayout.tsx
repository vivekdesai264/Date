"use client";

import React from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { ProfileAccountMenu } from "@/components/auth/ProfileAccountMenu";
import { Date2Logo } from "@/components/auth/Date2Logo";
import { SubscriptionLinkPill } from "@/components/v2/SubscriptionFlowSelector";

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
    <div className="relative flex min-h-[100dvh] flex-col overflow-x-hidden bg-[var(--warm-canvas)] px-5 py-5 pt-[max(1.25rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-[var(--ink)] sm:px-8 sm:py-6 lg:px-12">
      <header className="mx-auto flex w-full max-w-7xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
        <div className="flex shrink-0 items-center gap-3.5">
          <Link
            href="/security-check"
            aria-label="Back to Security Check"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--white)] text-[var(--ink)] shadow-sm transition-colors hover:bg-[var(--sage)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]"
          >
            <ChevronLeft className="h-5 w-5" />
          </Link>
          <Link
            href="/home"
            className="inline-flex min-h-[44px] items-center rounded-[12px] px-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]"
          >
            <Date2Logo height={26} />
          </Link>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 sm:justify-end sm:gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <span className="whitespace-nowrap text-xs font-bold tabular-nums text-[var(--blue)]">
              0{currentStep} / 04
            </span>
            <ol
              aria-label="Profile onboarding progress"
              className="flex flex-wrap items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--white)] p-1.5 shadow-sm"
            >
              {ONBOARDING_STEPS.map((item) => {
                const isActive = item.step === currentStep;
                const isDone = item.step < currentStep;
                return (
                  <li
                    key={item.step}
                    aria-current={isActive ? "step" : undefined}
                    className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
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

          <SubscriptionLinkPill
            variant="compact"
            showFullPlansLink={false}
          />
          <ProfileAccountMenu theme="date2" />
        </div>
      </header>

      {/* Segmented Blue Progress Bar */}
      <div className="mx-auto mt-4 grid w-full max-w-7xl grid-cols-4 gap-2">
        {ONBOARDING_STEPS.map((item) => (
          <div
            key={item.step}
            className={`h-1.5 rounded-full shadow-sm transition-colors ${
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
