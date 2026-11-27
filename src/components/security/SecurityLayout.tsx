"use client";

import React from "react";
import Link from "next/link";
import { Date2Logo } from "@/components/auth/Date2Logo";
import { ProfileAccountMenu } from "@/components/auth/ProfileAccountMenu";

interface SecurityLayoutProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  backHref?: string;
}

export function SecurityLayout({
  title,
  subtitle,
  children,
  backHref,
}: SecurityLayoutProps) {
  return (
    <div className="date2-auth-backdrop relative flex min-h-[100dvh] flex-col overflow-x-hidden px-4 py-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] font-helvetica text-date2-ink sm:px-6 sm:py-8 lg:px-10">
      {/* Minimal Top Bar: Left Logo + Right Account Pill */}
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {backHref && (
            <Link
              href={backHref}
              aria-label="Go back"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-date2-border bg-date2-white text-date2-charcoal shadow-sm transition-colors hover:bg-date2-lavenderMist hover:text-date2-midnight focus:outline-none focus-visible:ring-4 focus-visible:ring-date2-paleLavender"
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

          <Link
            href="/security-check"
            className="inline-flex w-fit items-center rounded-xl focus:outline-none focus-visible:ring-4 focus-visible:ring-date2-paleLavender"
          >
            <Date2Logo height={24} showContainer={false} />
          </Link>
        </div>

        <ProfileAccountMenu theme="date2" />
      </header>

      {/* Main Content Container */}
      <main className="mx-auto my-6 flex w-full max-w-4xl flex-1 items-start justify-center sm:my-8">
        <section
          aria-labelledby="security-page-title"
          className="w-full rounded-[24px] border border-date2-border bg-date2-white p-5 shadow-indigoCard sm:p-8"
        >
          <div className="border-b border-date2-border pb-5">
            <h1
              id="security-page-title"
              className="font-helvetica text-2xl font-bold tracking-tight text-date2-ink sm:text-[28px]"
            >
              {title}
            </h1>
            <p className="mt-1.5 font-helvetica text-sm font-normal leading-relaxed text-date2-slate">
              {subtitle}
            </p>
          </div>

          <div className="mt-6">{children}</div>
        </section>
      </main>
    </div>
  );
}
