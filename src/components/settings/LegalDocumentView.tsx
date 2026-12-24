"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Info } from "lucide-react";
import { Date2Logo } from "@/components/auth/Date2Logo";

interface LegalSection {
  heading: string;
  body: string;
}

interface LegalDocumentViewProps {
  kind: "terms" | "privacy-policy";
}

const TERMS_SECTIONS: readonly LegalSection[] = [
  {
    heading: "1. Community Safety & Zero Tolerance",
    body: "Date² enforces strict zero-tolerance policies against harassment, discrimination, or hate speech. Content violating community safety guidelines will be automatically flagged and removed.",
  },
  {
    heading: "2. Mutual Video Consent",
    body: "Members agree that live video audio feeds require mutual consent prior to connection. Video frames are scanned every 2 seconds by on-device TFLite models to detect non-consensual explicit conduct.",
  },
  {
    heading: "3. Platonic Companion Escrow",
    body: "All companion bookings made via the Date² Companion Marketplace are strictly platonic and restricted to authorized public venues. Users must check in using OTP/QR verification and adhere to safety GPS geofencing.",
  },
  {
    heading: "4. Subscriptions & UPI AutoPay",
    body: "Users may subscribe to Basic or Pro monthly tiers via Razorpay and authorized UPI intents. Recurring mandates may be cancelled at any time through the Billing Ledger.",
  },
  {
    heading: "5. Account Verification",
    body: "Members agree to complete identity assurance verification using live camera liveness actions. Spoofed or fraudulent accounts will be permanently suspended.",
  },
];

const TERMS_WEB_DISCLOSURES: readonly string[] = [
  "On-device TFLite video frame scanning (every 2 seconds) is mobile-only and is not active in this web client.",
  "Companion OTP/QR server check-in and GPS geofencing are not active on web; companion bookings use local Demo check-in state.",
  "Razorpay and UPI AutoPay billing execution are not live on web; Subscription & Billing runs as a local Demo selector.",
  "Live server-backed biometric liveness enforcement is not active on web; web verification state runs client-side.",
];

const PRIVACY_SECTIONS: readonly LegalSection[] = [
  {
    heading: "1. Volatile Biometric Data Processing",
    body: "We process all biometric verification images strictly in volatile memory. Raw biometric selfies are never permanently stored on local file systems or uploaded to persistent cloud object storage. Image EXIF and location metadata are stripped before any transmission, and temporary memory buffers are zeroed out immediately upon server verification.",
  },
  {
    heading: "2. Incognito Privacy Shield",
    body: "Users who activate the Incognito Privacy Shield have their profiles isolated from general discovery decks. Your card will only be shown to candidates you have affirmatively liked.",
  },
  {
    heading: "3. GPS Tracking for Companion Escrow",
    body: "Live GPS location tracking operates ONLY during authorized active companion bookings with explicit user permission. Location data is encrypted in transit and purged upon booking completion.",
  },
  {
    heading: "4. Payment Credentials Security",
    body: "Payments are processed via PCI-DSS certified gateways (Razorpay). Date² never stores UPI PINs, credit card CVVs, or sensitive banking credentials.",
  },
];

const PRIVACY_WEB_DISCLOSURES: readonly string[] = [
  "There is no server verification endpoint or native memory zeroing on web; browser Companion KYC records status only and never writes ID photos or numbers to localStorage.",
  "Incognito toggle persists locally on web, while selective shown-only-to-liked discovery deck filtering is not enforced by a backend yet (use Pause Discovery on /privacy to hide your profile).",
  "Live GPS tracking for companion bookings is not implemented in the web app.",
  "No live Razorpay gateway is connected in the web app.",
];

export function LegalDocumentView({ kind }: LegalDocumentViewProps) {
  const router = useRouter();
  const isTerms = kind === "terms";
  const sections = isTerms ? TERMS_SECTIONS : PRIVACY_SECTIONS;
  const disclosures = isTerms
    ? TERMS_WEB_DISCLOSURES
    : PRIVACY_WEB_DISCLOSURES;

  const handleBack = () => {
    if (typeof window !== "undefined" && window.history.length > 1) {
      router.back();
      return;
    }
    router.push("/profile/settings");
  };

  return (
    <div
      data-date2-theme="discover"
      className="min-h-[100dvh] bg-[var(--d2-canvas)] text-[var(--d2-ink)]"
    >
      <header className="border-b border-[var(--d2-hairline)] bg-[var(--d2-card)]">
        <div className="mx-auto flex w-full max-w-3xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleBack}
              aria-label="Go back"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-3 text-xs font-semibold text-[var(--d2-ink)] hover:bg-[var(--d2-muted-fill)]"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Back</span>
            </button>
            <Date2Logo height={28} />
          </div>

          <Link
            href={isTerms ? "/privacy-policy" : "/terms"}
            className="inline-flex min-h-[44px] items-center rounded-[12px] bg-[var(--d2-muted-fill)] px-3.5 text-xs font-semibold text-[var(--d2-ink)] hover:opacity-85"
          >
            {isTerms ? "Privacy Policy" : "Terms of Service"}
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl space-y-5 px-4 py-6 sm:px-6 sm:py-8">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--d2-blue)]">
            PUBLIC LEGAL NOTICE
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-[-0.02em] sm:text-3xl">
            {isTerms
              ? "Date² Terms of Service"
              : "Date² Biometric & Data Privacy"}
          </h1>
          <p className="mt-1 text-xs text-[var(--d2-muted)]">
            {isTerms
              ? "Last Updated: November 2026 (imported from Date² app)"
              : "Effective Date: November 2026 (imported from Date² app)"}
          </p>
        </div>

        <aside className="rounded-[18px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] p-4 sm:p-5">
          <div className="flex items-start gap-2.5">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--d2-blue)]" />
            <div className="min-w-0 space-y-2">
              <h2 className="text-xs font-bold uppercase tracking-[0.06em] text-[var(--d2-pale-lime-ink)]">
                Web Client Disclosures (Differences from App Copy)
              </h2>
              <p className="text-xs leading-relaxed text-[var(--d2-pale-lime-muted)]">
                The legal sections below mirror the mobile app text. In this
                current web build, the following claims are not active yet:
              </p>
              <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-[var(--d2-pale-lime-ink)]">
                {disclosures.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </aside>

        <article className="space-y-4 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5 sm:p-6">
          {sections.map((section) => (
            <section key={section.heading} className="space-y-1.5">
              <h2 className="text-sm font-bold text-[var(--d2-ink)] sm:text-base">
                {section.heading}
              </h2>
              <p className="text-xs leading-relaxed text-[var(--d2-muted)] sm:text-sm">
                {section.body}
              </p>
            </section>
          ))}
        </article>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--d2-muted)]">
          <Link href="/welcome" className="font-semibold text-[var(--d2-blue)] hover:underline">
            Return to Welcome
          </Link>
          <Link href="/profile/settings" className="font-semibold text-[var(--d2-blue)] hover:underline">
            Open Settings
          </Link>
        </div>
      </main>
    </div>
  );
}
