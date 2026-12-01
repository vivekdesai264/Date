"use client";

import React from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { ProfileAccountMenu } from "@/components/auth/ProfileAccountMenu";
import { Date2Logo } from "@/components/auth/Date2Logo";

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
  backHref = "/home",
}: SecurityLayoutProps) {
  return (
    <div className="relative flex min-h-[100dvh] flex-col overflow-x-hidden bg-[#FBFBFB] px-6 py-6 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-[#1C2134] sm:py-8 lg:px-10">
      {/* Minimal Top Bar: Left Back + Date2 Wordmark + Right Account Pill */}
      <header className="mx-auto flex w-full max-w-4xl items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          {backHref && (
            <Link
              href={backHref}
              aria-label="Go back"
              className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#E8F4F8] text-[#1C2134] transition-colors hover:bg-[#D6EEF8] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#B8DDF0]"
            >
              <ChevronLeft className="h-5 w-5" />
            </Link>
          )}

          <Link
            href="/home"
            className="inline-flex min-h-[48px] items-center rounded-[8px] px-1 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#B8DDF0]"
          >
            <Date2Logo height={24} />
          </Link>
        </div>

        <ProfileAccountMenu theme="date2" />
      </header>

      {/* Main Content Container */}
      <main className="mx-auto my-6 flex w-full max-w-4xl flex-1 min-w-0 items-start justify-center sm:my-8">
        <section
          aria-labelledby="security-page-title"
          className="w-full min-w-0 rounded-[24px] border border-[#B8DDF0]/70 bg-white p-5 shadow-card sm:p-8"
        >
          <div className="border-b border-[#B8DDF0]/50 pb-5">
            <div className="mb-2 h-1 w-8 rounded-full bg-[#2ED8C8]" />
            <h1
              id="security-page-title"
              className="text-2xl font-semibold tracking-tight text-[#1C2134] sm:text-[28px]"
            >
              {title}
            </h1>
            <p className="mt-1.5 text-sm font-normal leading-relaxed text-[#505A78]">
              {subtitle}
            </p>
          </div>

          <div className="mt-6">{children}</div>
        </section>
      </main>
    </div>
  );
}
