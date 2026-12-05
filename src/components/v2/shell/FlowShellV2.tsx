"use client";

import React from "react";
import {
  ClientRouteGuard,
  type ClientGuardRequirement,
} from "@/components/v2/guards/ClientRouteGuard";

interface FlowShellV2Props {
  dark?: boolean;
  guard?: ClientGuardRequirement;
  children: React.ReactNode;
}

/**
 * Responsive shell for Verification & Onboarding (Groups A & B):
 * - Mobile (<600px): full width, 24px side margins, exact PDF look
 * - Tablet (600–1023px): centered column max-width 560px
 * - Desktop (>=1024px): centered card max-width 640px on warm-paper/ink canvas
 */
export function FlowShellV2({
  dark = false,
  guard = "app",
  children,
}: FlowShellV2Props) {
  return (
    <ClientRouteGuard requirement={guard}>
      <div
        style={{
          backgroundColor: dark ? "var(--dark-canvas)" : "var(--paper)",
          color: dark ? "var(--white)" : "var(--ink)",
          fontFamily: "var(--font-v2)",
        }}
        className="v2-shell-min-h v2-safe-x v2-safe-y flex w-full flex-col items-center overflow-x-hidden min-[600px]:py-[32px] [@media(max-height:520px)]:py-[16px]"
      >
        <div
          style={{
            backgroundColor: dark ? "var(--dark-canvas)" : "var(--paper)",
            borderColor: dark ? "var(--ink-border)" : "var(--sky-border)",
          }}
          className="flex w-full max-w-[560px] flex-1 flex-col justify-between min-[600px]:my-auto min-[600px]:flex-initial min-[600px]:rounded-[24px] min-[600px]:border min-[600px]:p-[32px] lg:max-w-[640px] [@media(max-height:520px)]:my-0"
        >
          {children}
        </div>
      </div>
    </ClientRouteGuard>
  );
}
