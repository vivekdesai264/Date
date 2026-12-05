"use client";

import React from "react";
import { ChevronLeft } from "lucide-react";
import { Logo } from "./Logo";

interface HeaderProps {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  dark?: boolean;
  onBack?: () => void;
  progressPercent?: number;
  accentBar?: boolean;
  hideBackSlot?: boolean;
}

export function Header({
  eyebrow,
  title,
  subtitle,
  dark = false,
  onBack,
  progressPercent,
  accentBar = false,
  hideBackSlot = false,
}: HeaderProps) {
  return (
    <header
      className="w-full space-y-4"
      style={{ fontFamily: "var(--font-v2)" }}
    >
      <div className="flex items-center justify-between gap-4">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            aria-label="Go back"
            style={{
              minWidth: "var(--touch-min)",
              minHeight: "var(--touch-min)",
              backgroundColor: dark ? "var(--ink-border)" : "var(--mist)",
              color: dark ? "var(--white)" : "var(--ink)",
            }}
            className="inline-flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full transition-opacity hover:opacity-85 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sky-border)]"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        ) : hideBackSlot ? (
          <div />
        ) : (
          <div className="h-12 w-12 shrink-0" />
        )}

        <Logo height={22} inverted={dark} />
      </div>

      {accentBar && (
        <div
          className="h-1 w-8 rounded-full"
          style={{ backgroundColor: "var(--accent-bar)" }}
        />
      )}

      {typeof progressPercent === "number" && (
        <div
          className="h-1 w-full overflow-hidden rounded-full"
          style={{
            backgroundColor: dark ? "var(--ink-border)" : "var(--sky)",
          }}
        >
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${progressPercent}%`,
              backgroundColor: dark ? "var(--aqua)" : "var(--ink)",
            }}
          />
        </div>
      )}

      <div className="space-y-2 text-left">
        {eyebrow && (
          <p
            className="text-[0.75rem] font-semibold uppercase leading-[1rem] tracking-[0.08em]"
            style={{
              color: dark ? "var(--on-ink-muted)" : "var(--accent-purple)",
            }}
          >
            {eyebrow}
          </p>
        )}

        <h1
          className="text-[1.75rem] min-[360px]:text-[2rem] font-semibold leading-[2.25rem] tracking-[-0.02em]"
          style={{
            color: dark ? "var(--white)" : "var(--ink)",
          }}
        >
          {title}
        </h1>

        {subtitle && (
          <p
            className="text-[1rem] font-normal leading-[1.5rem]"
            style={{
              color: dark ? "var(--on-ink-muted)" : "var(--slate)",
            }}
          >
            {subtitle}
          </p>
        )}
      </div>
    </header>
  );
}
