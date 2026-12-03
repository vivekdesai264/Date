"use client";

import React, { useEffect, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { usePortalSession } from "@/portals/guards/PortalSessionContext";
import type { SosBookingMarker } from "@/portals/mock/portalData";
import {
  acknowledgeSosDispatch,
  freezeBookingEscrow,
  getMapProviderConfig,
  getSosBookings,
  triggerMockSosEvent,
} from "@/portals/services/sosService";
import { Can } from "@/portals/ui/Can";
import { ConfirmDialog } from "@/portals/ui/ConfirmDialog";
import { KpiCard } from "@/portals/ui/KpiCard";
import { ReasonCodeModal } from "@/portals/ui/ReasonCodeModal";

const ESCROW_FREEZE_REASONS = [
  { code: "SOS_DISPUTE_HOLD", label: "Active SOS safety escalation hold" },
  { code: "VENUE_NO_SAFE_EXIT", label: "Partner venue safety protocol failure" },
] as const;

function playAlertBeep() {
  if (typeof window === "undefined") return;
  try {
    const Ctx = window.AudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.18);
  } catch {
    // Audio playback blocked or unavailable
  }
}

export function SosPortalView() {
  const { session, cityFilter } = usePortalSession();
  const [bookings, setBookings] = useState<SosBookingMarker[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [alertsEnabled, setAlertsEnabled] = useState(false);
  const [freezeConfirmOpen, setFreezeConfirmOpen] = useState(false);
  const [freezeReasonOpen, setFreezeReasonOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const mapConfig = getMapProviderConfig();

  useEffect(() => {
    const initial = getSosBookings(session);
    setBookings(initial);
    if (initial.length > 0) setSelectedId(initial[0].bookingId);
  }, [session]);

  const visible = bookings.filter(
    (b) => cityFilter === "ALL" || b.city === cityFilter
  );
  const activeBooking =
    visible.find((b) => b.bookingId === selectedId) ?? visible[0] ?? null;
  const highSos = visible.filter((b) => b.sosPriority === "high");

  const handleSimulateSos = (bookingId: string) => {
    const next = triggerMockSosEvent(session, bookingId);
    setBookings(next);
    if (alertsEnabled) playAlertBeep();
    setNotice(`High-priority SOS triggered on ${bookingId}.`);
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Active Bookings"
          value={visible.length}
          sublabel={`Map provider: ${mapConfig.provider.toUpperCase()}`}
          accent="aqua"
        />
        <KpiCard
          label="High-Priority SOS"
          value={highSos.length}
          sublabel={alertsEnabled ? "Audio beep armed" : "Click Enable alerts"}
          accent="pink"
        />
        <KpiCard
          label="QR / OTP Verified"
          value={
            visible.filter(
              (b) =>
                b.checkInStatus === "qr_checked_in" ||
                b.checkInStatus === "otp_verified"
            ).length
          }
          sublabel="Safe venue check-ins"
          accent="teal"
        />
        <KpiCard
          label="Escrow Frozen"
          value={visible.filter((b) => b.escrowFrozen).length}
          sublabel="Dispute holds active"
          accent="lilac"
        />
      </div>

      {/* High-Priority SOS Banner + Audio Opt-In */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[var(--a-neg)] bg-[var(--a-neg-bg)] p-4 text-[var(--a-neg)]">
        <div>
          <p className="text-sm font-bold">
            {highSos.length > 0
              ? `ACTIVE HIGH-PRIORITY SOS: ${highSos
                  .map((s) => `${s.bookingId} (${s.venueName})`)
                  .join(", ")}`
              : "No active high-priority SOS alerts in selected city."}
          </p>
          <p className="text-xs">
            Simulated dispatch stream active · Web Audio alert requires user opt-in.
          </p>
        </div>

        <button
          type="button"
          onClick={() => {
            const next = !alertsEnabled;
            setAlertsEnabled(next);
            if (next) playAlertBeep();
          }}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-[8px] bg-[var(--a-ink)] px-4 text-sm font-bold text-[var(--a-on-ink)] hover:bg-[var(--a-ink-hover)]"
        >
          {alertsEnabled ? (
            <Volume2 className="h-4 w-4 text-[var(--a-aqua)]" />
          ) : (
            <VolumeX className="h-4 w-4 text-[var(--a-neg-bg)]" />
          )}
          <span>{alertsEnabled ? "Alerts Enabled (Beep On)" : "Enable alerts"}</span>
        </button>
      </div>

      {notice && (
        <div className="rounded-[12px] border border-[var(--a-line)] bg-[var(--a-tint)] px-4 py-3 text-sm font-semibold text-[var(--a-ink)]">
          {notice}
        </div>
      )}

      {/* Bento: Keyless Interactive SVG City-Grid Map + Escalation Drawer */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="space-y-3 rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] p-4 shadow-[var(--a-shadow)] lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-bold text-[var(--a-ink)]">
              Live City-Grid Dispatch Map (SVG MapProvider)
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(2, Number((z + 0.2).toFixed(1))))}
                className="min-h-[48px] sm:min-h-[40px] rounded-[8px] border border-[var(--a-line)] bg-[var(--a-surface)] px-3 text-xs font-bold text-[var(--a-ink)] hover:bg-[var(--a-tint-2)]"
              >
                Zoom +
              </button>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.8, Number((z - 0.2).toFixed(1))))}
                className="min-h-[48px] sm:min-h-[40px] rounded-[8px] border border-[var(--a-line)] bg-[var(--a-surface)] px-3 text-xs font-bold text-[var(--a-ink)] hover:bg-[var(--a-tint-2)]"
              >
                Zoom -
              </button>
              <button
                type="button"
                onClick={() => setPan((p) => ({ ...p, x: p.x - 15 }))}
                className="min-h-[48px] sm:min-h-[40px] rounded-[8px] border border-[var(--a-line)] bg-[var(--a-surface)] px-2.5 text-xs font-bold text-[var(--a-ink)] hover:bg-[var(--a-tint-2)]"
              >
                Pan
              </button>
              <button
                type="button"
                onClick={() => {
                  setZoom(1);
                  setPan({ x: 0, y: 0 });
                }}
                className="min-h-[48px] sm:min-h-[40px] rounded-[8px] border border-[var(--a-line)] bg-[var(--a-surface)] px-2.5 text-xs font-bold text-[var(--a-ink)] hover:bg-[var(--a-tint-2)]"
              >
                Reset
              </button>
            </div>
          </div>

          <div className="overflow-hidden rounded-[12px] border border-[var(--a-line)] bg-[var(--a-tint-2)]">
            <svg
              viewBox="0 0 400 260"
              role="img"
              aria-label="Live SOS dispatch map"
              className="w-full h-auto"
            >
              <g transform={`translate(${pan.x} ${pan.y}) scale(${zoom})`}>
                {[40, 80, 120, 160, 200, 240, 280, 320, 360].map((x) => (
                  <line
                    key={`gx-${x}`}
                    x1={x}
                    y1={0}
                    x2={x}
                    y2={260}
                    stroke="var(--a-line)"
                    strokeWidth="1"
                  />
                ))}
                {[40, 80, 120, 160, 200, 240].map((y) => (
                  <line
                    key={`gy-${y}`}
                    x1={0}
                    y1={y}
                    x2={400}
                    y2={y}
                    stroke="var(--a-line)"
                    strokeWidth="1"
                  />
                ))}
                {visible.map((b) => {
                  const cx = (b.xPct / 100) * 360 + 20;
                  const cy = (b.yPct / 100) * 220 + 20;
                  const isHigh = b.sosPriority === "high";
                  const selected = activeBooking?.bookingId === b.bookingId;
                  return (
                    <g
                      key={b.bookingId}
                      onClick={() => setSelectedId(b.bookingId)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={cx}
                        cy={cy}
                        r={selected ? 22 : 16}
                        fill={isHigh ? "var(--a-neg-bg)" : "var(--a-sky)"}
                        fillOpacity="0.85"
                        stroke={isHigh ? "var(--a-neg)" : "var(--a-ink)"}
                        strokeDasharray="3 2"
                      />
                      <circle
                        cx={cx}
                        cy={cy}
                        r={8}
                        fill={isHigh ? "var(--a-neg)" : "var(--a-aqua)"}
                        stroke="var(--a-ink)"
                        strokeWidth="2"
                      />
                      <text
                        x={cx}
                        y={cy + 20}
                        textAnchor="middle"
                        fontSize="9"
                        fontWeight="700"
                        fill="var(--a-ink)"
                      >
                        {b.bookingId}
                      </text>
                    </g>
                  );
                })}
              </g>
            </svg>
          </div>
        </div>

        {/* Escalation Drawer */}
        <div className="space-y-4 rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] p-5 shadow-[var(--a-shadow)] lg:col-span-5">
          {activeBooking ? (
            <>
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="font-mono text-xs font-bold text-[var(--a-text-2)]">
                    {activeBooking.bookingId} · {activeBooking.userRef}
                  </p>
                  <h2 className="text-lg font-bold text-[var(--a-ink)]">
                    {activeBooking.venueName}
                  </h2>
                  <p className="text-sm text-[var(--a-text-2)]">
                    {activeBooking.neighborhood}, {activeBooking.city}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                    activeBooking.sosPriority === "high"
                      ? "bg-[var(--a-neg-bg)] text-[var(--a-neg)] border border-[var(--a-neg)]"
                      : "bg-[var(--a-pos-bg)] text-[var(--a-pos)]"
                  }`}
                >
                  {activeBooking.checkInStatus}
                </span>
              </div>

              <div className="rounded-[12px] border border-[var(--a-line)] bg-[var(--a-tint-2)] p-3.5 text-sm text-[var(--a-ink)]">
                <p>
                  <strong>Emergency Contact:</strong>{" "}
                  {activeBooking.emergencyContactMasked}
                </p>
                <p className="mt-1">
                  <strong>Escrow Hold:</strong> ₹{activeBooking.escrowAmountInr} (
                  {activeBooking.escrowFrozen ? "FROZEN" : "Active pool"})
                </p>
                <p className="mt-2 font-bold text-[var(--a-ink)]">
                  Live GPS Trail Polyline:
                </p>
                <svg viewBox="0 0 220 46" className="mt-1 w-full h-auto">
                  <polyline
                    fill="none"
                    stroke="var(--a-ink)"
                    strokeWidth="2.5"
                    points={activeBooking.gpsTrail
                      .map((pt, i) => `${16 + i * 80},${32 - (i % 2) * 14}`)
                      .join(" ")}
                  />
                  {activeBooking.gpsTrail.map((pt, i) => (
                    <circle
                      key={pt.time}
                      cx={16 + i * 80}
                      cy={32 - (i % 2) * 14}
                      r="4"
                      fill="var(--a-aqua)"
                      stroke="var(--a-ink)"
                    />
                  ))}
                </svg>
                <p className="mt-1 font-mono text-xs text-[var(--a-text-2)]">
                  {activeBooking.gpsTrail
                    .map((g) => `${g.time} (${g.lat.toFixed(3)},${g.lng.toFixed(3)})`)
                    .join(" → ")}
                </p>
              </div>

              <div className="space-y-2">
                <Can permission="sos:respond">
                  <button
                    type="button"
                    onClick={() => handleSimulateSos(activeBooking.bookingId)}
                    className="min-h-[48px] w-full rounded-[8px] bg-[var(--a-neg)] px-4 text-sm font-bold text-[var(--a-on-ink)] hover:opacity-90"
                  >
                    Simulate SOS Trigger (POST /sos)
                  </button>
                </Can>

                <Can permission="sos:respond">
                  <button
                    type="button"
                    onClick={() => {
                      const next = acknowledgeSosDispatch(
                        session,
                        activeBooking.bookingId
                      );
                      setBookings(next);
                      setNotice(
                        `Safety check cleared on ${activeBooking.bookingId}.`
                      );
                    }}
                    className="min-h-[48px] w-full rounded-[8px] bg-[var(--a-aqua)] px-4 text-sm font-bold text-[var(--a-ink)] hover:bg-[var(--a-aqua-2)]"
                  >
                    Acknowledge &amp; Clear Alert
                  </button>
                </Can>

                <Can permission="escrow:freeze">
                  <button
                    type="button"
                    disabled={activeBooking.escrowFrozen}
                    onClick={() => setFreezeConfirmOpen(true)}
                    className="min-h-[48px] w-full rounded-[8px] bg-[var(--a-ink)] px-4 text-sm font-bold text-[var(--a-on-ink)] hover:bg-[var(--a-ink-hover)] disabled:bg-[var(--a-tint)] disabled:text-[var(--a-text-2)]"
                  >
                    {activeBooking.escrowFrozen
                      ? "Escrow Dispute Frozen ✓"
                      : "Freeze Escrow Dispute"}
                  </button>
                </Can>
              </div>
            </>
          ) : (
            <p className="text-sm text-[var(--a-text-2)]">
              No active bookings in selected city filter.
            </p>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={freezeConfirmOpen}
        title={`Freeze Escrow for ${activeBooking?.bookingId ?? ""}?`}
        body="Halts automated 80/20 payout release pending Trust & Safety investigation."
        confirmLabel="Continue to Reason"
        onCancel={() => setFreezeConfirmOpen(false)}
        onConfirm={() => {
          setFreezeConfirmOpen(false);
          setFreezeReasonOpen(true);
        }}
      />

      <ReasonCodeModal
        open={freezeReasonOpen}
        title="Escrow Freeze Reason"
        description="Mandatory reason logged to append-only audit trail."
        confirmLabel="Freeze Escrow"
        reasonOptions={ESCROW_FREEZE_REASONS}
        onCancel={() => setFreezeReasonOpen(false)}
        onConfirm={(reasonCode, note) => {
          if (!activeBooking) return;
          const next = freezeBookingEscrow(
            session,
            activeBooking.bookingId,
            reasonCode,
            note
          );
          setBookings(next);
          setFreezeReasonOpen(false);
          setNotice(`Escrow frozen on ${activeBooking.bookingId} (${reasonCode}).`);
        }}
      />
    </div>
  );
}
