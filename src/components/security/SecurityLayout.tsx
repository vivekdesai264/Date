"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { ProfileAccountMenu } from "@/components/auth/ProfileAccountMenu";
import { Date2Logo } from "@/components/auth/Date2Logo";
import { SegmentedProgress } from "@/components/v2/ui/PdfPrimitives";
import { authService } from "@/services/auth/authService";
import { profileService } from "@/services/profile/profileService";

interface SecurityLayoutProps {
  title: string;
  subtitle: string;
  children: React.ReactNode;
  backHref?: string;
  eyebrow?: string;
  stepCurrent?: number;
  stepTotal?: number;
  stepLabel?: string;
  wide?: boolean;
}

export function SecurityLayout({
  title,
  subtitle,
  children,
  backHref = "/home",
  eyebrow = "SECURITY VERIFICATION",
  stepCurrent,
  stepTotal = 4,
  stepLabel,
  wide = true,
}: SecurityLayoutProps) {
  const [showAccountMenu, setShowAccountMenu] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;

    async function checkSessionAndGate() {
      try {
        const session = await authService.getSession(controller.signal);
        if (!active || !session.authenticated || !session.user?.emailVerified) {
          return;
        }
        const info = await profileService
          .getPersonalInfo(controller.signal)
          .catch(() => null);
        if (active && info?.profileCompleted) {
          setShowAccountMenu(true);
        }
      } catch {
        // Leave Account menu hidden when unauthenticated
      }
    }

    void checkSessionAndGate();
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  return (
    <div
      data-client-theme=""
      className="relative flex min-h-[100dvh] flex-col overflow-x-hidden bg-[var(--white)] px-5 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] text-[var(--ink)] md:bg-[var(--canvas)] md:px-6 md:py-8"
    >
      <main className="mx-auto flex w-full flex-1 flex-col items-center justify-center">
        <section
          aria-labelledby="security-page-title"
          className={`flex w-full flex-1 flex-col justify-between md:flex-initial md:rounded-[24px] md:border md:border-[var(--line)] md:bg-[var(--white)] md:p-8 ${
            wide ? "max-w-[780px]" : "max-w-[500px]"
          }`}
        >
          <div>
            {/* Top Bar: Round back button left, centered date² wordmark, account menu right */}
            <header className="grid grid-cols-[44px_1fr_auto] items-center gap-3 pb-5">
              <div>
                {backHref ? (
                  <Link
                    href={backHref}
                    aria-label="Go back"
                    className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--sage)] text-[var(--ink)] transition-colors hover:bg-[var(--lime-soft)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </Link>
                ) : (
                  <div className="h-11 w-11" />
                )}
              </div>

              <div className="flex items-center justify-center">
                <Link
                  href="/home"
                  className="inline-flex min-h-[44px] items-center rounded-[10px] px-1 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]"
                >
                  <Date2Logo height={24} />
                </Link>
              </div>

              <div className="flex items-center justify-end">
                {showAccountMenu ? (
                  <ProfileAccountMenu theme="date2" />
                ) : (
                  <div className="h-11 w-11" />
                )}
              </div>
            </header>

            {/* Segmented Progress + Eyebrow */}
            {typeof stepCurrent === "number" ? (
              <div className="mb-4">
                <SegmentedProgress
                  currentStep={stepCurrent}
                  totalSteps={stepTotal}
                  eyebrow={eyebrow}
                  stepLabel={stepLabel}
                />
              </div>
            ) : (
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">
                  {eyebrow}
                </p>
                {stepLabel && (
                  <span className="text-[11px] font-bold tracking-[0.06em] text-[var(--blue)]">
                    {stepLabel}
                  </span>
                )}
              </div>
            )}

            <div className="border-b border-[var(--line)] pb-5">
              <h1
                id="security-page-title"
                className="text-[28px] font-extrabold leading-[1.15] tracking-[-0.02em] text-[var(--ink)] sm:text-[32px]"
              >
                {title}
              </h1>
              <p className="mt-1.5 text-[15px] font-normal leading-[1.45] text-[var(--muted)]">
                {subtitle}
              </p>
            </div>

            <div className="mt-6">{children}</div>
          </div>
        </section>
      </main>
    </div>
  );
}
