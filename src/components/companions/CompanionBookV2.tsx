"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  Lock,
  MapPin,
  QrCode,
  ShieldCheck,
} from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import {
  PUBLIC_VENUES_V2,
  checkInCompanionBookingV2,
  createCompanionBookingV2,
  getActiveCompanionBookingV2,
  getCompanionByIdV2,
  type CompanionBookingV2,
} from "@/services/companions/companionService";

const EVENT_CATEGORIES = [
  "Gallery & Arts",
  "Tech Conference",
  "Queer Social",
  "Theater & Arts",
  "Formal Dinner",
  "City Tour",
] as const;

export function CompanionBookV2({ companionId }: { companionId: string }) {
  const router = useRouter();
  const companion = getCompanionByIdV2(companionId);

  const [category, setCategory] = useState<string>(EVENT_CATEGORIES[0]);
  const [date, setDate] = useState("2026-12-28");
  const [time, setTime] = useState("18:00");
  const [durationHours, setDurationHours] = useState(2);
  const [venueName, setVenueName] = useState<string>(PUBLIC_VENUES_V2[0].name);
  const [otpInput, setOtpInput] = useState("");
  const [otpError, setOtpError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [booking, setBooking] = useState<CompanionBookingV2 | null>(null);

  useEffect(() => {
    const existing = getActiveCompanionBookingV2();
    if (existing && existing.companionId === companionId) {
      setBooking(existing);
    }
  }, [companionId]);

  const selectedVenue =
    PUBLIC_VENUES_V2.find((v) => v.name === venueName) ?? PUBLIC_VENUES_V2[0];

  if (!companion) {
    return (
      <OnboardingGuard requiredStage="completed">
        <AppShellV2
          activeNav="companions"
          topBarTitle="Book Escrow"
          title="Companion not found"
          backHref="/companions"
        >
          <Link href="/companions" className="v2-btn-primary inline-flex">
            Back to marketplace
          </Link>
        </AppShellV2>
      </OnboardingGuard>
    );
  }

  const totalEscrow = companion.hourlyRate * durationHours;

  const handleConfirmBooking = (e: React.FormEvent) => {
    e.preventDefault();
    const created = createCompanionBookingV2({
      companion,
      eventCategory: category,
      scheduledDate: date,
      scheduledTime: time,
      durationHours,
      venueName: selectedVenue.name,
      venueLat: selectedVenue.lat,
      venueLng: selectedVenue.lng,
    });
    setBooking(created);
    setNotice("Demo Escrow locked locally & booking confirmed.");
  };

  const handleVerifyArrivalOtp = () => {
    if (!booking) return;
    const res = checkInCompanionBookingV2(booking.id, otpInput);
    if (!res.ok) {
      setOtpError(res.error ?? "Invalid OTP.");
      return;
    }
    setOtpError(null);
    if (res.booking) {
      setBooking(res.booking);
      setNotice("Arrival OTP verified! Live Safety HUD is active (Demo).");
    }
  };

  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="companions"
        topBarTitle="Book Safety Escrow"
        eyebrow="COMPANION BOOKING · DEMO ESCROW"
        title={
          booking
            ? booking.state === "in_progress"
              ? "Checked in · Safety HUD Active"
              : "Booking Confirmed"
            : `Book ${companion.name}`
        }
        subtitle={`${companion.tagLine}`}
        backHref={`/companions/${encodeURIComponent(companion.id)}`}
      >
        <div className="mx-auto max-w-2xl space-y-5">
          {notice && (
            <div
              role="status"
              className="rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] px-4 py-3 text-xs font-semibold text-[var(--d2-pale-lime-ink)]"
            >
              {notice}
            </div>
          )}

          {booking ? (
            <div className="space-y-5 rounded-[22px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-6">
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-7 w-7 text-[var(--d2-blue)]" />
                <div>
                  <h2 className="text-lg font-bold text-[var(--d2-ink)]">
                    Demo Escrow Held · {booking.id}
                  </h2>
                  <p className="text-xs text-[var(--d2-muted)]">
                    {booking.venueName} · {booking.scheduledDate} at{" "}
                    {booking.scheduledTime} ({booking.durationHours}h)
                  </p>
                </div>
              </div>

              <div className="flex flex-col items-center gap-4 rounded-[18px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] p-5 text-center sm:flex-row sm:text-left">
                <div className="flex h-28 w-28 shrink-0 items-center justify-center rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-card)]">
                  <QrCode className="h-20 w-20 text-[var(--d2-ink)]" />
                </div>
                <div className="space-y-1.5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--d2-pale-lime-muted)]">
                    ARRIVAL CHECK-IN 4-DIGIT OTP
                  </p>
                  <p className="font-mono text-2xl font-extrabold tracking-[0.2em] text-[var(--d2-pale-lime-ink)]">
                    {booking.checkInOtp}
                  </p>
                  <p className="text-xs text-[var(--d2-pale-lime-muted)]">
                    Status:{" "}
                    <strong>
                      {booking.state === "in_progress"
                        ? "In Progress (Checked In)"
                        : booking.state.toUpperCase()}
                    </strong>{" "}
                    · Escrow: ₹{booking.totalAmountInr} (Demo)
                  </p>
                </div>
              </div>

              {booking.state === "confirmed" && (
                <div className="space-y-3 rounded-[16px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] p-4">
                  <p className="text-xs font-bold uppercase tracking-[0.08em] text-[var(--d2-ink)]">
                    On-site Arrival Check-In (4-Digit OTP / QR)
                  </p>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      type="text"
                      maxLength={4}
                      value={otpInput}
                      onChange={(e) => {
                        setOtpInput(e.target.value.replace(/\D/g, ""));
                        setOtpError(null);
                      }}
                      placeholder={`Enter 4-digit OTP (${booking.checkInOtp})`}
                      className="date2-input-base flex-1"
                    />
                    <button
                      type="button"
                      onClick={() => setOtpInput(booking.checkInOtp)}
                      className="min-h-[44px] rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-3 text-xs font-semibold"
                    >
                      Fill Demo OTP
                    </button>
                  </div>
                  {otpError && (
                    <p className="text-xs font-semibold text-[var(--d2-danger)]">
                      {otpError}
                    </p>
                  )}
                  <button
                    type="button"
                    onClick={handleVerifyArrivalOtp}
                    className="flex min-h-[46px] w-full items-center justify-center rounded-[12px] bg-[var(--d2-lime)] text-xs font-bold text-[var(--d2-ink-on-lime)]"
                  >
                    Verify Arrival &amp; Activate Safety HUD
                  </button>
                </div>
              )}

              <button
                type="button"
                onClick={() => router.push("/companions")}
                className="v2-btn-secondary w-full"
              >
                Back to Marketplace HUD
              </button>
            </div>
          ) : (
            <form
              onSubmit={handleConfirmBooking}
              className="space-y-5 rounded-[22px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-6"
            >
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-[var(--d2-muted)]">
                  1. Event Category (Public Events Only)
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="date2-input-base"
                >
                  {EVENT_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-[var(--d2-muted)]">
                    2. Date
                  </label>
                  <input
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className="date2-input-base"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-[0.08em] text-[var(--d2-muted)]">
                    Start Time
                  </label>
                  <input
                    type="time"
                    value={time}
                    onChange={(e) => setTime(e.target.value)}
                    className="date2-input-base"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs font-bold text-[var(--d2-ink)]">
                  <span>3. Duration</span>
                  <span>{durationHours} hours</span>
                </div>
                <input
                  type="range"
                  min={1}
                  max={6}
                  value={durationHours}
                  onChange={(e) => setDurationHours(Number(e.target.value))}
                  className="mt-2 w-full accent-[var(--d2-blue)]"
                />
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-bold uppercase tracking-[0.08em] text-[var(--d2-muted)]">
                  4. Public Venue &amp; Geofence Note
                </label>
                <select
                  value={venueName}
                  onChange={(e) => setVenueName(e.target.value)}
                  className="date2-input-base"
                >
                  {PUBLIC_VENUES_V2.map((v) => (
                    <option key={v.name} value={v.name}>
                      {v.name}
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-2 rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] px-3.5 py-2.5 text-xs text-[var(--d2-pale-lime-ink)]">
                  <MapPin className="h-4 w-4 shrink-0 text-[var(--d2-blue)]" />
                  <span>
                    {selectedVenue.type} · Public GPS Geofence ({selectedVenue.lat.toFixed(3)},{" "}
                    {selectedVenue.lng.toFixed(3)})
                  </span>
                </div>
              </div>

              <div className="space-y-2 rounded-[16px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] p-4 text-xs">
                <div className="flex items-center gap-1.5 font-bold text-[var(--d2-ink)]">
                  <Lock className="h-3.5 w-3.5 text-[var(--d2-blue)]" />
                  <span>SAFETY ESCROW BREAKDOWN (DEMO)</span>
                </div>
                <div className="flex justify-between text-[var(--d2-muted)]">
                  <span>
                    ₹{companion.hourlyRate} × {durationHours} hrs
                  </span>
                  <span className="font-bold text-[var(--d2-ink)]">
                    ₹{totalEscrow}
                  </span>
                </div>
                <div className="flex justify-between text-[var(--d2-muted)]">
                  <span>Safety Operations &amp; GPS Escrow Fee</span>
                  <span className="font-bold text-[var(--d2-blue)]">
                    ₹0 (Waived)
                  </span>
                </div>
                <div className="flex justify-between border-t border-[var(--d2-hairline)] pt-2 text-sm font-bold text-[var(--d2-ink)]">
                  <span>Total Held in Demo Escrow</span>
                  <span>₹{totalEscrow}</span>
                </div>
                <p className="text-[11px] text-[var(--d2-muted)]">
                  Demo only: no real funds are charged or moved.
                </p>
              </div>

              <button
                type="submit"
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[12px] bg-[var(--d2-lime)] text-sm font-bold text-[var(--d2-ink-on-lime)] hover:bg-[var(--d2-lime-hover)]"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>Lock Demo Escrow &amp; Confirm (₹{totalEscrow})</span>
              </button>
            </form>
          )}
        </div>
      </AppShellV2>
    </OnboardingGuard>
  );
}
