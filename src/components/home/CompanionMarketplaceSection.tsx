"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Lock,
  MapPin,
  PhoneCall,
  QrCode,
  Search,
  ShieldAlert,
  ShieldCheck,
  Star,
  X,
} from "lucide-react";
import {
  DATE2_STORAGE_KEYS,
  readDate2Storage,
  writeDate2Storage,
} from "@/lib/storage/date2Storage";

export interface CompanionListing {
  id: string;
  name: string;
  rating: number;
  reviewsCount: number;
  hourlyRate: number;
  distanceKm: number;
  kycTier: "Tier 1 Verified" | "Tier 2 Background Checked";
  activities: ("Events" | "Dinners" | "City Tours" | "Study Buddy")[];
  bio: string;
  avatarUrl: string;
  city: string;
}

const SAMPLE_COMPANIONS: CompanionListing[] = [
  {
    id: "comp-1",
    name: "Ananya Verma",
    rating: 4.9,
    reviewsCount: 42,
    hourlyRate: 900,
    distanceKm: 2.1,
    kycTier: "Tier 2 Background Checked",
    activities: ["Dinners", "Events", "City Tours"],
    bio: "Art gallery curator & conversationalist. Great company for exhibitions, acoustic gigs, and cozy cafe hopping.",
    avatarUrl:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=500&q=80",
    city: "Bengaluru",
  },
  {
    id: "comp-2",
    name: "Rohan Kapoor",
    rating: 4.8,
    reviewsCount: 31,
    hourlyRate: 750,
    distanceKm: 3.4,
    kycTier: "Tier 2 Background Checked",
    activities: ["City Tours", "Dinners", "Events"],
    bio: "Architect & heritage walk guide. Know every hidden bakery, jazz bar, and sunset viewpoint in town.",
    avatarUrl:
      "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=500&q=80",
    city: "Mumbai",
  },
  {
    id: "comp-3",
    name: "Maya Nair",
    rating: 4.9,
    reviewsCount: 56,
    hourlyRate: 600,
    distanceKm: 1.5,
    kycTier: "Tier 1 Verified",
    activities: ["Study Buddy", "Dinners"],
    bio: "UX researcher who loves deep-focus coworking sessions, board game evenings, and trying new ramen spots.",
    avatarUrl:
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=500&q=80",
    city: "Bengaluru",
  },
  {
    id: "comp-4",
    name: "Kabir Malhotra",
    rating: 4.8,
    reviewsCount: 28,
    hourlyRate: 1200,
    distanceKm: 4.7,
    kycTier: "Tier 2 Background Checked",
    activities: ["Events", "City Tours", "Dinners"],
    bio: "Plus-one pro for formal galas, tech mixers, and weekend comedy shows. Always punctual & affirming.",
    avatarUrl:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=500&q=80",
    city: "Delhi",
  },
];

interface ActiveEscrowSession {
  bookingId: string;
  companionName: string;
  activity: string;
  durationHours: number;
  totalLocked: number;
  otpCode: string;
  dateLabel: string;
}

interface CompanionMarketplaceSectionProps {
  isDark?: boolean;
}

export function CompanionMarketplaceSection({
  isDark = false,
}: CompanionMarketplaceSectionProps) {
  const [search, setSearch] = useState("");
  const [activityFilter, setActivityFilter] = useState<string>("All");
  const [maxRate, setMaxRate] = useState<number>(2500);
  const [maxDistance, setMaxDistance] = useState<number>(10);

  const [bookingTarget, setBookingTarget] = useState<CompanionListing | null>(
    null
  );
  const [bookingDate, setBookingDate] = useState("2026-11-29");
  const [bookingTime, setBookingTime] = useState("19:00");
  const [durationHours, setDurationHours] = useState(2);
  const [selectedActivity, setSelectedActivity] = useState<string>("Dinners");

  const [activeSession, setActiveSession] = useState<ActiveEscrowSession | null>(
    () =>
      readDate2Storage<ActiveEscrowSession | null>(
        DATE2_STORAGE_KEYS.marketplace,
        null
      )
  );
  const [sosOpen, setSosOpen] = useState(false);
  const [sosDispatched, setSosDispatched] = useState(false);

  const filteredCompanions = useMemo(() => {
    const q = search.trim().toLowerCase();
    return SAMPLE_COMPANIONS.filter((c) => {
      if (c.hourlyRate > maxRate) return false;
      if (c.distanceKm > maxDistance) return false;
      if (
        activityFilter !== "All" &&
        !c.activities.includes(
          activityFilter as CompanionListing["activities"][number]
        )
      ) {
        return false;
      }
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.bio.toLowerCase().includes(q)
      );
    });
  }, [search, activityFilter, maxRate, maxDistance]);

  const handleConfirmEscrowBooking = () => {
    if (!bookingTarget) return;
    const baseFee = bookingTarget.hourlyRate * durationHours;
    const escrowDeposit = 250;
    const otpCode = String(Math.floor(1000 + Math.random() * 9000));
    const nextSession: ActiveEscrowSession = {
      bookingId: `ESC-${Date.now().toString().slice(-6)}`,
      companionName: bookingTarget.name,
      activity: selectedActivity,
      durationHours,
      totalLocked: baseFee + escrowDeposit,
      otpCode,
      dateLabel: `${bookingDate} at ${bookingTime}`,
    };
    setActiveSession(nextSession);
    writeDate2Storage(DATE2_STORAGE_KEYS.marketplace, nextSession);
    setBookingTarget(null);
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-5 font-sans">
      {/* Persistent Safety HUD during active companion session */}
      {activeSession && (
        <div
          className={`flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
            isDark
              ? "border-[var(--line)] bg-[var(--ink)] text-white"
              : "border-[var(--blue)] bg-[var(--lime-soft)] text-[var(--ink)]"
          }`}
        >
          <div className="flex items-start gap-3">
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-[var(--blue)]" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-bold">
                  Active Escrow Session with {activeSession.companionName}
                </p>
                <span className="rounded-full bg-[var(--ink)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--lime)]">
                  Check-In OTP: {activeSession.otpCode}
                </span>
              </div>
              <p className="mt-0.5 text-xs opacity-85">
                {activeSession.activity} • {activeSession.durationHours}h •{" "}
                {activeSession.dateLabel} • ₹{activeSession.totalLocked} locked
                in Safety Escrow
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setSosDispatched(false);
                setSosOpen(true);
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[var(--danger)] px-3.5 py-2 text-xs font-bold text-white shadow-sm hover:bg-[var(--danger)]"
            >
              <ShieldAlert className="h-4 w-4" />
              <span>Emergency SOS</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveSession(null);
                writeDate2Storage(DATE2_STORAGE_KEYS.marketplace, null);
              }}
              className={`rounded-xl border px-3 py-2 text-xs font-semibold ${
                isDark
                  ? "border-[var(--ink-hover)] bg-[var(--ink-hover)] text-white"
                  : "border-[var(--line)] bg-white text-[var(--ink)]"
              }`}
            >
              Complete
            </button>
          </div>
        </div>
      )}

      {/* Search & Filters Header */}
      <div
        className={`rounded-3xl border p-5 ${
          isDark
            ? "border-[var(--ink-hover)] bg-[var(--ink)] text-white"
            : "border-[var(--line)] bg-[var(--sage)] text-[var(--ink)]"
        }`}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight">
              Verified Companion Marketplace
            </h1>
            <p
              className={`mt-0.5 text-xs ${
                isDark ? "text-white/70" : "text-[var(--muted)]"
              }`}
            >
              Escrow-protected bookings, KYC-verified companions, and live QR/OTP check-in.
            </p>
          </div>

          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted)]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search city or activity..."
              className={`w-full rounded-xl border py-2 pl-9 pr-3 text-xs focus:outline-none ${
                isDark
                  ? "border-[var(--ink-hover)] bg-[var(--ink)] text-white placeholder:text-white/45"
                  : "border-[var(--line)] bg-white text-[var(--ink)]"
              }`}
            />
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <div className="flex flex-wrap gap-1.5">
            {["All", "Dinners", "Events", "City Tours", "Study Buddy"].map(
              (act) => (
                <button
                  key={act}
                  type="button"
                  onClick={() => setActivityFilter(act)}
                  className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                    activityFilter === act
                      ? "bg-[var(--ink)] text-white"
                      : isDark
                        ? "border border-[var(--ink-hover)] bg-[var(--ink-hover)] text-white/80"
                        : "border border-[var(--line)] bg-white text-[var(--ink)]"
                  }`}
                >
                  {act}
                </button>
              )
            )}
          </div>

          <label className="ml-auto flex items-center gap-2 text-xs font-semibold">
            <span>Max ₹{maxRate}/hr</span>
            <input
              type="range"
              min={300}
              max={2500}
              step={150}
              value={maxRate}
              onChange={(e) => setMaxRate(Number(e.target.value))}
              className="accent-[var(--blue)]"
            />
          </label>

          <label className="flex items-center gap-2 text-xs font-semibold">
            <span>Within {maxDistance} km</span>
            <input
              type="range"
              min={2}
              max={10}
              step={1}
              value={maxDistance}
              onChange={(e) => setMaxDistance(Number(e.target.value))}
              className="accent-[var(--blue)]"
            />
          </label>
        </div>
      </div>

      {/* Companion Cards Grid */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {filteredCompanions.map((comp) => (
          <div
            key={comp.id}
            className={`flex flex-col justify-between rounded-3xl border p-5 transition-shadow hover:shadow-card ${
              isDark
                ? "border-[var(--ink-hover)] bg-[var(--ink)] text-white"
                : "border-[var(--line)] bg-white text-[var(--ink)]"
            }`}
          >
            <div className="flex gap-4">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={comp.avatarUrl}
                alt={comp.name}
                className="h-20 w-20 shrink-0 rounded-2xl object-cover"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-bold">{comp.name}</h2>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--lime-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--ink)]">
                    <Star className="h-3 w-3 fill-[var(--blue)] text-[var(--blue)]" />
                    {comp.rating} ({comp.reviewsCount})
                  </span>
                </div>

                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--sage)] px-2 py-0.5 font-semibold text-[var(--ink)]">
                    <ShieldCheck className="h-3 w-3 text-[var(--blue)]" />
                    {comp.kycTier}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 ${
                      isDark ? "text-white/70" : "text-[var(--muted)]"
                    }`}
                  >
                    <MapPin className="h-3 w-3" />
                    {comp.distanceKm} km • {comp.city}
                  </span>
                </div>

                <p
                  className={`mt-2 text-xs leading-relaxed ${
                    isDark ? "text-white/80" : "text-[var(--muted)]"
                  }`}
                >
                  {comp.bio}
                </p>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-[var(--line)] pt-3">
              <div>
                <span className="text-lg font-extrabold">₹{comp.hourlyRate}</span>
                <span className="text-xs opacity-70"> / hr</span>
              </div>

              <button
                type="button"
                onClick={() => {
                  setBookingTarget(comp);
                  setSelectedActivity(comp.activities[0] ?? "Dinners");
                }}
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition-colors ${
                  isDark
                    ? "bg-[var(--lime)] text-[var(--ink)] hover:bg-[var(--lime-hover)]"
                    : "bg-[var(--ink)] text-white hover:bg-[var(--ink-hover)]"
                }`}
              >
                <Lock className="h-3.5 w-3.5" />
                <span>Book with Escrow</span>
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Escrow Booking Modal */}
      {bookingTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Book ${bookingTarget.name}`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--scrim)] p-4 backdrop-blur-sm"
        >
          <div
            className={`w-full max-w-md space-y-4 rounded-3xl border p-6 shadow-2xl ${
              isDark
                ? "border-[var(--ink-hover)] bg-[var(--ink)] text-white"
                : "border-[var(--line)] bg-white text-[var(--ink)]"
            }`}
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold">
                Escrow Booking • {bookingTarget.name}
              </h3>
              <button
                type="button"
                onClick={() => setBookingTarget(null)}
                aria-label="Close booking modal"
                className="rounded-full p-1 hover:bg-black/5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="mb-1 block font-bold">Date</label>
                <input
                  type="date"
                  value={bookingDate}
                  onChange={(e) => setBookingDate(e.target.value)}
                  className="date2-input-base"
                />
              </div>
              <div>
                <label className="mb-1 block font-bold">Time</label>
                <input
                  type="time"
                  value={bookingTime}
                  onChange={(e) => setBookingTime(e.target.value)}
                  className="date2-input-base"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <label className="mb-1 block font-bold">Duration (hrs)</label>
                <select
                  value={durationHours}
                  onChange={(e) => setDurationHours(Number(e.target.value))}
                  className="date2-input-base"
                >
                  {[1, 2, 3, 4].map((h) => (
                    <option key={h} value={h}>
                      {h} hour{h > 1 ? "s" : ""}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block font-bold">Activity</label>
                <select
                  value={selectedActivity}
                  onChange={(e) => setSelectedActivity(e.target.value)}
                  className="date2-input-base"
                >
                  {bookingTarget.activities.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div
              className={`space-y-1.5 rounded-2xl border p-3.5 text-xs ${
                isDark
                  ? "border-[var(--ink-hover)] bg-[var(--ink-hover)]"
                  : "border-[var(--line)] bg-[var(--sage)]"
              }`}
            >
              <div className="flex justify-between">
                <span>
                  Base Fee (₹{bookingTarget.hourlyRate} × {durationHours}h)
                </span>
                <span className="font-bold">
                  ₹{bookingTarget.hourlyRate * durationHours}
                </span>
              </div>
              <div className="flex justify-between">
                <span>Refundable Safety Escrow</span>
                <span className="font-bold">₹250</span>
              </div>
              <div className="flex justify-between border-t border-black/10 pt-1.5 text-sm font-extrabold">
                <span>Total Held in Escrow</span>
                <span>₹{bookingTarget.hourlyRate * durationHours + 250}</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleConfirmEscrowBooking}
              className="flex min-h-[46px] w-full items-center justify-center gap-2 rounded-2xl bg-[var(--ink)] px-4 py-2.5 text-sm font-bold text-white hover:bg-[var(--ink-hover)]"
            >
              <QrCode className="h-4 w-4 text-[var(--lime)]" />
              <span>Lock Funds &amp; Generate Check-In OTP</span>
            </button>
          </div>
        </div>
      )}

      {/* Emergency SOS Dialog */}
      {sosOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Emergency SOS"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--scrim-heavy)] p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-sm space-y-4 rounded-3xl border border-rose-300 bg-white p-6 text-[var(--ink)] shadow-2xl">
            <div className="flex items-center gap-2.5 text-[var(--danger)]">
              <AlertTriangle className="h-6 w-6" />
              <h3 className="text-lg font-extrabold">Emergency Safety SOS</h3>
            </div>
            <p className="text-xs leading-relaxed text-[var(--muted)]">
              If you feel unsafe during your meetup, dial national emergency{" "}
              <strong>112</strong> immediately or dispatch a live GPS alert to
              DaTe² Safety Desk &amp; your emergency contact.
            </p>
            {sosDispatched ? (
              <div className="flex items-center gap-2 rounded-2xl bg-emerald-50 p-3 text-xs font-bold text-emerald-800">
                <CheckCircle2 className="h-4 w-4" />
                <span>Live SOS alert dispatched with session ID.</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setSosDispatched(true)}
                className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-2xl bg-[var(--danger)] px-4 py-2.5 text-sm font-bold text-white hover:bg-[var(--danger)]"
              >
                <PhoneCall className="h-4 w-4" />
                <span>Dispatch SOS Alert (112)</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setSosOpen(false)}
              className="w-full rounded-xl py-2 text-xs font-semibold text-[var(--muted)] hover:bg-[var(--sage)]"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
