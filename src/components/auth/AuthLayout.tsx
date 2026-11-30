"use client";

import React from "react";
import Link from "next/link";
import { FRAME_TOKENS } from "@/lib/auth/frameTokens";
import { Date2Logo } from "./Date2Logo";

interface AuthLayoutProps {
  title: string;
  subtitle: string;
  description?: string;
  eyebrow?: string;
  kicker?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  backHref?: string;
  headerBadge?: React.ReactNode;
  topRightAction?: React.ReactNode;
  hideCenteredLogo?: boolean;
}

export function AuthLayout({
  title,
  subtitle,
  description,
  eyebrow,
  kicker,
  children,
  footer,
  backHref = "/welcome",
  headerBadge,
  topRightAction,
  hideCenteredLogo = false,
}: AuthLayoutProps) {
  return (
    <div
      className="min-h-dvh flex flex-col overflow-x-hidden px-[20px] py-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] font-sans text-[#2A2230]"
      style={{ backgroundColor: FRAME_TOKENS.colors.canvas }}
    >
      {/* Top Bar */}
      <header className="mx-auto flex w-full min-[600px]:max-w-[440px] items-center justify-between gap-4">
        {backHref ? (
          <Link
            href={backHref}
            aria-label="Go back"
            className="inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#E5E0E5] bg-white text-[#2A2230] transition-colors hover:bg-[#EFEAF0] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1A5FD9]/20"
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
        ) : (
          <div className="h-12 w-12" />
        )}

        {topRightAction ? (
          topRightAction
        ) : eyebrow ? (
          <span className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#1A5FD9]">
            {eyebrow}
          </span>
        ) : null}
      </header>

      {/* Main Content */}
      <main className="mx-auto my-4 flex w-full min-[600px]:max-w-[440px] flex-1 min-w-0 items-center justify-center sm:my-6">
        <section aria-labelledby="auth-page-title" className="w-full min-w-0">
          <div className="min-[600px]:rounded-[24px] min-[600px]:border min-[600px]:border-[#E5E0E5] min-[600px]:bg-white min-[600px]:p-7 min-[600px]:shadow-sm">
            {!hideCenteredLogo && (
              <div className="mb-5 flex justify-center">
                <Link
                  href="/welcome"
                  className="inline-flex items-center rounded-[12px] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1A5FD9]/20"
                >
                  <Date2Logo height={34} variant="gallery" />
                </Link>
              </div>
            )}

            {headerBadge && <div className="mb-4">{headerBadge}</div>}

            {kicker && (
              <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#1A5FD9]">
                {kicker}
              </p>
            )}
            <h1
              id="auth-page-title"
              className="font-sans text-[28px] font-extrabold leading-[1.15] tracking-[-0.02em] text-[#2A2230]"
            >
              {title}
            </h1>
            <p className="mt-1.5 font-sans text-[15px] font-semibold leading-snug text-[#2A2230]">
              {subtitle}
            </p>
            {description && (
              <p className="mt-1 font-sans text-[14px] font-normal leading-relaxed text-[#6E6570]">
                {description}
              </p>
            )}

            <div className="mt-5">{children}</div>

            {footer && (
              <div className="mt-6 pt-4 text-center font-sans text-[14px] text-[#6E6570]">
                {footer}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
