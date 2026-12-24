"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  MapPin,
  PhoneCall,
  Search,
  ShieldAlert,
  ShieldCheck,
  Star,
  UserCheck,
} from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import {
  cancelCompanionBookingV2,
  completeCompanionBookingV2,
  getActiveCompanionBookingV2,
  listCompanionsV2,
  triggerCompanionSosV2,
  type CompanionBookingV2,
} from "@/services/companions/companionService";

const CATEGORIES = [
  "All",
  "Gallery & Arts",
  "Tech Conference",
  "Queer Social",
  "Theater",
  "Formal Dinner",
] as const;

const LANGUAGES = ["All", "English", "Hindi", "Bengali", "Punjabi", "Konkani"] as const;

export function CompanionMarketplaceV2() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("All");
  const [language, setLanguage] = useState<string>("All");
  const [maxRate, setMaxRate] = useState<number>(1500);
  const [minRating, setMinRating] = useState<number>(0);

  const [activeBooking, setActiveBooking] = useState<CompanionBookingV2 | null>(
    null
  );
  const [sosModalOpen, setSosModalOpen] = useState(false);

  useEffect(() => {
    setActiveBooking(getActiveCompanionBookingV2());
  }, []);

  const companions = useMemo(
    () =>
      listCompanionsV2({
        category,
        language,
        maxRate,
        minRating,
        search,
      }),
    [category, language, maxRate, minRating, search]
  );

  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="companions"
        topBarTitle="Companions"
        eyebrow="YOUR SPACE · DEMO ESCROW"
        title="Companion marketplace"
        subtitle="100% platonic public-venue companions with demo escrow protection."
        headerRightSlot={
          <Link
            href="/companions/kyc"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-3.5 text-xs font-semibold text-[var(--d2-ink)] hover:bg-[var(--d2-muted-fill)]"
          >
            <UserCheck className="h-3.5 w-3.5 text-[var(--d2-blue)]" />
            <span>Companion KYC</span>
          </Link>
        }
      >
        <div className="space-y-5">
          {/* Active Safety HUD Banner */}
          {activeBooking && (
            <section
              className={`rounded-[20px] border p-5 ${
                activeBooking.state === "sos_triggered"
                  ? "border-[var(--d2-danger)] bg-[var(--d2-danger-soft)]"
                  : "border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)]"
              }`}
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--d2-lime)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--d2-ink-on-lime)]">
                      {activeBooking.state === "sos_triggered"
                        ? "DEMO SOS ACTIVE · SAFETY HOLD"
                        : activeBooking.state === "in_progress"
                          ? "ACTIVE SAFETY HUD · CHECKED IN"
                          : "BOOKING CONFIRMED · DEMO ESCROW"}
                    </span>
                    <span className="rounded-full border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-2.5 py-0.5 font-mono text-xs font-bold text-[var(--d2-ink)]">
                      OTP: {activeBooking.checkInOtp}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-[var(--d2-ink)]">
                    With {activeBooking.companionName} ·{" "}
                    {activeBooking.eventCategory}
                  </p>
                  <p className="text-xs text-[var(--d2-muted)]">
                    {activeBooking.venueName} · {activeBooking.scheduledDate} at{" "}
                    {activeBooking.scheduledTime} ({activeBooking.durationHours}h · ₹
                    {activeBooking.totalAmountInr} Demo Escrow)
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/companions/${encodeURIComponent(
                      activeBooking.companionId
                    )}/book`}
                    className="inline-flex min-h-[40px] items-center rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-3 text-xs font-semibold text-[var(--d2-ink)] hover:bg-[var(--d2-muted-fill)]"
                  >
                    Manage / Check-in
                  </Link>
                  {activeBooking.state !== "sos_triggered" && (
                    <button
                      type="button"
                      onClick={() => setSosModalOpen(true)}
                      className="inline-flex min-h-[40px] items-center gap-1 rounded-[10px] bg-[var(--d2-danger)] px-3.5 text-xs font-bold text-[var(--d2-on-dark)]"
                    >
                      <ShieldAlert className="h-4 w-4" />
                      <span>SOS</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      completeCompanionBookingV2(activeBooking.id);
                      setActiveBooking(getActiveCompanionBookingV2());
                    }}
                    className="inline-flex min-h-[40px] items-center rounded-[10px] bg-[var(--d2-lime)] px-3.5 text-xs font-bold text-[var(--d2-ink-on-lime)]"
                  >
                    Complete
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      cancelCompanionBookingV2(activeBooking.id);
                      setActiveBooking(getActiveCompanionBookingV2());
                    }}
                    className="inline-flex min-h-[40px] items-center rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-3 text-xs font-semibold text-[var(--d2-muted)]"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            </section>
          )}

          {/* Safety Escrow Explainer */}
          <div className="flex items-start gap-3 rounded-[16px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] p-4">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[var(--d2-blue)]" />
            <p className="text-xs leading-relaxed text-[var(--d2-pale-lime-ink)]">
              <strong>Demo Safety Escrow Marketplace:</strong> Platonic company
              for galleries, mixers, concerts, and public dinners. Booking
              amounts, OTP check-in, and escrow holds run in local demo mode
              without charging real payments.
            </p>
          </div>

          {/* Search & Filters */}
          <div className="space-y-3 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--d2-muted)]" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search by companion, city, or specialty..."
                  className="date2-input-base pl-10"
                />
              </div>

              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                aria-label="Filter by language"
                className="date2-input-base sm:w-44"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang} value={lang}>
                    {lang === "All" ? "All languages" : lang}
                  </option>
                ))}
              </select>

              <select
                value={minRating}
                onChange={(e) => setMinRating(Number(e.target.value))}
                aria-label="Minimum rating"
                className="date2-input-base sm:w-40"
              >
                <option value={0}>Any rating</option>
                <option value={4.5}>4.5+ stars</option>
                <option value={4.9}>4.9+ stars</option>
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {CATEGORIES.map((cat) => {
                  const active = category === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCategory(cat)}
                      className={`min-h-[38px] rounded-full px-3.5 text-xs font-semibold ${
                        active
                          ? "bg-[var(--d2-lime)] text-[var(--d2-ink-on-lime)]"
                          : "border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] text-[var(--d2-ink)] hover:bg-[var(--d2-pale-lime)]"
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center gap-3 text-xs font-semibold text-[var(--d2-ink)]">
                <span>Max ₹{maxRate}/hr</span>
                <input
                  type="range"
                  min={500}
                  max={2000}
                  step={50}
                  value={maxRate}
                  onChange={(e) => setMaxRate(Number(e.target.value))}
                  aria-label="Maximum hourly rate"
                  className="w-28 accent-[var(--d2-blue)]"
                />
              </div>
            </div>
          </div>

          {/* Grid of Companions */}
          {companions.length === 0 ? (
            <div className="rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-8 text-center">
              <p className="text-sm font-bold text-[var(--d2-ink)]">
                No companions match these filters
              </p>
              <button
                type="button"
                onClick={() => {
                  setCategory("All");
                  setLanguage("All");
                  setMaxRate(2000);
                  setMinRating(0);
                  setSearch("");
                }}
                className="v2-btn-secondary mt-3 inline-flex"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {companions.map((comp) => (
                <article
                  key={comp.id}
                  className="flex flex-col justify-between overflow-hidden rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)]"
                >
                  <div>
                    <div className="relative aspect-[4/3] w-full bg-[var(--d2-muted-fill)]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={comp.avatarUrl}
                        alt={comp.name}
                        className="h-full w-full object-cover object-[50%_20%]"
                      />
                      <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-[var(--d2-card)] px-2.5 py-1 text-xs font-bold text-[var(--d2-ink)]">
                        <Star className="h-3.5 w-3.5 text-[var(--d2-blue)]" />
                        <span>{comp.rating.toFixed(2)}</span>
                      </span>
                    </div>

                    <div className="space-y-2.5 p-5">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-1.5">
                            <h2 className="text-base font-bold text-[var(--d2-ink)]">
                              {comp.name}, {comp.age}
                            </h2>
                            {comp.verified && (
                              <ShieldCheck className="h-4 w-4 text-[var(--d2-blue)]" />
                            )}
                          </div>
                          <p className="inline-flex items-center gap-1 text-xs text-[var(--d2-muted)]">
                            <MapPin className="h-3 w-3" />
                            <span>{comp.city}</span>
                          </p>
                        </div>
                        <span className="rounded-full bg-[var(--d2-pale-lime)] px-2.5 py-1 text-xs font-bold tabular-nums text-[var(--d2-pale-lime-ink)]">
                          ₹{comp.hourlyRate}/hr
                        </span>
                      </div>

                      <p className="text-xs leading-relaxed text-[var(--d2-muted)]">
                        {comp.tagLine}
                      </p>

                      <div className="flex flex-wrap gap-1.5">
                        {comp.specialties.map((spec) => (
                          <span
                            key={spec}
                            className="rounded-full bg-[var(--d2-muted-fill)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--d2-ink)]"
                          >
                            {spec}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 border-t border-[var(--d2-hairline)] p-4">
                    <Link
                      href={`/companions/${encodeURIComponent(comp.id)}`}
                      className="flex min-h-[42px] items-center justify-center rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] text-xs font-semibold text-[var(--d2-ink)] hover:bg-[var(--d2-muted-fill)]"
                    >
                      Details
                    </Link>
                    <Link
                      href={`/companions/${encodeURIComponent(comp.id)}/book`}
                      className="flex min-h-[42px] items-center justify-center rounded-[10px] bg-[var(--d2-lime)] text-xs font-bold text-[var(--d2-ink-on-lime)] hover:bg-[var(--d2-lime-hover)]"
                    >
                      Book Escrow
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>

        {/* Emergency SOS Confirmation Dialog */}
        {sosModalOpen && activeBooking && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Emergency SOS confirmation"
            onClick={() => setSosModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--d2-scrim)] p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md space-y-4 rounded-[22px] border border-[var(--d2-danger)] bg-[var(--d2-card)] p-6 text-[var(--d2-ink)] shadow-xl"
            >
              <div className="flex items-center gap-2.5 text-[var(--d2-danger)]">
                <ShieldAlert className="h-6 w-6" />
                <h3 className="text-lg font-bold">Emergency SOS (Demo)</h3>
              </div>
              <p className="text-xs leading-relaxed text-[var(--d2-muted)]">
                This web demo marks your local booking as Safety Hold. It does
                NOT automatically alert emergency services or contacts. If you
                need immediate help, dial 112 directly.
              </p>
              <div className="space-y-2">
                <a
                  href="tel:112"
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-[12px] bg-[var(--d2-danger)] text-xs font-bold text-[var(--d2-on-dark)]"
                >
                  <PhoneCall className="h-4 w-4" />
                  <span>Call 112</span>
                </a>
                <button
                  type="button"
                  onClick={() => {
                    triggerCompanionSosV2(activeBooking.id);
                    setActiveBooking(getActiveCompanionBookingV2());
                    setSosModalOpen(false);
                  }}
                  className="flex min-h-[44px] w-full items-center justify-center rounded-[12px] border border-[var(--d2-danger)] bg-[var(--d2-danger-soft)] text-xs font-bold text-[var(--d2-danger)]"
                >
                  Activate Demo Safety Hold
                </button>
                <button
                  type="button"
                  onClick={() => setSosModalOpen(false)}
                  className="v2-btn-secondary w-full"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </AppShellV2>
    </OnboardingGuard>
  );
}
