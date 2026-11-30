"use client";

import React from "react";
import Link from "next/link";
import { Date2Logo } from "@/components/auth/Date2Logo";
import { ProfileAccountMenu } from "@/components/auth/ProfileAccountMenu";
import { FRAME_TOKENS } from "@/lib/auth/frameTokens";

interface SecurityLayoutProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  backHref?: string;
  headerTitle?: string;
  eyebrow?: string;
  kicker?: string;
  topIcon?: React.ReactNode;
  compactCard?: boolean;
}

export function SecurityLayout({
  title,
  subtitle,
  children,
  backHref,
  headerTitle,
  eyebrow,
  kicker,
  topIcon,
  compactCard = false,
}: SecurityLayoutProps) {
  const containerMaxWidth = compactCard
    ? "min-[600px]:max-w-[440px]"
    : "max-w-5xl";

  return (
    <div
      className="relative flex min-h-dvh flex-col overflow-x-hidden px-4 py-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] font-sans text-[#2A2230] sm:px-6 lg:px-8"
      style={{ backgroundColor: FRAME_TOKENS.colors.canvas }}
    >
      {/* Top Bar */}
      <header
        className={`mx-auto flex w-full ${containerMaxWidth} items-center justify-between gap-4`}
      >
        <div className="flex items-center gap-3">
          {backHref && (
            <Link
              href={backHref}
              aria-label="Go back"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#E5E0E5] bg-white text-[#2A2230] transition-colors hover:bg-[#EFEAF0] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1A5FD9]/20"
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

          {!headerTitle && (
            <Link
              href="/security-check"
              className="inline-flex w-fit items-center rounded-[12px] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1A5FD9]/20"
            >
              <Date2Logo height={26} variant="gallery" />
            </Link>
          )}
        </div>

        {headerTitle && (
          <span className="text-[16px] font-semibold text-[#2A2230]">
            {headerTitle}
          </span>
        )}

        <div className="flex items-center gap-3">
          {eyebrow ? (
            <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#1A5FD9]">
              {eyebrow}
            </span>
          ) : (
            <ProfileAccountMenu theme="date2" />
          )}
        </div>
      </header>

      {/* Main Content Container */}
      <main
        className={`mx-auto my-5 flex w-full ${containerMaxWidth} flex-1 min-w-0 items-start justify-center sm:my-7`}
      >
        <section
          aria-labelledby="security-page-title"
          className="w-full min-w-0 min-[600px]:rounded-[24px] min-[600px]:border min-[600px]:border-[#E5E0E5] min-[600px]:bg-white min-[600px]:p-7 min-[600px]:shadow-sm"
        >
          {(topIcon || kicker || title || subtitle) && (
            <div>
              {topIcon && <div className="mb-4">{topIcon}</div>}

              {kicker && (
                <p className="mb-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#1A5FD9]">
                  {kicker}
                </p>
              )}

              {title && (
                <h1
                  id="security-page-title"
                  className="font-sans text-[28px] font-extrabold leading-[1.15] tracking-[-0.02em] text-[#2A2230]"
                >
                  {title}
                </h1>
              )}
              {subtitle && (
                <p className="mt-2 font-sans text-[14px] font-normal leading-relaxed text-[#6E6570]">
                  {subtitle}
                </p>
              )}
            </div>
          )}

          <div className={title || subtitle ? "mt-5" : ""}>{children}</div>
        </section>
      </main>
    </div>
  );
}
