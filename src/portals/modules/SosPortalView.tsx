"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Activity,
  AlertTriangle,
  Lock,
  MapPin,
  PhoneCall,
  Radio,
  ShieldCheck,
  Volume2,
  VolumeX,
} from "lucide-react";
import { can } from "@/portals/auth/permissions";
import { usePortalSession } from "@/portals/guards/PortalSessionContext";
import type { AuditLogEntry, SosBookingMarker } from "@/portals/mock/portalData";
import { readAuditEntriesForRoleModule } from "@/portals/services/auditService";
import {
  acknowledgeSosDispatch,
  freezeBookingEscrow,
  getMapProviderConfig,
  getSosBookings,
  triggerMockSosEvent,
} from "@/portals/services/sosService";
import { Can } from "@/portals/ui/Can";
import { ConfirmDialog } from "@/portals/ui/ConfirmDialog";
import { ReasonCodeModal } from "@/portals/ui/ReasonCodeModal";
import {
  AdminEmptyState,
  AdminKpiStrip,
  AdminPageHeader,
  AdminReadOnlyButton,
  AdminSkeleton,
  AdminTable,
  AdminToastStack,
  formatInr,
  formatIstTimestamp,
  type AdminToast,
} from "@/components/admin/AdminPrimitives";
import { appendAdminNotification } from "@/components/admin/adminStorage";

export function SosPortalView() {
  const { session, cityFilter } = usePortalSession();
  const [markers, setMarkers] = useState<SosBookingMarker[]>([]);
  const [auditEntries, setAuditEntries] = useState<AuditLogEntry[]>([]);
  const [selectedBookingId, setSelectedBookingId] = useState<string | null>(
    null
  );
  const [detailTab, setDetailTab] = useState<"telemetry" | "contact" | "audit">(
    "telemetry"
  );
  const [pulseLive, setPulseLive] = useState<boolean>(true);
  const [audioAlerts, setAudioAlerts] = useState<boolean>(false);
  const [pulseTick, setPulseTick] = useState<number>(0);

  const [confirmAck, setConfirmAck] = useState<SosBookingMarker | null>(null);
  const [freezeTarget, setFreezeTarget] = useState<SosBookingMarker | null>(
    null
  );
  const [toasts, setToasts] = useState<AdminToast[]>([]);

  const mapConfig = useMemo(() => getMapProviderConfig(), []);

  function pushToast(message: string) {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [{ id, message }, ...prev].slice(0, 3));
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }

  useEffect(() => {
    if (!session) return;
    const rows = getSosBookings(session);
    setMarkers(rows);
    setAuditEntries(readAuditEntriesForRoleModule(session, "sos"));
    if (rows.length > 0 && !selectedBookingId) {
      const firstAlert = rows.find((r) => r.checkInStatus === "sos_triggered");
      setSelectedBookingId((firstAlert ?? rows[0]).bookingId);
    }
  }, [session, selectedBookingId]);

  useEffect(() => {
    if (!pulseLive) return;
    const id = window.setInterval(() => {
      setPulseTick((t) => t + 1);
    }, 4000);
    return () => window.clearInterval(id);
  }, [pulseLive]);

  const cityMarkers = useMemo(
    () =>
      markers.filter((m) => cityFilter === "ALL" || m.city === cityFilter),
    [markers, cityFilter]
  );

  const selectedMarker = useMemo(
    () =>
      cityMarkers.find((m) => m.bookingId === selectedBookingId) ??
      cityMarkers[0] ??
      null,
    [cityMarkers, selectedBookingId]
  );

  if (!session) return <AdminSkeleton rows={4} />;

  const sosTriggered = cityMarkers.filter(
    (m) => m.checkInStatus === "sos_triggered"
  ).length;
  const frozenEscrowInr = cityMarkers
    .filter((m) => m.escrowFrozen)
    .reduce((s, m) => s + m.escrowAmountInr, 0);
  const checkedInCount = cityMarkers.filter(
    (m) =>
      m.checkInStatus === "qr_checked_in" || m.checkInStatus === "otp_verified"
  ).length;

  function playAlertTone() {
    if (!audioAlerts || typeof window === "undefined") return;
    try {
      const ctx = new window.AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = 880;
      gain.gain.value = 0.04;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.16);
    } catch {
      // Safe fallback when AudioContext blocked
    }
  }

  function handleTriggerMockSos(bookingId: string) {
    if (!session) return;
    const next = triggerMockSosEvent(session, bookingId);
    setMarkers(next);
    setAuditEntries(readAuditEntriesForRoleModule(session, "sos"));
    setSelectedBookingId(bookingId);
    playAlertTone();
    appendAdminNotification({
      title: `SOS escalated on ${bookingId}`,
      detail: "Priority safety pin requires dispatch acknowledgement.",
      timeLabel: "Just now",
      href: "/admin/sos",
    });
    pushToast(`Triggered live SOS beacon for ${bookingId}.`);
  }

  function handleAckConfirm() {
    if (!session || !confirmAck) return;
    const next = acknowledgeSosDispatch(session, confirmAck.bookingId);
    setMarkers(next);
    setAuditEntries(readAuditEntriesForRoleModule(session, "sos"));
    pushToast(`Cleared SOS escalation on ${confirmAck.bookingId}.`);
    setConfirmAck(null);
  }

  function handleFreezeConfirm(reasonCode: string, note: string) {
    if (!session || !freezeTarget) return;
    const next = freezeBookingEscrow(
      session,
      freezeTarget.bookingId,
      reasonCode,
      note
    );
    setMarkers(next);
    setAuditEntries(readAuditEntriesForRoleModule(session, "sos"));
    pushToast(
      `Froze ${formatInr(freezeTarget.escrowAmountInr)} escrow on ${freezeTarget.bookingId}.`
    );
    setFreezeTarget(null);
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow={`Venue Safety Dispatch · Map Engine: ${mapConfig.provider.toUpperCase()}`}
        title="Live SOS Emergency Dispatch"
        purpose="Monitor geofenced date venue check-ins, inspect GPS trails & emergency contacts, and freeze companion escrow on dispatch."
        actions={
          <>
            <button
              type="button"
              onClick={() => setPulseLive((p) => !p)}
              className={`inline-flex items-center gap-1.5 rounded-[8px] border px-3 py-2 text-xs font-semibold ${
                pulseLive
                  ? "border-[var(--a-pos)] bg-[var(--a-pos-bg)] text-[var(--a-pos)]"
                  : "border-[var(--a-line)] bg-[var(--a-surface)] text-[var(--a-text-2)]"
              }`}
            >
              <Radio className="h-3.5 w-3.5" />
              Telemetry Pulse: {pulseLive ? "Live" : "Paused"}
            </button>
            <button
              type="button"
              onClick={() => setAudioAlerts((a) => !a)}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--a-line)] bg-[var(--a-surface)] px-3 py-2 text-xs font-semibold text-[var(--a-ink)] hover:bg-[var(--a-tint-2)]"
            >
              {audioAlerts ? (
                <Volume2 className="h-3.5 w-3.5 text-[var(--a-pos)]" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 text-[var(--a-text-2)]" />
              )}
              {audioAlerts ? "Audio Beacon On" : "Audio Muted"}
            </button>
          </>
        }
      />

      <AdminKpiStrip
        items={[
          {
            label: "Active SOS Pins",
            value: sosTriggered,
            meta: "Highest responder dispatch tier",
            highlight: sosTriggered > 0,
            tone: sosTriggered > 0 ? "negative" : "positive",
          },
          {
            label: "Frozen Dispute Escrow",
            value: formatInr(frozenEscrowInr),
            meta: "80/20 settlement locked safely",
            tone: frozenEscrowInr > 0 ? "warning" : "default",
          },
          {
            label: "QR / OTP Verified",
            value: checkedInCount,
            meta: `Out of ${cityMarkers.length} tracked bookings`,
            tone: "positive",
          },
          {
            label: "Telemetry Heartbeat",
            value: pulseLive ? `Beat #${pulseTick + 1}` : "Paused",
            meta: "150m venue POI geofence radius",
          },
        ]}
      />

      {/* 7 / 5 Asymmetric Map + Escalation Panel */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 7 cols: City-Grid SVG Geofence Map + Table */}
        <div className="space-y-5 lg:col-span-7">
          <div className="rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] p-4 shadow-[var(--a-shadow)]">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-2 font-semibold text-[var(--a-ink)]">
                <MapPin className="h-4 w-4 text-[var(--a-pos)]" />
                City POI Geofence Radar ({cityFilter === "ALL" ? "Pan-India Grid" : cityFilter})
              </div>
              <div className="flex items-center gap-3 text-[11px] text-[var(--a-text-2)]">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--a-neg)]" />
                  SOS Escalated
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--a-pos)]" />
                  QR/OTP Verified
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--a-warn)]" />
                  Awaiting Check-in
                </span>
              </div>
            </div>

            <div className="overflow-hidden rounded-[10px] border border-[var(--a-line)] bg-[var(--a-canvas)]">
              <svg
                viewBox="0 0 600 280"
                role="img"
                aria-label="Live SOS POI Geofence Map"
                className="h-auto w-full"
              >
                {/* Coordinate grid lines */}
                {[60, 120, 180, 240, 300, 360, 420, 480, 540].map((x) => (
                  <line
                    key={`vx-${x}`}
                    x1={x}
                    y1={0}
                    x2={x}
                    y2={280}
                    stroke="var(--a-line)"
                    strokeWidth="1"
                  />
                ))}
                {[56, 112, 168, 224].map((y) => (
                  <line
                    key={`hy-${y}`}
                    x1={0}
                    y1={y}
                    x2={600}
                    y2={y}
                    stroke="var(--a-line)"
                    strokeWidth="1"
                  />
                ))}

                {cityMarkers.map((m) => {
                  const cx = Math.max(40, Math.min(560, (m.xPct / 100) * 600));
                  const cy = Math.max(36, Math.min(244, (m.yPct / 100) * 280));
                  const isSos = m.checkInStatus === "sos_triggered";
                  const isAwaiting = m.checkInStatus === "awaiting_checkin";
                  const isSelected = selectedMarker?.bookingId === m.bookingId;
                  const pinFill = isSos
                    ? "var(--a-neg)"
                    : isAwaiting
                      ? "var(--a-warn)"
                      : "var(--a-pos)";

                  return (
                    <g
                      key={m.bookingId}
                      onClick={() => setSelectedBookingId(m.bookingId)}
                      className="cursor-pointer"
                    >
                      {/* 150m POI Geofence boundary ring */}
                      <circle
                        cx={cx}
                        cy={cy}
                        r={isSos ? 34 : 26}
                        fill={pinFill}
                        fillOpacity={isSos ? 0.14 : 0.08}
                        stroke={pinFill}
                        strokeWidth={isSelected ? "2" : "1.25"}
                        strokeDasharray="4 3"
                      />
                      <circle
                        cx={cx}
                        cy={cy}
                        r={isSelected ? 9 : 7}
                        fill={pinFill}
                        stroke="var(--a-surface)"
                        strokeWidth="2"
                      />
                      <text
                        x={cx}
                        y={cy + 20}
                        textAnchor="middle"
                        fontSize="10"
                        fontWeight="600"
                        fill="var(--a-ink)"
                      >
                        {m.bookingId}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          <AdminTable
            rows={cityMarkers}
            rowKey={(m) => m.bookingId}
            onRowClick={(m) => setSelectedBookingId(m.bookingId)}
            columns={[
              {
                key: "booking",
                header: "Booking & Venue",
                sortValue: (m) => m.bookingId,
                render: (m) => (
                  <div>
                    <p className="font-mono text-xs font-semibold text-[var(--a-ink)]">
                      {m.bookingId} · {m.venueName}
                    </p>
                    <p className="text-[11px] text-[var(--a-text-2)]">
                      {m.neighborhood}, {m.city}
                    </p>
                  </div>
                ),
              },
              {
                key: "checkin",
                header: "Check-In State",
                sortValue: (m) => m.checkInStatus,
                render: (m) => (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      m.checkInStatus === "sos_triggered"
                        ? "bg-[var(--a-neg-bg)] text-[var(--a-neg)]"
                        : m.checkInStatus === "awaiting_checkin"
                          ? "bg-[var(--a-warn-bg)] text-[var(--a-warn)]"
                          : "bg-[var(--a-pos-bg)] text-[var(--a-pos)]"
                    }`}
                  >
                    {m.checkInStatus}
                  </span>
                ),
              },
              {
                key: "escrow",
                header: "Escrow",
                alignRight: true,
                sortValue: (m) => m.escrowAmountInr,
                render: (m) => (
                  <span className="tabular-nums text-xs font-semibold">
                    {formatInr(m.escrowAmountInr)}
                    {m.escrowFrozen ? " (Frozen)" : ""}
                  </span>
                ),
              },
            ]}
          />
        </div>

        {/* Right 5 cols: Tabbed Escalation Panel with Sticky Footer */}
        <div className="lg:col-span-5">
          {!selectedMarker ? (
            <AdminEmptyState
              title="No active bookings in this city"
              description="Switch city scope in the top bar to inspect tracked bookings."
            />
          ) : (
            <div className="flex flex-col rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] shadow-[var(--a-shadow)] overflow-hidden">
              <div className="border-b border-[var(--a-line)] p-5 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-xs text-[var(--a-text-2)]">
                      {selectedMarker.bookingId} · {selectedMarker.userRef}
                    </p>
                    <h3 className="mt-0.5 text-base font-semibold text-[var(--a-ink)]">
                      {selectedMarker.venueName}
                    </h3>
                    <p className="text-xs text-[var(--a-text-2)]">
                      {selectedMarker.neighborhood}, {selectedMarker.city}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      selectedMarker.checkInStatus === "sos_triggered"
                        ? "bg-[var(--a-neg-bg)] text-[var(--a-neg)]"
                        : "bg-[var(--a-tint)] text-[var(--a-ink)]"
                    }`}
                  >
                    {selectedMarker.checkInStatus}
                  </span>
                </div>

                <div className="flex gap-1 border-t border-[var(--a-line)] pt-3">
                  {(
                    [
                      ["telemetry", "Live Telemetry"],
                      ["contact", "Emergency Contact"],
                      ["audit", "Audit"],
                    ] as const
                  ).map(([k, label]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setDetailTab(k)}
                      className={`rounded-[8px] px-3 py-1.5 text-xs font-semibold ${
                        detailTab === k
                          ? "border border-[var(--a-aqua)] bg-[var(--a-tint)] text-[var(--a-ink)]"
                          : "text-[var(--a-text-2)] hover:bg-[var(--a-tint-2)]"
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-5 text-xs space-y-3">
                {detailTab === "telemetry" ? (
                  <>
                    <div className="rounded-[10px] border border-[var(--a-line)] bg-[var(--a-canvas)] p-3.5 space-y-2">
                      <div className="flex items-center gap-1.5 font-semibold text-[var(--a-ink)]">
                        <Activity className="h-4 w-4 text-[var(--a-pos)]" />
                        GPS Breadcrumb Trail
                      </div>
                      {selectedMarker.gpsTrail.map((pt, idx) => (
                        <div
                          key={idx}
                          className="flex justify-between font-mono text-[11px] text-[var(--a-text-2)]"
                        >
                          <span>
                            {pt.lat.toFixed(4)}, {pt.lng.toFixed(4)}
                          </span>
                          <span>{pt.time}</span>
                        </div>
                      ))}
                    </div>
                    <div className="flex items-center justify-between rounded-[10px] border border-[var(--a-line)] p-3">
                      <span className="text-[var(--a-text-2)]">
                        Escrow Hold State
                      </span>
                      <span className="tabular-nums font-semibold text-[var(--a-ink)]">
                        {formatInr(selectedMarker.escrowAmountInr)} ·{" "}
                        {selectedMarker.escrowFrozen ? "FROZEN" : "Active Clearing"}
                      </span>
                    </div>
                  </>
                ) : null}

                {detailTab === "contact" ? (
                  <div className="rounded-[10px] border border-[var(--a-line)] bg-[var(--a-canvas)] p-4 space-y-2">
                    <div className="flex items-center gap-2 font-semibold text-[var(--a-ink)]">
                      <PhoneCall className="h-4 w-4 text-[var(--a-pos)]" />
                      Trusted Emergency Contact
                    </div>
                    <p className="font-mono text-sm font-bold text-[var(--a-ink)]">
                      {selectedMarker.emergencyContactMasked}
                    </p>
                    <p className="text-[11px] text-[var(--a-text-2)]">
                      SMS dispatch bridge triggers automatically if responder
                      confirms distress escalation.
                    </p>
                  </div>
                ) : null}

                {detailTab === "audit" ? (
                  <div className="space-y-2">
                    {auditEntries.filter(
                      (a) => a.targetRef === selectedMarker.bookingId
                    ).length === 0 ? (
                      <p className="text-[var(--a-text-2)]">
                        No dispatch or freeze entries logged for{" "}
                        {selectedMarker.bookingId}.
                      </p>
                    ) : (
                      auditEntries
                        .filter((a) => a.targetRef === selectedMarker.bookingId)
                        .map((entry) => (
                          <div
                            key={entry.id}
                            className="rounded-[8px] border border-[var(--a-line)] bg-[var(--a-canvas)] p-2.5"
                          >
                            <p className="font-semibold text-[var(--a-ink)]">
                              {entry.action}
                            </p>
                            <p className="text-[11px] text-[var(--a-text-2)]">
                              {entry.reasonCode} ·{" "}
                              {formatIstTimestamp(entry.createdAt)}
                            </p>
                          </div>
                        ))
                    )}
                  </div>
                ) : null}
              </div>

              {/* Sticky Escalation Action Footer */}
              <div className="border-t border-[var(--a-line)] bg-[var(--a-canvas)] p-4 space-y-2">
                <div className="flex flex-wrap gap-2">
                  {can(session, "sos:respond") ? (
                    selectedMarker.checkInStatus !== "sos_triggered" ? (
                      <button
                        type="button"
                        onClick={() =>
                          handleTriggerMockSos(selectedMarker.bookingId)
                        }
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[8px] border border-[var(--a-neg)] bg-[var(--a-surface)] px-3 py-2 text-xs font-semibold text-[var(--a-neg)] hover:bg-[var(--a-neg-bg)]"
                      >
                        <AlertTriangle className="h-3.5 w-3.5" />
                        Simulate SOS Alert
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmAck(selectedMarker)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[8px] bg-[var(--a-pos)] px-3 py-2 text-xs font-semibold text-[var(--a-on-ink)]"
                      >
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Acknowledge Safe Check
                      </button>
                    )
                  ) : (
                    <AdminReadOnlyButton label="SOS Dispatch Controls" />
                  )}

                  {!selectedMarker.escrowFrozen ? (
                    <Can permission="escrow:freeze" mode="disable">
                      <button
                        type="button"
                        onClick={() => setFreezeTarget(selectedMarker)}
                        className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[8px] bg-[var(--a-ink)] px-3 py-2 text-xs font-semibold text-[var(--a-on-ink)] disabled:opacity-50"
                      >
                        <Lock className="h-3.5 w-3.5" />
                        Freeze Escrow
                      </button>
                    </Can>
                  ) : null}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(confirmAck)}
        title={`Clear SOS Pin on ${confirmAck?.bookingId ?? ""}?`}
        body="Confirm responder voice verification succeeded and return booking to QR checked-in state."
        confirmLabel="Mark Member Safe"
        onCancel={() => setConfirmAck(null)}
        onConfirm={handleAckConfirm}
      />

      <ReasonCodeModal
        open={Boolean(freezeTarget)}
        title={`Freeze Escrow on ${freezeTarget?.bookingId ?? ""}`}
        description={`Hold ${formatInr(
          freezeTarget?.escrowAmountInr ?? 0
        )} payout until dispute resolution completes.`}
        confirmLabel="Confirm Escrow Freeze"
        reasonOptions={[
          { code: "ACTIVE_SOS_DISPATCH", label: "Active SOS Safety Escalation Hold" },
          { code: "VENUE_NO_SHOW_REPORTED", label: "Member / Venue Check-in Mismatch" },
          { code: "SAFETY_AUDIT_HOLD", label: "Trust & Safety Manual Hold" },
        ]}
        onCancel={() => setFreezeTarget(null)}
        onConfirm={handleFreezeConfirm}
      />

      <AdminToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
      />
    </div>
  );
}
