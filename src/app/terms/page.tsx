import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Terms of Service — Date²",
  description: "Date² Terms of Service & community safety guidelines.",
};

export default function TermsPage() {
  return (
    <main
      data-date2-theme="discover"
      className="min-h-[100dvh] bg-[var(--d2-canvas)] px-4 py-8 text-[var(--d2-ink)] sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-3xl space-y-6 rounded-[24px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-6 sm:p-8">
        <div className="flex items-center justify-between gap-4">
          <Link
            href="/profile/settings"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-3 text-xs font-semibold text-[var(--d2-ink)] hover:bg-[var(--d2-pale-lime)]"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Back</span>
          </Link>
          <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--d2-blue)]">
            PUBLIC LEGAL COPY
          </span>
        </div>

        <div>
          <h1 className="text-2xl font-bold tracking-[-0.02em] sm:text-3xl">
            Date² Terms of Service
          </h1>
          <p className="mt-1 text-xs text-[var(--d2-muted)]">
            Last Updated: December 2026 (Web Client Preview)
          </p>
        </div>

        <div className="space-y-4 text-sm leading-relaxed text-[var(--d2-muted)]">
          <section className="space-y-1">
            <h2 className="font-bold text-[var(--d2-ink)]">
              1. Community Safety &amp; Zero Tolerance
            </h2>
            <p>
              Date² enforces zero-tolerance standards against harassment,
              discrimination, and hate speech. Flagged keywords in client demo
              chats are automatically hidden locally, and incident reports are
              logged for review.
            </p>
          </section>

          <section className="space-y-1">
            <h2 className="font-bold text-[var(--d2-ink)]">
              2. Mutual Video Consent
            </h2>
            <p>
              Live video calls require mutual consent before connecting. Camera
              and microphone hardware permissions are requested only when you tap
              to enable them.
            </p>
          </section>

          <section className="space-y-1">
            <h2 className="font-bold text-[var(--d2-ink)]">
              3. Platonic Companion Escrow (Demo Mode)
            </h2>
            <p>
              Companion bookings are strictly platonic and limited to public
              venues. In the current web preview, escrow amounts, OTP check-ins,
              and partner vouchers are simulated locally without live payments.
            </p>
          </section>

          <section className="space-y-1">
            <h2 className="font-bold text-[var(--d2-ink)]">
              4. Subscriptions &amp; UPI Preview
            </h2>
            <p>
              Subscription tiers and pay-per-plan Date Passes displayed in the
              web app run in local UI preview mode unless connected to a live
              payment processor.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
