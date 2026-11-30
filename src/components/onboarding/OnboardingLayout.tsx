"use client";

import React from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { Date2Logo } from "@/components/auth/Date2Logo";
import { ProfileAccountMenu } from "@/components/auth/ProfileAccountMenu";
import { FRAME_TOKENS } from "@/lib/auth/frameTokens";

interface OnboardingLayoutProps {
  currentStep: number;
  totalSteps?: number;
  onBack?: () => void;
  wide?: boolean;
  children: React.ReactNode;
}

export function OnboardingLayout({
  currentStep,
  totalSteps = 6,
  onBack,
  wide = false,
  children,
}: OnboardingLayoutProps) {
  const progressPercent = Math.min(
    100,
    Math.max(0, Math.round((currentStep / totalSteps) * 100))
  );
  const maxWidthClass = wide
    ? "max-w-4xl"
    : "min-[600px]:max-w-[480px]";

  return (
    <div
      className="relative flex min-h-dvh flex-col overflow-x-hidden px-4 py-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] font-sans text-[#2A2230] sm:px-6"
      style={{ backgroundColor: FRAME_TOKENS.colors.canvas }}
    >
      {/* Top Bar */}
      <header
        className={`mx-auto flex w-full ${maxWidthClass} items-center justify-between gap-4`}
      >
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            aria-label="Previous step"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E5E0E5] bg-white text-[#2A2230] transition-colors hover:bg-[#EFEAF0]"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        ) : (
          <Link
            href="/security-check"
            aria-label="Back to Security Check"
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E5E0E5] bg-white text-[#2A2230] transition-colors hover:bg-[#EFEAF0]"
          >
            <ChevronLeft className="h-5 w-5" />
          </Link>
        )}

        <Link
          href="/onboarding/personal-info"
          className="inline-flex items-center rounded-[12px] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1A5FD9]/20"
        >
          <Date2Logo height={26} variant="gallery" />
        </Link>

        <ProfileAccountMenu theme="date2" />
      </header>

      {/* Progress Bar */}
      <div className={`mx-auto mt-4 w-full ${maxWidthClass} space-y-1.5`}>
        <p className="text-[13px] font-bold text-[#2A2230]">
          Step {currentStep} of {totalSteps}
        </p>
        <div className="h-1 w-full overflow-hidden rounded-full bg-[#E5E0E5]">
          <div
            className="h-full rounded-full bg-[#2A2230] transition-all duration-300"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
      </div>

      {/* Main Content */}
      <main className={`mx-auto my-5 w-full ${maxWidthClass} flex-1 min-w-0 sm:my-7`}>
        <div className="min-[600px]:rounded-[24px] min-[600px]:border min-[600px]:border-[#E5E0E5] min-[600px]:bg-white min-[600px]:p-7 min-[600px]:shadow-sm">
          {children}
        </div>
      </main>
    </div>
  );
}
