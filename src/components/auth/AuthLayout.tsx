"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Date2InfoModal, type InfoModalKey } from "./Date2InfoModal";
import { Date2Logo } from "./Date2Logo";

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  /** Optional back destination matching AppBar back button. */
  backHref?: string;
}

export function AuthLayout({
  title,
  subtitle,
  children,
  footer,
  backHref = "/welcome",
}: AuthLayoutProps) {
  const [activeModal, setActiveModal] = useState<InfoModalKey>(null);

  return (
    <div
      data-client-theme=""
      className="relative flex min-h-[100dvh] flex-col overflow-x-hidden bg-[var(--white)] pb-[max(2rem,env(safe-area-inset-bottom))] text-[var(--ink)] md:bg-[var(--canvas)]"
    >
      {/* Top Header */}
      <header className="w-full border-b border-[var(--line)] bg-[var(--white)] px-4 py-3.5 pt-[max(0.875rem,env(safe-area-inset-top))] sm:px-8 sm:py-4 lg:px-12">
        <div className="flex w-full items-center justify-between gap-4">
          {/* Far Left: Back button + date² logo + tagline */}
          <div className="flex min-w-0 items-center gap-3 sm:gap-3.5">
            {backHref && (
              <Link
                href={backHref}
                aria-label="Go back"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--sage)] text-[var(--ink)] transition-colors hover:bg-[var(--lime-soft)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-5 w-5"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M15 18l-6-6 6-6" />
                </svg>
              </Link>
            )}

            <div className="flex min-w-0 items-center gap-4 sm:gap-8 lg:gap-12">
              <Link
                href="/welcome"
                className="inline-flex min-h-[40px] shrink-0 items-center rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]"
              >
                <Date2Logo height={26} />
              </Link>

              <span className="hidden truncate font-sans text-[11px] font-bold uppercase tracking-[0.09em] text-[var(--blue)] md:inline sm:text-xs">
                DATE SMART • CONNECT MEANINGFULLY
              </span>
            </div>
          </div>

          {/* Far Right: About, Features, Help + rounded outlined Login button */}
          <nav
            aria-label="Top navigation"
            className="flex shrink-0 items-center gap-3 font-sans text-xs font-medium text-[var(--muted)] sm:gap-6 sm:text-sm lg:gap-8"
          >
            <button
              type="button"
              onClick={() => setActiveModal("about")}
              className="min-h-[40px] cursor-pointer whitespace-nowrap rounded-lg px-1 text-[var(--muted)] transition-colors hover:text-[var(--ink)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]"
            >
              About
            </button>
            <button
              type="button"
              onClick={() => setActiveModal("features")}
              className="min-h-[40px] cursor-pointer whitespace-nowrap rounded-lg px-1 text-[var(--muted)] transition-colors hover:text-[var(--ink)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]"
            >
              Features
            </button>
            <button
              type="button"
              onClick={() => setActiveModal("help")}
              className="min-h-[40px] cursor-pointer whitespace-nowrap rounded-lg px-1 text-[var(--muted)] transition-colors hover:text-[var(--ink)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]"
            >
              Help
            </button>
            <Link
              href="/login"
              className="inline-flex min-h-[40px] items-center justify-center whitespace-nowrap rounded-full bg-[var(--sage)] px-4 py-1.5 text-xs font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--lime-soft)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] sm:px-5 sm:text-sm"
            >
              Login
            </Link>
          </nav>
        </div>
      </header>

      {/* Main Responsive Two-Column Workspace */}
      <main className="mx-auto my-6 flex w-full max-w-6xl flex-1 min-w-0 items-center justify-center px-5 sm:my-8 sm:px-8 lg:px-12">
        <div className="grid w-full min-w-0 items-start gap-8 lg:grid-cols-12 lg:items-center lg:gap-12">
          {/* Left Column: Sunlit Meadow Visual Card + Two White Feature Cards */}
          <aside className="order-2 flex min-w-0 flex-col gap-3.5 lg:order-1 lg:col-span-5">
            {/* Rounded Vertical Visual Meadow Card */}
            <div className="relative overflow-hidden rounded-[24px] border border-[var(--line)] bg-[var(--sage)] shadow-sm aspect-[4/4.35] min-h-[360px] sm:min-h-[410px]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/images/auth-meadow-showcase.jpg"
                alt="Couple running together across a sunlit green meadow"
                className="absolute inset-0 h-full w-full select-none object-cover object-[center_58%]"
              />

              {/* Subtle sky contrast veil at very top edge while keeping meadow vivid */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/20 via-transparent to-transparent"
              />

              {/* Overlaid Logo + Sticker Grid in Upper Sky */}
              <div className="relative z-10 flex flex-col items-center px-5 pt-6 text-center sm:pt-7">
                <Date2Logo height={48} className="mb-2.5 drop-shadow-sm" />

                <div
                  aria-label="Talk to real souls!"
                  className="inline-grid grid-cols-[auto_auto] gap-1.5"
                >
                  <span
                    style={{ background: "var(--landing-tile-gradient)" }}
                    className="flex items-center justify-center rounded-[10px] px-3.5 py-1 text-[19px] font-bold leading-[1.15] tracking-tight text-[var(--ink)] shadow-sm sm:px-4 sm:py-1.5 sm:text-[22px]"
                  >
                    Talk to
                  </span>

                  <span className="flex items-center justify-center rounded-[10px] bg-[var(--landing-tile-offwhite)] px-3.5 py-1 text-[19px] font-medium leading-[1.15] tracking-tight text-[var(--ink)] shadow-sm sm:px-4 sm:py-1.5 sm:text-[22px]">
                    real
                  </span>

                  <span className="flex items-center justify-center rounded-[10px] bg-[var(--landing-tile-blue)] px-3.5 py-1 text-[19px] font-bold leading-[1.15] tracking-tight text-[var(--white)] shadow-sm sm:px-4 sm:py-1.5 sm:text-[22px]">
                    souls!
                  </span>

                  <span
                    aria-hidden="true"
                    className="flex items-center justify-center gap-1 rounded-[10px] bg-[var(--landing-tile-pink)] px-3.5 py-1 text-[18px] leading-[1.15] shadow-sm sm:px-4 sm:py-1.5 sm:text-[21px]"
                  >
                    <span>💌</span>
                    <span>🫶</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Feature Card 1: Meaningful Connections */}
            <div className="flex items-start gap-3.5 rounded-[16px] border border-[var(--line)] bg-[var(--white)] p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[var(--pink-soft)] text-[var(--pink)]">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-4 w-4"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 21s-7-4.5-7-10a4.2 4.2 0 0 1 7-3.1A4.2 4.2 0 0 1 19 11c0 5.5-7 10-7 10Z" />
                </svg>
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[var(--ink)]">
                  Meaningful Connections
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-[var(--muted)]">
                  Discover people who appreciate who you are with authentic
                  affirmation.
                </p>
              </div>
            </div>

            {/* Feature Card 2: Verified & Safer Experiences */}
            <div className="flex items-start gap-3.5 rounded-[16px] border border-[var(--line)] bg-[var(--white)] p-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-[var(--lime-soft)] text-[var(--ink)]">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  className="h-4 w-4"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 3l7 3v5c0 5-3.5 8.5-7 10-3.5-1.5-7-5-7-10V6l7-3Z" />
                  <path d="m9.5 12 2 2 3.5-4" />
                </svg>
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-[var(--ink)]">
                  Verified &amp; Safer Experiences
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-[var(--muted)]">
                  Live biometric verification, mutual video consent, and privacy
                  shields.
                </p>
              </div>
            </div>
          </aside>

          {/* Right Column: Clean White Auth Card */}
          <section
            aria-labelledby="auth-page-title"
            className="order-1 mx-auto w-full max-w-[500px] lg:order-2 lg:col-span-7"
          >
            <div className="rounded-[24px] md:border md:border-[var(--line)] md:bg-[var(--white)] md:p-8">
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">
                ACCOUNT ACCESS
              </p>
              <h1
                id="auth-page-title"
                className="mt-1.5 text-[28px] font-extrabold leading-[1.15] tracking-[-0.02em] text-[var(--ink)] sm:text-[32px]"
              >
                {title}
              </h1>
              <p className="mt-1.5 text-[15px] font-normal leading-[1.45] text-[var(--muted)]">
                {subtitle}
              </p>

              <div className="mt-6">{children}</div>

              {footer && (
                <div className="mt-6 border-t border-[var(--line)] pt-5 text-center text-sm text-[var(--muted)]">
                  {footer}
                </div>
              )}
            </div>
          </section>
        </div>
      </main>

      <Date2InfoModal
        activeModal={activeModal}
        onClose={() => setActiveModal(null)}
      />
    </div>
  );
}
