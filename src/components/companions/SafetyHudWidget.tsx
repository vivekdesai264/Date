"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ShieldAlert, ShieldCheck } from "lucide-react";
import { SosOverlay } from "@/components/safety/SosOverlay";
import {
  COMPANION_BOOKING_EVENT,
  readActiveCompanionBookingV2,
  type CompanionBookingV2,
} from "@/lib/v2/date2V2State";
import { triggerCompanionBookingSos } from "@/lib/companions/companionsService";

export function SafetyHudWidget() {
  const [booking, setBooking] = useState<CompanionBookingV2 | null>(null);
  const [sosOpen, setSosOpen] = useState(false);

  useEffect(() => {
    const sync = () => setBooking(readActiveCompanionBookingV2());
    sync();
    window.addEventListener(COMPANION_BOOKING_EVENT, sync);
    window.addEventListener("storage", sync);
    return () => {
      window.removeEventListener(COMPANION_BOOKING_EVENT, sync);
      window.removeEventListener("storage", sync);
    };
  }, []);

  if (!booking) return null;

  const isSos = booking.bookingState === "sos_triggered";
  const isLive = booking.bookingState === "in_progress";

  return (
    <>
      <div
        role="region"
        aria-label="Active Companion Safety HUD"
        className={`flex flex-wrap items-center justify-between gap-2.5 rounded-[14px] border px-3.5 py-2.5 text-xs ${
          isSos
            ? "border-[var(--d2-danger)] bg-[var(--d2-danger-soft)] text-[var(--d2-ink)]"
            : "border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] text-[var(--d2-pale-lime-ink)]"
        }`}
      >
        <div className="flex min-w-0 items-center gap-2">
          <ShieldCheck
            className={`h-4 w-4 shrink-0 ${
              isSos ? "text-[var(--d2-danger)]" : "text-[var(--d2-blue)]"
            }`}
          />
          <p className="truncate font-semibold">
            {isSos
              ? `DEMO SOS LOGGED · ${booking.companionName} (${booking.publicVenueName})`
              : isLive
                ? `Safety HUD Active · ${booking.companionName} at ${booking.publicVenueName} · Demo Escrow`
                : `Booking Confirmed · ${booking.companionName} · Check-in OTP: ${booking.checkInOtp}`}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <Link
            href={`/companions/${encodeURIComponent(booking.companionId)}/book?bookingId=${encodeURIComponent(booking.id)}`}
            className="inline-flex min-h-[36px] items-center rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-3 font-semibold text-[var(--d2-ink)] hover:opacity-90"
          >
            Session
          </Link>
          <button
            type="button"
            onClick={() => {
              const next = triggerCompanionBookingSos(booking.id);
              if (next) setBooking(next);
              setSosOpen(true);
            }}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-[10px] bg-[var(--d2-danger)] px-3 font-bold text-[var(--d2-on-dark)] hover:opacity-90"
          >
            <ShieldAlert className="h-3.5 w-3.5" />
            <span>SOS</span>
          </button>
        </div>
      </div>

      <SosOverlay
        open={sosOpen}
        partnerName={booking.companionName}
        contextLabel="Companion booking SOS"
        onClose={() => setSosOpen(false)}
      />
    </>
  );
}
