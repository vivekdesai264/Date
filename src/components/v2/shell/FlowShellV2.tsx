"use client";

import React from "react";
import {
  ClientRouteGuard,
  type ClientGuardRequirement,
} from "@/components/v2/guards/ClientRouteGuard";

interface FlowShellV2Props {
  dark?: boolean;
  guard?: ClientGuardRequirement;
  wide?: boolean;
  children: React.ReactNode;
}

/**
 * Responsive shell for Auth, Verification & Onboarding:
 * - Mobile (< md): full width white surface with safe-area padding
 * - Tablet & Desktop (>= md): centered white card on --canvas (#F3F3EC) backdrop
 */
export function FlowShellV2({
  dark = false,
  guard = "app",
  wide = false,
  children,
}: FlowShellV2Props) {
  return (
    <ClientRouteGuard requirement={guard}>
      <div
        data-client-theme=""
        className={`v2-shell-min-h flex w-full flex-col items-center overflow-x-hidden px-5 pt-[max(1rem,env(safe-area-inset-top,0px))] pb-[max(1.25rem,env(safe-area-inset-bottom,0px))] md:px-6 md:py-8 ${
          dark
            ? "bg-[var(--ink)] text-[var(--white)]"
            : "bg-[var(--white)] text-[var(--ink)] md:bg-[var(--canvas)]"
        }`}
      >
        <div
          className={`flex w-full flex-1 flex-col justify-between md:my-auto md:flex-initial md:rounded-[24px] md:border md:p-8 ${
            wide ? "max-w-[560px] lg:max-w-[680px]" : "max-w-[480px] lg:max-w-[500px]"
          } ${
            dark
              ? "border-[var(--ink-border)] bg-[var(--ink)]"
              : "border-[var(--line)] bg-[var(--white)]"
          }`}
        >
          {children}
        </div>
      </div>
    </ClientRouteGuard>
  );
}
