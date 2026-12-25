"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Date2InfoModal, type InfoModalKey } from "./Date2InfoModal";
import { Date2Logo } from "./Date2Logo";

interface AuthBannerLayoutProps {
  headerBadge?: React.ReactNode;
  eyebrow?: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}

export function AuthBannerLayout({
  headerBadge,
  eyebrow = "WELCOME TO DATE²",
  title,
  subtitle,
  children,
  footer,
}: AuthBannerLayoutProps) {
  const [activeModal, setActiveModal] = useState<InfoModalKey>(null);

  return (
    <div
      data-client-theme=""
      data-date2-theme="discover"
      className="d2-auth-banner flex min-h-[100dvh] flex-col overflow-x-hidden bg-[var(--d2-canvas)] text-[var(--d2-ink)]"
    >
      {/* Top Minimal Header Bar */}
      <header className="w-full px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-3 sm:px-8 sm:pt-5 sm:pb-3.5 lg:px-10">
        <div className="mx-auto flex w-full max-w-[1320px] items-center justify-between gap-4">
          <Link
            href="/welcome"
            aria-label="Date² Welcome"
            className="inline-flex min-h-[44px] shrink-0 items-center rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--d2-blue)]"
          >
            <Date2Logo
              height={26}
              className="dark:brightness-0 dark:invert"
            />
          </Link>

          <button
            type="button"
            onClick={() => setActiveModal("help")}
            className="inline-flex min-h-[44px] cursor-pointer items-center whitespace-nowrap rounded-lg px-2 text-xs font-medium text-[var(--d2-muted)] transition-colors hover:text-[var(--d2-ink)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--d2-blue)] sm:text-sm"
          >
            Help center
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto flex w-full max-w-[1320px] flex-1 min-w-0 flex-col px-4 sm:px-8 lg:px-10">
        {/* Rounded Sunlit Meadow Banner */}
        <div className="relative h-[150px] w-full overflow-hidden rounded-[18px] bg-[var(--d2-muted-fill)] sm:h-[210px] sm:rounded-[22px] md:h-[235px] lg:h-[248px]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/hero-meadow.jpg"
            alt="Couple running joyfully across green hills under a bright sky"
            className="pointer-events-none h-full w-full scale-[1.22] select-none object-cover object-[46%_64%]"
          />

          {/* Soft Bottom Canvas Feather Fade */}
          <div
            aria-hidden="true"
            style={{
              background:
                "linear-gradient(to top, var(--d2-canvas) 0%, color-mix(in srgb, var(--d2-canvas) 82%, transparent) 24%, transparent 58%)",
            }}
            className="pointer-events-none absolute inset-x-0 bottom-0 h-[52%]"
          />
        </div>

        {/* Centered Form Stack */}
        <section
          aria-labelledby="auth-banner-title"
          className="mx-auto flex w-full max-w-[540px] flex-1 min-w-0 flex-col justify-start pt-5 pb-6 sm:pt-6 sm:pb-8"
        >
          <div className="text-center">
            {headerBadge && (
              <div className="mb-2.5 flex justify-center">{headerBadge}</div>
            )}
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--d2-muted)]">
              {eyebrow}
            </p>
            <h1
              id="auth-banner-title"
              className="mt-1.5 text-[32px] font-bold leading-[1.12] tracking-[-0.025em] text-[var(--d2-ink)] sm:text-[40px]"
            >
              {title}
            </h1>
            <p className="mt-1.5 text-sm text-[var(--d2-muted)] sm:text-[15px]">
              {subtitle}
            </p>
          </div>

          <div className="mt-6 w-full">{children}</div>

          {footer && (
            <div className="mt-4 text-center text-xs text-[var(--d2-muted)] sm:text-[13px]">
              {footer}
            </div>
          )}
        </section>
      </main>

      {/* Subtle Bottom Legal Footer */}
      <footer className="mt-auto w-full border-t border-[var(--d2-hairline)] px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-8 lg:px-10">
        <div className="mx-auto flex w-full max-w-[1320px] flex-wrap items-center justify-between gap-4 text-xs text-[var(--d2-muted)]">
          <span>© date²</span>
          <div className="flex items-center gap-6">
            <Link
              href="/terms"
              className="inline-flex min-h-[32px] items-center transition-colors hover:text-[var(--d2-ink)] hover:underline underline-offset-4"
            >
              Terms
            </Link>
            <Link
              href="/privacy-policy"
              className="inline-flex min-h-[32px] items-center transition-colors hover:text-[var(--d2-ink)] hover:underline underline-offset-4"
            >
              Privacy Policy
            </Link>
          </div>
        </div>
      </footer>

      <Date2InfoModal
        activeModal={activeModal}
        onClose={() => setActiveModal(null)}
      />
    </div>
  );
}
