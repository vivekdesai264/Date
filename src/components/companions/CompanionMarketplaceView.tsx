"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CalendarClock,
  CheckCircle2,
  Languages,
  Lock,
  Search,
  ShieldCheck,
  Star,
} from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { ProfileAvatar } from "@/components/home/ProfileAvatar";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import {
  COMPANION_EVENT_CATEGORIES,
  fetchCompanions,
  type CompanionProfileV2,
} from "@/lib/companions/companionsService";
import {
  COMPANION_BOOKING_EVENT,
  readCompanionBookingsV2,
  type CompanionBookingV2,
} from "@/lib/v2/date2V2State";

export function CompanionMarketplaceView() {
  const [companions, setCompanions] = useState<CompanionProfileV2[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState<string>("All");
  const [maxRate, setMaxRate] = useState<number>(0);
  const [language, setLanguage] = useState<string>("All");
  const [minRating, setMinRating] = useState<number>(0);
  const [bookings, setBookings] = useState<CompanionBookingV2[]>([]);

  useEffect(() => {
    setBookings(readCompanionBookingsV2());
    const onUpdate = () => setBookings(readCompanionBookingsV2());
    window.addEventListener(COMPANION_BOOKING_EVENT, onUpdate);
    return () => window.removeEventListener(COMPANION_BOOKING_EVENT, onUpdate);
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchCompanions({
      search,
      category,
      maxRate: maxRate > 0 ? maxRate : undefined,
      language,
      minRating: minRating > 0 ? minRating : undefined,
    })
      .then((list) => {
        if (active) setCompanions(list);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, category, maxRate, language, minRating]);

  const activeBookings = bookings.filter(
    (b) => b.bookingState !== "cancelled" && b.bookingState !== "completed"
  );

  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="companions"
        topBarTitle="Companions"
        eyebrow="PLATONIC SAFETY ESCROW · DEMO"
        title="Trusted Companions"
        subtitle="KYC-verified platonic companions for public events, galleries, and networking dinners."
        searchValue={search}
        onSearchChange={setSearch}
        searchPlaceholder="Search companions, city, languages..."
      >
        <div className="space-y-5">
          {/* Escrow Notice Banner */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] p-4 sm:p-5">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[var(--d2-lime)] text-[var(--d2-ink-on-lime)]">
                <Lock className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--d2-pale-lime-muted)]">
                  PUBLIC VENUES ONLY · DEMO ESCROW
                </p>
                <p className="mt-0.5 text-sm font-semibold text-[var(--d2-pale-lime-ink)]">
                  Demo bookings include OTP check-in &amp; safety HUD. No real payments are charged or held.
                </p>
              </div>
            </div>
            <Link
              href="/security-check/companion-kyc"
              className="v2-btn-secondary shrink-0 text-xs"
            >
              <ShieldCheck className="h-4 w-4 text-[var(--d2-blue)]" />
              <span>Companion KYC</span>
            </Link>
          </div>

          {/* Active Demo Bookings Strip */}
          {activeBookings.length > 0 && (
            <section className="space-y-2.5 rounded-[18px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-4">
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--d2-blue)]">
                YOUR ACTIVE DEMO BOOKINGS ({activeBookings.length})
              </p>
              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                {activeBookings.map((b) => (
                  <Link
                    key={b.id}
                    href={`/companions/${encodeURIComponent(b.companionId)}/book?bookingId=${encodeURIComponent(b.id)}`}
                    className="flex min-h-[56px] items-center justify-between gap-3 rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-4 py-3 hover:bg-[var(--d2-pale-lime)]"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-[var(--d2-ink)]">
                        {b.companionName} · {b.eventCategory}
                      </p>
                      <p className="truncate text-xs text-[var(--d2-muted)]">
                        {b.publicVenueName} · Check-in OTP: {b.checkInOtp} ·{" "}
                        <span className="capitalize">
                          {b.bookingState.replace("_", " ")}
                        </span>
                      </p>
                    </div>
                    <CalendarClock className="h-4 w-4 shrink-0 text-[var(--d2-blue)]" />
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Filters */}
          <div className="space-y-3 rounded-[18px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label
                  htmlFor="comp-search-inline"
                  className="mb-1 block text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--d2-muted)]"
                >
                  Search
                </label>
                <div className="flex min-h-[44px] items-center gap-2 rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-3">
                  <Search className="h-4 w-4 shrink-0 text-[var(--d2-muted)]" />
                  <input
                    id="comp-search-inline"
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Name, event, city..."
                    className="w-full bg-transparent text-xs text-[var(--d2-ink)] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="comp-category"
                  className="mb-1 block text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--d2-muted)]"
                >
                  Category
                </label>
                <select
                  id="comp-category"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="date2-input-base !min-h-[44px] !py-2 text-xs font-semibold"
                >
                  <option value="All">All categories</option>
                  {COMPANION_EVENT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="comp-rate"
                  className="mb-1 block text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--d2-muted)]"
                >
                  Max hourly rate
                </label>
                <select
                  id="comp-rate"
                  value={maxRate}
                  onChange={(e) => setMaxRate(Number(e.target.value))}
                  className="date2-input-base !min-h-[44px] !py-2 text-xs font-semibold"
                >
                  <option value={0}>Any rate</option>
                  <option value={700}>Up to ₹700/hr</option>
                  <option value={900}>Up to ₹900/hr</option>
                  <option value={1200}>Up to ₹1,200/hr</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label
                    htmlFor="comp-lang"
                    className="mb-1 block text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--d2-muted)]"
                  >
                    Language
                  </label>
                  <select
                    id="comp-lang"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="date2-input-base !min-h-[44px] !py-2 text-xs font-semibold"
                  >
                    <option value="All">Any</option>
                    <option value="English">English</option>
                    <option value="Hindi">Hindi</option>
                    <option value="Bengali">Bengali</option>
                    <option value="Punjabi">Punjabi</option>
                    <option value="Konkani">Konkani</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="comp-rating"
                    className="mb-1 block text-[11px] font-bold uppercase tracking-[0.06em] text-[var(--d2-muted)]"
                  >
                    Min Rating
                  </label>
                  <select
                    id="comp-rating"
                    value={minRating}
                    onChange={(e) => setMinRating(Number(e.target.value))}
                    className="date2-input-base !min-h-[44px] !py-2 text-xs font-semibold"
                  >
                    <option value={0}>Any</option>
                    <option value={4.8}>4.8+</option>
                    <option value={4.9}>4.9+</option>
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Companions Grid */}
          {loading ? (
            <div className="rounded-[18px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-8 text-center text-sm font-semibold text-[var(--d2-muted)]">
              Loading companions...
            </div>
          ) : companions.length === 0 ? (
            <div className="rounded-[18px] border border-dashed border-[var(--d2-hairline)] bg-[var(--d2-card)] p-8 text-center">
              <p className="text-base font-bold text-[var(--d2-ink)]">
                No companions match these filters
              </p>
              <p className="mt-1 text-xs text-[var(--d2-muted)]">
                Reset filters to view all verified Demo companions.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearch("");
                  setCategory("All");
                  setMaxRate(0);
                  setLanguage("All");
                  setMinRating(0);
                }}
                className="v2-btn-secondary mt-4"
              >
                Reset filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {companions.map((comp) => (
                <article
                  key={comp.id}
                  className="flex min-w-0 flex-col justify-between gap-4 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <ProfileAvatar
                          name={comp.name}
                          photoUrl={comp.avatarUrl}
                          size="lg"
                        />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h2 className="truncate text-base font-bold text-[var(--d2-ink)]">
                              {comp.name}, {comp.age}
                            </h2>
                            {comp.isVerified && (
                              <CheckCircle2
                                aria-label="Verified"
                                className="h-4 w-4 shrink-0 text-[var(--d2-blue)]"
                              />
                            )}
                          </div>
                          <p className="truncate text-xs text-[var(--d2-muted)]">
                            {comp.city} ·{" "}
                            <span className="font-semibold text-[var(--d2-ink)] tabular-nums">
                              ₹{comp.hourlyRate}/hr
                            </span>
                          </p>
                        </div>
                      </div>

                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[var(--d2-pale-lime)] px-2.5 py-1 text-xs font-bold tabular-nums text-[var(--d2-pale-lime-ink)]">
                        <Star className="h-3.5 w-3.5 fill-current text-[var(--d2-blue)]" />
                        {comp.rating.toFixed(2)}
                      </span>
                    </div>

                    <p className="text-xs font-medium leading-relaxed text-[var(--d2-ink)]">
                      {comp.tagLine}
                    </p>

                    <div className="flex flex-wrap gap-1.5">
                      {comp.specialties.map((tag) => (
                        <span
                          key={tag}
                          className="rounded-full bg-[var(--d2-muted-fill)] px-2.5 py-1 text-[11px] font-semibold text-[var(--d2-ink)]"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>

                    <p className="flex items-center gap-1.5 text-[11px] text-[var(--d2-muted)]">
                      <Languages className="h-3.5 w-3.5 shrink-0" />
                      <span>{comp.languages.join(", ")}</span>
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <Link
                      href={`/companions/${encodeURIComponent(comp.id)}`}
                      className="v2-btn-secondary w-full text-xs"
                    >
                      View profile
                    </Link>
                    <Link
                      href={`/companions/${encodeURIComponent(comp.id)}/book`}
                      className="v2-btn-primary w-full text-xs"
                    >
                      Book (Demo)
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </AppShellV2>
    </OnboardingGuard>
  );
}
