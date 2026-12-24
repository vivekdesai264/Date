"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  CheckCircle2,
  Lock,
  MapPin,
  QrCode,
  ShieldAlert,
  ShieldCheck,
  XCircle,
} from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { SosOverlay } from "@/components/safety/SosOverlay";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import { useBillingStatus } from "@/components/v2/SubscriptionLinkPill";
import { getEffectiveLimits } from "@/config/plans";
import {
  COMPANION_EVENT_CATEGORIES,
  calculateEscrowBreakdown,
  cancelCompanionBooking,
  checkInCompanionBookingWithOtp,
  completeCompanionBooking,
  createDemoCompanionBooking,
  getCompanionById,
  triggerCompanionBookingSos,
  type CompanionProfileV2,
} from "@/lib/companions/companionsService";
import {
  COMPANION_BOOKING_EVENT,
  readCompanionBookingsV2,
  type CompanionBookingV2,
} from "@/lib/v2/date2V2State";

export function CompanionBookingFlowView({
  companionId,
}: {
  companionId: string;
}) {
  const searchParams = useSearchParams();
  const requestedBookingId = searchParams.get("bookingId");
  const { tierId, activeTierName } = useBillingStatus();
  const entitlements = getEffectiveLimits(tierId);
  const planDisplayName = activeTierName ?? "Free";

  const [companion, setCompanion] = useState<CompanionProfileV2 | null>(null);
  const [loading, setLoading] = useState(true);
  const [bookings, setBookings] = useState<CompanionBookingV2[]>([]);
  const [activeBooking, setActiveBooking] = useState<CompanionBookingV2 | null>(
    null
  );

  const [eventCategory, setEventCategory] = useState<string>(
    COMPANION_EVENT_CATEGORIES[0]
  );
  const [dateStr, setDateStr] = useState<string>(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [timeStr, setTimeStr] = useState<string>("18:00");
  const [durationHours, setDurationHours] = useState<number>(2);
  const [venueName, setVenueName] = useState<string>("");
  const [venueAddress, setVenueAddress] = useState<string>("");
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [otpInput, setOtpInput] = useState("");
  const [otpError, setOtpError] = useState<string | null>(null);
  const [sosOpen, setSosOpen] = useState(false);

  useEffect(() => {
    const syncBookings = () => {
      const list = readCompanionBookingsV2();
      setBookings(list);
      if (requestedBookingId) {
        const found = list.find((b) => b.id === requestedBookingId) ?? null;
        setActiveBooking(found);
      }
    };
    syncBookings();
    window.addEventListener(COMPANION_BOOKING_EVENT, syncBookings);
    return () =>
      window.removeEventListener(COMPANION_BOOKING_EVENT, syncBookings);
  }, [requestedBookingId]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getCompanionById(companionId)
      .then((found) => {
        if (active) setCompanion(found);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [companionId]);

  const bookingsThisMonth = useMemo(() => {
    const now = new Date();
    return bookings.filter((b) => {
      if (b.bookingState === "cancelled") return false;
      const d = new Date(b.createdAt);
      return (
        d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth()
      );
    }).length;
  }, [bookings]);

  const limitReached =
    entitlements.companionBookingsPerMonth !== -1 &&
    bookingsThisMonth >= entitlements.companionBookingsPerMonth;

  if (loading) {
    return (
      <OnboardingGuard requiredStage="completed">
        <AppShellV2
          activeNav="companions"
          topBarTitle="Book Safety Escrow"
          eyebrow="COMPANION BOOKING · DEMO"
          title="Preparing booking..."
          backHref={`/companions/${encodeURIComponent(companionId)}`}
        >
          <div className="rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-8 text-center text-sm text-[var(--d2-muted)]">
            Loading booking details...
          </div>
        </AppShellV2>
      </OnboardingGuard>
    );
  }

  if (!companion) {
    return (
      <OnboardingGuard requiredStage="completed">
        <AppShellV2
          activeNav="companions"
          topBarTitle="Companion not found"
          eyebrow="COMPANIONS"
          title="Companion not found"
          backHref="/companions"
        >
          <Link href="/companions" className="v2-btn-primary">
            Browse Companions
          </Link>
        </AppShellV2>
      </OnboardingGuard>
    );
  }

  const fees = calculateEscrowBreakdown(companion.hourlyRate, durationHours);

  const handleConfirmBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    if (limitReached || submitting) return;
    if (!venueName.trim() || !venueAddress.trim()) {
      setFormError(
        "Enter a public venue name and street address before locking Demo escrow."
      );
      return;
    }
    setFormError(null);
    setSubmitting(true);
    try {
      const created = await createDemoCompanionBooking({
        companion,
        scheduledDateTime: `${dateStr} ${timeStr}`,
        durationHours,
        eventCategory,
        publicVenueName: venueName,
        publicVenueAddress: venueAddress,
      });
      setActiveBooking(created);
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeBooking) return;
    const res = checkInCompanionBookingWithOtp(activeBooking.id, otpInput);
    if (res.error || !res.booking) {
      setOtpError(res.error ?? "Invalid OTP.");
      return;
    }
    setOtpError(null);
    setActiveBooking(res.booking);
  };

  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="companions"
        topBarTitle="Book Safety Escrow"
        eyebrow="ESCROW PROTECTED · DEMO"
        title={
          activeBooking
            ? `Session with ${companion.name}`
            : `Book ${companion.name}`
        }
        subtitle="Demo booking simulation — no payment is charged or held."
        backHref={`/companions/${encodeURIComponent(companion.id)}`}
      >
        <div className="mx-auto max-w-3xl space-y-5">
          {activeBooking ? (
            <div className="space-y-5">
              {/* Escrow & Booking Status Card */}
              <div className="rounded-[22px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5 sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--d2-blue)]">
                      DEMO ESCROW STATUS ·{" "}
                      {activeBooking.escrowStatus.replaceAll("_", " ").toUpperCase()}
                    </p>
                    <h2 className="mt-1 text-xl font-bold text-[var(--d2-ink)]">
                      {activeBooking.eventCategory} ·{" "}
                      <span className="capitalize">
                        {activeBooking.bookingState.replaceAll("_", " ")}
                      </span>
                    </h2>
                    <p className="mt-1 text-xs text-[var(--d2-muted)]">
                      {activeBooking.publicVenueName} ·{" "}
                      {activeBooking.publicVenueAddress} ·{" "}
                      {activeBooking.scheduledDateTime} ({activeBooking.durationHours}h)
                    </p>
                  </div>
                  <span className="rounded-full bg-[var(--d2-pale-lime)] px-3 py-1 text-xs font-bold tabular-nums text-[var(--d2-pale-lime-ink)]">
                    Demo ₹{activeBooking.totalAmount}
                  </span>
                </div>

                {/* OTP & QR Check-in Block */}
                {(activeBooking.bookingState === "confirmed" ||
                  activeBooking.bookingState === "in_progress") && (
                  <div className="mt-5 grid grid-cols-1 gap-4 border-t border-[var(--d2-hairline)] pt-5 sm:grid-cols-2">
                    <div className="rounded-[16px] bg-[var(--d2-muted-fill)] p-4">
                      <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--d2-muted)]">
                        4-DIGIT SAFETY CHECK-IN OTP
                      </p>
                      <p className="mt-2 text-2xl font-bold tracking-[0.2em] tabular-nums text-[var(--d2-ink)]">
                        {activeBooking.checkInOtp}
                      </p>
                      <p className="mt-1 text-xs text-[var(--d2-muted)]">
                        Public-venue geofence check-in preview (no GPS tracking).
                      </p>
                    </div>

                    <div className="flex items-center gap-3 rounded-[16px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] p-4">
                      <QrCode className="h-10 w-10 shrink-0 text-[var(--d2-blue)]" />
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[var(--d2-ink)]">
                          Demo Check-in Token
                        </p>
                        <p className="truncate text-[11px] text-[var(--d2-muted)]">
                          {activeBooking.qrCodeToken}
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* Enter OTP when Confirmed */}
                {activeBooking.bookingState === "confirmed" && (
                  <form
                    onSubmit={handleVerifyOtp}
                    className="mt-4 space-y-3 border-t border-[var(--d2-hairline)] pt-4"
                  >
                    <label
                      htmlFor="companion-otp-input"
                      className="block text-xs font-bold text-[var(--d2-ink)]"
                    >
                      Enter 4-digit OTP to start safe check-in ({activeBooking.checkInOtp})
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <input
                        id="companion-otp-input"
                        type="text"
                        inputMode="numeric"
                        maxLength={4}
                        value={otpInput}
                        onChange={(e) => setOtpInput(e.target.value)}
                        placeholder="7492"
                        className="date2-input-base !min-h-[48px] max-w-[160px] text-center font-bold tracking-[0.2em] tabular-nums"
                      />
                      <button type="submit" className="v2-btn-primary">
                        Verify OTP &amp; Check In
                      </button>
                    </div>
                    {otpError && (
                      <p className="text-xs font-semibold text-[var(--d2-danger)]">
                        {otpError}
                      </p>
                    )}
                  </form>
                )}

                {activeBooking.bookingState === "in_progress" && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-[var(--d2-pale-lime)] p-4">
                    <div className="flex items-center gap-2 text-xs font-bold text-[var(--d2-pale-lime-ink)]">
                      <CheckCircle2 className="h-4 w-4 text-[var(--d2-blue)]" />
                      <span>
                        Checked in safely · Demo Escrow release ready when done.
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const updated = completeCompanionBooking(activeBooking.id);
                        if (updated) setActiveBooking(updated);
                      }}
                      className="v2-btn-primary text-xs"
                    >
                      Complete Session (Release Demo Escrow)
                    </button>
                  </div>
                )}

                {/* Controls row: SOS & Cancel */}
                <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-[var(--d2-hairline)] pt-4">
                  {(activeBooking.bookingState === "confirmed" ||
                    activeBooking.bookingState === "in_progress" ||
                    activeBooking.bookingState === "sos_triggered") && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          const updated = triggerCompanionBookingSos(
                            activeBooking.id
                          );
                          if (updated) setActiveBooking(updated);
                          setSosOpen(true);
                        }}
                        className="inline-flex min-h-[48px] items-center gap-2 rounded-[12px] bg-[var(--d2-danger)] px-5 text-sm font-bold text-[var(--d2-on-dark)] hover:opacity-90"
                      >
                        <ShieldAlert className="h-4 w-4" />
                        <span>Emergency SOS</span>
                      </button>

                      {activeBooking.bookingState !== "sos_triggered" && (
                        <button
                          type="button"
                          onClick={() => {
                            const updated = cancelCompanionBooking(
                              activeBooking.id
                            );
                            if (updated) setActiveBooking(updated);
                          }}
                          className="v2-btn-secondary"
                        >
                          <XCircle className="h-4 w-4" />
                          <span>Cancel &amp; Demo Refund</span>
                        </button>
                      )}
                    </>
                  )}

                  <Link href="/companions" className="v2-btn-secondary">
                    All Companions
                  </Link>
                </div>
              </div>
            </div>
          ) : (
            <form
              onSubmit={(e) => void handleConfirmBooking(e)}
              className="space-y-5 rounded-[22px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5 sm:p-6"
            >
              {limitReached && (
                <div className="rounded-[14px] border border-[var(--d2-danger)]/40 bg-[var(--d2-danger-soft)] p-4 text-xs text-[var(--d2-ink)]">
                  <p className="font-bold text-[var(--d2-danger)]">
                    Monthly Companion limit reached on {planDisplayName}
                  </p>
                  <p className="mt-1">
                    Upgrade to Basic (3/mo) or Pro (Unlimited) to book additional Demo sessions.
                  </p>
                  <Link href="/plans" className="v2-btn-primary mt-3 text-xs">
                    View Subscription Plans
                  </Link>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="bk-category"
                    className="mb-1.5 block text-xs font-bold uppercase tracking-[0.06em] text-[var(--d2-muted)]"
                  >
                    Public event category
                  </label>
                  <select
                    id="bk-category"
                    value={eventCategory}
                    onChange={(e) => setEventCategory(e.target.value)}
                    className="date2-input-base"
                  >
                    {COMPANION_EVENT_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="bk-duration"
                    className="mb-1.5 block text-xs font-bold uppercase tracking-[0.06em] text-[var(--d2-muted)]"
                  >
                    Duration (hours)
                  </label>
                  <select
                    id="bk-duration"
                    value={durationHours}
                    onChange={(e) => setDurationHours(Number(e.target.value))}
                    className="date2-input-base"
                  >
                    {[1, 2, 3, 4, 5, 6].map((h) => (
                      <option key={h} value={h}>
                        {h} {h === 1 ? "hour" : "hours"}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="bk-date"
                    className="mb-1.5 block text-xs font-bold uppercase tracking-[0.06em] text-[var(--d2-muted)]"
                  >
                    Date
                  </label>
                  <input
                    id="bk-date"
                    type="date"
                    value={dateStr}
                    onChange={(e) => setDateStr(e.target.value)}
                    className="date2-input-base"
                  />
                </div>

                <div>
                  <label
                    htmlFor="bk-time"
                    className="mb-1.5 block text-xs font-bold uppercase tracking-[0.06em] text-[var(--d2-muted)]"
                  >
                    Start time
                  </label>
                  <input
                    id="bk-time"
                    type="time"
                    value={timeStr}
                    onChange={(e) => setTimeStr(e.target.value)}
                    className="date2-input-base"
                  />
                </div>
              </div>

              <div className="space-y-3 border-t border-[var(--d2-hairline)] pt-4">
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-[0.06em] text-[var(--d2-muted)]">
                  <MapPin className="h-3.5 w-3.5 text-[var(--d2-blue)]" />
                  <span>Public venue details (no private addresses)</span>
                </p>

                <input
                  type="text"
                  value={venueName}
                  onChange={(e) => setVenueName(e.target.value)}
                  placeholder="Public venue name (e.g. Kala Ghoda Café, MG Road)"
                  className="date2-input-base"
                />
                <input
                  type="text"
                  value={venueAddress}
                  onChange={(e) => setVenueAddress(e.target.value)}
                  placeholder="Locality & city"
                  className="date2-input-base"
                />
                <p className="text-[11px] text-[var(--d2-muted)]">
                  Public-venue geofence rule (Demo): check-in verifies via 4-digit OTP. Browser GPS is not tracked.
                </p>
              </div>

              {/* Demo Escrow Fee Breakdown */}
              <div className="space-y-2 rounded-[16px] bg-[var(--d2-muted-fill)] p-4 text-xs">
                <div className="flex items-center justify-between font-bold text-[var(--d2-ink)]">
                  <span className="flex items-center gap-1.5">
                    <Lock className="h-3.5 w-3.5 text-[var(--d2-blue)]" />
                    Demo Safety Escrow Breakdown
                  </span>
                  <span className="rounded-full bg-[var(--d2-pale-lime)] px-2 py-0.5 text-[10px] font-bold text-[var(--d2-pale-lime-ink)]">
                    DEMO · NOT CHARGED
                  </span>
                </div>
                <div className="flex justify-between text-[var(--d2-muted)]">
                  <span>
                    Base ({durationHours}h × ₹{companion.hourlyRate})
                  </span>
                  <span className="tabular-nums">₹{fees.baseFare}</span>
                </div>
                <div className="flex justify-between text-[var(--d2-muted)]">
                  <span>Safety Shield Fee (Demo)</span>
                  <span className="tabular-nums">₹{fees.safetyFee}</span>
                </div>
                <div className="flex justify-between text-[var(--d2-muted)]">
                  <span>Platform Fee (5% Demo)</span>
                  <span className="tabular-nums">₹{fees.platformFee}</span>
                </div>
                <div className="flex justify-between border-t border-[var(--d2-hairline)] pt-2 text-sm font-bold text-[var(--d2-ink)]">
                  <span>Total Held in Demo Escrow</span>
                  <span className="tabular-nums">₹{fees.totalAmount}</span>
                </div>
              </div>

              {formError && (
                <p
                  role="alert"
                  className="text-xs font-semibold text-[var(--d2-danger)]"
                >
                  {formError}
                </p>
              )}

              <button
                type="submit"
                disabled={limitReached || submitting}
                className="v2-btn-primary w-full disabled:cursor-not-allowed disabled:opacity-50"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>
                  {submitting
                    ? "Locking Demo Escrow..."
                    : `Confirm Demo Booking (₹${fees.totalAmount})`}
                </span>
              </button>
            </form>
          )}
        </div>

        <SosOverlay
          open={sosOpen}
          partnerName={companion.name}
          contextLabel="Companion booking SOS"
          onClose={() => setSosOpen(false)}
        />
      </AppShellV2>
    </OnboardingGuard>
  );
}
