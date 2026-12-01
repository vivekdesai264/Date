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
    <div className="relative flex min-h-[100dvh] flex-col overflow-x-hidden bg-[#FBFBFB] px-6 py-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-[#1C2134] sm:py-8 lg:px-10">
      <header className="mx-auto flex w-full max-w-6xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link
            href="/security-check"
            aria-label="Back to Security Check"
            className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#E8F4F8] text-[#1C2134] transition-colors hover:bg-[#D6EEF8] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#B8DDF0]"
          >
            <ChevronLeft className="h-5 w-5" />
          </Link>
          <Link
            href="/home"
            className="inline-flex min-h-[48px] items-center rounded-[8px] px-1 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#B8DDF0]"
          >
            <Date2Logo height={24} />
          </Link>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <ol
            aria-label="Profile onboarding progress"
            className="flex flex-wrap items-center gap-1.5 rounded-[16px] border border-[#B8DDF0]/70 bg-white p-1.5 shadow-sm"
          >
            {ONBOARDING_STEPS.map((item) => {
              const isActive = item.step === currentStep;
              const isDone = item.step < currentStep;
              return (
                <li
                  key={item.step}
                  aria-current={isActive ? "step" : undefined}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-colors ${
                    isActive
                      ? "bg-[#1C2134] text-white shadow-sm"
                      : isDone
                        ? "bg-[#D6EEF8] text-[#1C2134]"
                        : "text-[#6B6D80]"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`flex h-4 w-4 items-center justify-center rounded-full text-[10px] ${
                      isActive
                        ? "bg-[#2ED8C8] text-[#1C2134]"
                        : isDone
                          ? "bg-[#1C2134] text-white"
                          : "bg-[#F6F6F3] text-[#6B6D80]"
                    }`}
                  >
                    {isDone ? "✓" : item.step}
                  </span>
                  <span>{item.label}</span>
                </li>
              );
            })}
          </ol>

          <ProfileAccountMenu theme="date2" />
        </div>
      </header>

      <main className="mx-auto my-6 w-full max-w-6xl flex-1 min-w-0 sm:my-7">
        {children}
      </main>
    </div>
  );
}
