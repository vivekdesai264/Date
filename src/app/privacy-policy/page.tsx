import type { Metadata } from "next";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";

export const metadata: Metadata = {
  title: "Privacy Policy — Date²",
  description: "Date² Privacy Policy and local browser data handling.",
};

export default function PrivacyPolicyPage() {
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
            Date² Biometric &amp; Data Privacy
          </h1>
          <p className="mt-1 text-xs text-[var(--d2-muted)]">
            Effective Date: December 2026 (Web Client Preview)
          </p>
        </div>

        <div className="space-y-4 text-sm leading-relaxed text-[var(--d2-muted)]">
          <section className="space-y-1">
            <h2 className="font-bold text-[var(--d2-ink)]">
              1. Volatile Camera &amp; Verification Processing
            </h2>
            <p>
              Face scan luminance checks run locally in volatile browser memory
              and revoke object URLs when discarded. Government ID document
              numbers and raw ID uploads in Companion KYC demo flows are not
              written to localStorage.
            </p>
          </section>

          <section className="space-y-1">
            <h2 className="font-bold text-[var(--d2-ink)]">
              2. Local Storage Persistence
            </h2>
            <p>
              In this frontend preview, profile preferences, chat drafts, safety
              reports, call history, and demo bookings are stored in your browser
              localStorage and can be cleared anytime from your browser or Account
              menu.
            </p>
          </section>

          <section className="space-y-1">
            <h2 className="font-bold text-[var(--d2-ink)]">
              3. Incognito Privacy Shield
            </h2>
            <p>
              Enabling Incognito Shield marks your discovery preference to limit
              card visibility only to profiles you affirmatively interact with.
            </p>
          </section>

          <section className="space-y-1">
            <h2 className="font-bold text-[var(--d2-ink)]">
              4. Payment Information
            </h2>
            <p>
              Date² never stores UPI PINs or card CVVs in browser storage.
              Subscription actions in this build simulate status locally without
              live charges.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
