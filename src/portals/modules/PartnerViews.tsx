"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Camera, CheckCircle2, Download, QrCode, XCircle } from "lucide-react";
import { usePortalSession } from "@/portals/guards/PortalSessionContext";
import type { CityName, PartnerRedemptionRecord } from "@/portals/mock/portalData";
import {
  SPEND_FOR_TWO_BANDS,
  getPartnerMonthlyStatements,
  getPartnerRoiMetrics,
  getPartnerVenues,
  getRedemptionHistory,
  redeemVoucher,
  submitBadgeVerificationRequest,
  updatePartnerVenue,
  type MonthlyStatementRow,
  type PartnerVenueProfile,
  type VoucherRedeemApiResult,
} from "@/portals/services/partnerService";
import { Can } from "@/portals/ui/Can";
import { DataTable } from "@/portals/ui/DataTable";
import { KpiCard } from "@/portals/ui/KpiCard";
import { AreaLineChart, BarChart, DonutGauge } from "@/portals/ui/SvgCharts";

export function PartnerDashboardView() {
  const { session, cityFilter } = usePortalSession();
  const [venues, setVenues] = useState<PartnerVenueProfile[]>([]);
  const [statements, setStatements] = useState<MonthlyStatementRow[]>([]);

  useEffect(() => {
    setVenues(getPartnerVenues(session));
    setStatements(getPartnerMonthlyStatements(session));
  }, [session]);

  const filtered = venues.filter(
    (v) => cityFilter === "ALL" || v.city === cityFilter
  );
  const currentMonth = statements[0];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Active Venues"
          value={filtered.length}
          sublabel="Onboarded Partner Studios"
          accent="peach"
        />
        <KpiCard
          label="Monthly Footfall"
          value={currentMonth?.redeemedFootfall ?? 148}
          sublabel="Redeemed Date² voucher diners"
          accent="teal"
        />
        <KpiCard
          label="Gross Discounted Spend"
          value={`₹${(currentMonth?.grossDiscountedSpendInr ?? 236800).toLocaleString("en-IN")}`}
          sublabel="After 10% instant check-in discount"
          accent="aqua"
        />
        <KpiCard
          label="Commission Owed"
          value={`₹${(currentMonth?.commissionOwedInr ?? 28416).toLocaleString("en-IN")}`}
          sublabel={`${currentMonth?.commissionRatePct ?? 12}% partner rate`}
          accent="lilac"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Link
          href="/partner/validator"
          className="rounded-[16px] border border-[var(--p-ink-border)] bg-[var(--p-ink)] p-5 text-[var(--p-white)]"
        >
          <p className="text-xs font-bold uppercase text-[var(--lime)]">
            FRONT-OF-HOUSE CHECK-IN
          </p>
          <h2 className="mt-1 text-lg font-bold">
            Launch 10% Instant Voucher Validator →
          </h2>
          <p className="mt-1 text-sm text-[var(--p-on-ink-muted)]">
            Scan QR with camera or enter booking code manually.
          </p>
        </Link>

        <Link
          href="/partner/venue"
          className="rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-white)] p-5 text-[var(--p-ink)] hover:bg-[var(--p-mist)]"
        >
          <p className="text-xs font-bold uppercase text-[var(--p-slate)]">
            PROFILE &amp; SAFETY BADGES
          </p>
          <h2 className="mt-1 text-lg font-bold">
            Open Venue Onboarding Studio →
          </h2>
          <p className="mt-1 text-sm text-[var(--p-slate)]">
            Edit coordinates, spend bands, dietary tags &amp; verification badges.
          </p>
        </Link>
      </div>
    </div>
  );
}

export function PartnerVenueStudioView() {
  const { session, cityFilter } = usePortalSession();
  const [venues, setVenues] = useState<PartnerVenueProfile[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [notice, setNotice] = useState<string | null>(null);
  const [coordError, setCoordError] = useState<string | null>(null);

  useEffect(() => {
    const list = getPartnerVenues(session);
    setVenues(list);
    if (list[0]) setSelectedId(list[0].venueId);
  }, [session]);

  const filtered = venues.filter(
    (v) => cityFilter === "ALL" || v.city === cityFilter
  );
  const venue =
    filtered.find((v) => v.venueId === selectedId) ?? filtered[0] ?? null;

  const [name, setName] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [city, setCity] = useState<CityName>("Bengaluru");
  const [latStr, setLatStr] = useState("");
  const [lngStr, setLngStr] = useState("");
  const [spendBand, setSpendBand] =
    useState<PartnerVenueProfile["spendBand"]>("₹500–₹1,000");
  const [dietaryText, setDietaryText] = useState("");

  useEffect(() => {
    if (!venue) return;
    setName(venue.name);
    setNeighborhood(venue.neighborhood);
    setCity(venue.city);
    setLatStr(String(venue.lat));
    setLngStr(String(venue.lng));
    setSpendBand(venue.spendBand);
    setDietaryText(venue.dietaryTags.join(", "));
  }, [venue]);

  if (!venue) {
    return (
      <p className="text-sm text-[var(--p-slate)]">
        No venues match the active city filter.
      </p>
    );
  }

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const lat = Number(latStr);
    const lng = Number(lngStr);
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < 6 ||
      lat > 38 ||
      lng < 68 ||
      lng > 98
    ) {
      setCoordError(
        "Coordinates must be valid Indian latitude (6..38) and longitude (68..98)."
      );
      return;
    }
    setCoordError(null);
    const updated = updatePartnerVenue(session, venue.venueId, {
      name: name.trim(),
      neighborhood: neighborhood.trim(),
      city,
      lat,
      lng,
      spendBand,
      dietaryTags: dietaryText
        .split(",")
        .map((t) => t.trim())
        .filter(Boolean),
    });
    setVenues(updated);
    setNotice(`Saved profile updates for ${name}.`);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {filtered.map((v) => (
          <button
            key={v.venueId}
            type="button"
            onClick={() => setSelectedId(v.venueId)}
            className={`min-h-[48px] rounded-[8px] px-4 text-sm font-semibold ${
              venue.venueId === v.venueId
                ? "bg-[var(--p-ink)] text-[var(--p-white)]"
                : "border border-[var(--p-sky-border)] bg-[var(--p-white)] text-[var(--p-ink)]"
            }`}
          >
            {v.name} ({v.city})
          </button>
        ))}
      </div>

      {notice && (
        <div className="rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-sky)] px-4 py-3 text-sm font-semibold text-[var(--p-ink)]">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <form
          onSubmit={handleSave}
          className="space-y-4 rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-white)] p-5 lg:col-span-7"
        >
          <h2 className="text-lg font-bold text-[var(--p-ink)]">
            Venue Details &amp; Spend Band
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-sm font-semibold">
              <span>Venue Name</span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="min-h-[48px] w-full rounded-[8px] border border-[var(--p-sky-border)] bg-[var(--p-paper)] px-3"
              />
            </label>
            <label className="space-y-1 text-sm font-semibold">
              <span>Neighborhood</span>
              <input
                type="text"
                required
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                className="min-h-[48px] w-full rounded-[8px] border border-[var(--p-sky-border)] bg-[var(--p-paper)] px-3"
              />
            </label>
            <label className="space-y-1 text-sm font-semibold">
              <span>City</span>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value as CityName)}
                className="min-h-[48px] w-full rounded-[8px] border border-[var(--p-sky-border)] bg-[var(--p-paper)] px-3"
              >
                {(["Bengaluru", "Mumbai", "Pune", "Delhi NCR"] as CityName[]).map(
                  (c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  )
                )}
              </select>
            </label>
            <label className="space-y-1 text-sm font-semibold">
              <span>Avg Spend for Two (₹500–₹5,000)</span>
              <select
                value={spendBand}
                onChange={(e) =>
                  setSpendBand(
                    e.target.value as PartnerVenueProfile["spendBand"]
                  )
                }
                className="min-h-[48px] w-full rounded-[8px] border border-[var(--p-sky-border)] bg-[var(--p-paper)] px-3"
              >
                {SPEND_FOR_TWO_BANDS.map((band) => (
                  <option key={band} value={band}>
                    {band}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-sm font-semibold">
              <span>Latitude</span>
              <input
                type="text"
                value={latStr}
                onChange={(e) => setLatStr(e.target.value)}
                className="min-h-[48px] w-full rounded-[8px] border border-[var(--p-sky-border)] bg-[var(--p-paper)] px-3 font-mono"
              />
            </label>
            <label className="space-y-1 text-sm font-semibold">
              <span>Longitude</span>
              <input
                type="text"
                value={lngStr}
                onChange={(e) => setLngStr(e.target.value)}
                className="min-h-[48px] w-full rounded-[8px] border border-[var(--p-sky-border)] bg-[var(--p-paper)] px-3 font-mono"
              />
            </label>
          </div>

          <label className="block space-y-1 text-sm font-semibold">
            <span>Dietary Tags (comma separated)</span>
            <input
              type="text"
              value={dietaryText}
              onChange={(e) => setDietaryText(e.target.value)}
              className="min-h-[48px] w-full rounded-[8px] border border-[var(--p-sky-border)] bg-[var(--p-paper)] px-3"
            />
          </label>

          {coordError && (
            <p className="rounded-[12px] bg-[var(--danger-soft)] px-3 py-2 text-sm font-semibold text-[var(--danger)]">
              {coordError}
            </p>
          )}

          <Can permission="venue:write">
            <button
              type="submit"
              className="min-h-[48px] rounded-[8px] bg-[var(--p-ink)] px-5 text-sm font-bold text-[var(--p-white)]"
            >
              Save Venue Studio Profile
            </button>
          </Can>
        </form>

        {/* Map Pin Selector & Badges */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-white)] p-5">
            <h2 className="text-base font-bold text-[var(--p-ink)]">
              Click SVG Pin Selector to Set Coordinates
            </h2>
            <svg
              viewBox="0 0 320 180"
              role="img"
              aria-label="Venue coordinate pin selector"
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                const rx = (e.clientX - rect.left) / rect.width;
                const ry = (e.clientY - rect.top) / rect.height;
                const nextLat = (12.9 + (1 - ry) * 16).toFixed(4);
                const nextLng = (72.8 + rx * 5).toFixed(4);
                setLatStr(nextLat);
                setLngStr(nextLng);
              }}
              className="mt-3 w-full cursor-crosshair rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-mist)]"
            >
              {[40, 80, 120, 160, 200, 240, 280].map((x) => (
                <line key={x} x1={x} y1={0} x2={x} y2={180} stroke="var(--line)" />
              ))}
              {[40, 80, 120, 160].map((y) => (
                <line key={y} x1={0} y1={y} x2={320} y2={y} stroke="var(--line)" />
              ))}
              <circle
                cx={160}
                cy={90}
                r={10}
                fill="var(--magenta)"
                stroke="var(--ink)"
                strokeWidth="2.5"
              />
            </svg>
          </div>

          <div className="space-y-3 rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-white)] p-5">
            <h2 className="text-base font-bold text-[var(--p-ink)]">
              Safety &amp; Inclusivity Badges (Verified = Admin Read-Only)
            </h2>
            {(["queerFriendly", "dateSafe"] as const).map((badgeKey) => {
              const status = venue[badgeKey];
              const label =
                badgeKey === "queerFriendly" ? "Queer-Friendly" : "Date-Safe";
              return (
                <div
                  key={badgeKey}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[var(--p-sky-border)] bg-[var(--p-paper)] p-3"
                >
                  <div>
                    <p className="text-sm font-bold text-[var(--p-ink)]">
                      {label}
                    </p>
                    <p className="text-xs uppercase text-[var(--p-slate)]">
                      Status: {status}
                    </p>
                  </div>
                  {status === "verified" ? (
                    <span className="rounded-[8px] bg-[var(--p-teal)] px-3 py-1.5 text-xs font-bold text-[var(--p-ink)]">
                      Verified (Admin Only)
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={status === "pending"}
                      onClick={() => {
                        const updated = submitBadgeVerificationRequest(
                          session,
                          venue.venueId,
                          badgeKey
                        );
                        setVenues(updated);
                        setNotice(`Submitted ${label} badge for admin review.`);
                      }}
                      className="min-h-[44px] rounded-[8px] bg-[var(--p-ink)] px-3 text-xs font-bold text-[var(--p-white)] disabled:opacity-50"
                    >
                      {status === "pending"
                        ? "Pending Admin Review"
                        : "Request Verification"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

export function PartnerValidatorView() {
  const { session } = usePortalSession();
  const [code, setCode] = useState("");
  const [billAmount, setBillAmount] = useState("");
  const [result, setResult] = useState<VoucherRedeemApiResult | null>(null);
  const [history, setHistory] = useState<PartnerRedemptionRecord[]>([]);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraNote, setCameraNote] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    setHistory(getRedemptionHistory(session));
    return () => {
      if (streamRef.current) {
        for (const t of streamRef.current.getTracks()) t.stop();
        streamRef.current = null;
      }
    };
  }, [session]);

  const stopCamera = () => {
    if (streamRef.current) {
      for (const t of streamRef.current.getTracks()) t.stop();
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  const handleStartCamera = async () => {
    const win = window as unknown as {
      BarcodeDetector?: new (opts?: { formats: string[] }) => {
        detect: (source: HTMLVideoElement) => Promise<{ rawValue?: string }[]>;
      };
    };
    if (!win.BarcodeDetector || !navigator.mediaDevices?.getUserMedia) {
      setCameraNote(
        "BarcodeDetector camera scan is unavailable in this browser. Enter the voucher code manually below."
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setCameraActive(true);
      setCameraNote("Camera ready. Hold QR code steady or type code manually.");
      const detector = new win.BarcodeDetector({ formats: ["qr_code"] });
      const timer = setInterval(async () => {
        if (!videoRef.current || !streamRef.current) {
          clearInterval(timer);
          return;
        }
        try {
          const codes = await detector.detect(videoRef.current);
          if (codes[0]?.rawValue) {
            setCode(codes[0].rawValue);
            clearInterval(timer);
            stopCamera();
          }
        } catch {
          // Ignore single frame detection error
        }
      }, 600);
    } catch {
      setCameraNote("Camera permission declined. Use manual code entry below.");
    }
  };

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const parsedBill = billAmount.trim() ? Number(billAmount) : undefined;
      const res = await redeemVoucher(session, code, parsedBill);
      setResult(res);
      setHistory(getRedemptionHistory(session));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-white)] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[var(--p-ink)]">
              10% Instant Check-in Voucher Validator
            </h2>
            <p className="text-sm text-[var(--p-slate)]">
              Try <code className="font-mono font-bold">D2-BLR-4812</code> (valid),{" "}
              <code className="font-mono font-bold">D2-DEL-1094</code> (used), or{" "}
              <code className="font-mono font-bold">D2-BLR-0091</code> (expired).
            </p>
          </div>
          <QrCode className="h-6 w-6 text-[var(--p-ink)]" />
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() =>
              cameraActive ? stopCamera() : void handleStartCamera()
            }
            className="inline-flex min-h-[48px] items-center gap-2 rounded-[8px] border border-[var(--p-sky-border)] bg-[var(--p-mist)] px-4 text-sm font-bold text-[var(--p-ink)]"
          >
            <Camera className="h-4 w-4" />
            <span>{cameraActive ? "Stop Camera" : "Scan QR with Camera"}</span>
          </button>
        </div>

        {cameraActive && (
          <video
            ref={videoRef}
            playsInline
            muted
            className="w-full rounded-[16px] border border-[var(--p-sky-border)] bg-black"
          />
        )}

        {cameraNote && (
          <p className="rounded-[8px] bg-[var(--p-paper)] px-3 py-2 text-sm text-[var(--p-slate)]">
            {cameraNote}
          </p>
        )}

        <form onSubmit={(e) => void handleRedeem(e)} className="space-y-3">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <input
              type="text"
              required
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="Voucher code (e.g. D2-BLR-4812)"
              aria-label="Voucher code"
              className="min-h-[52px] w-full rounded-[8px] border border-[var(--p-sky-border)] bg-[var(--p-paper)] px-4 font-mono text-base font-bold uppercase text-[var(--p-ink)]"
            />
            <input
              type="number"
              min={0}
              value={billAmount}
              onChange={(e) => setBillAmount(e.target.value)}
              placeholder="Optional bill ₹ (shows 10% off)"
              aria-label="Optional bill amount in INR"
              className="min-h-[52px] w-full rounded-[8px] border border-[var(--p-sky-border)] bg-[var(--p-paper)] px-4 text-base text-[var(--p-ink)]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="min-h-[52px] w-full rounded-[8px] bg-[var(--p-ink)] px-5 text-base font-bold text-[var(--p-white)] disabled:opacity-50"
          >
            {submitting
              ? "Validating on Server..."
              : "Validate & Redeem 10% Discount"}
          </button>
        </form>

        {result && (
          <div
            role="status"
            className={`flex items-start gap-3 rounded-[16px] border p-4 ${
              result.ok
                ? "border-[var(--success)] bg-[var(--success-soft)] text-[var(--ink)]"
                : "border-[var(--danger)] bg-[var(--danger-soft)] text-[var(--danger)]"
            }`}
          >
            {result.ok ? (
              <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0" />
            ) : (
              <XCircle className="mt-0.5 h-6 w-6 shrink-0" />
            )}
            <div className="text-sm">
              {result.ok ? (
                <>
                  <p className="text-base font-bold">
                    VALID · 10% Instant Discount Applied ({result.code})
                  </p>
                  <p>
                    {result.venueName} · Booking {result.bookingRef}
                  </p>
                  {result.finalPayableInr !== null &&
                    result.finalPayableInr !== undefined && (
                      <p className="mt-1 font-bold">
                        Bill ₹{result.billAmountInr} − ₹{result.discountAmountInr}{" "}
                        (10%) = Final Payable ₹{result.finalPayableInr}
                      </p>
                    )}
                </>
              ) : (
                <>
                  <p className="text-base font-bold uppercase">
                    REJECTED · {result.validity}
                  </p>
                  <p>{result.reason}</p>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="space-y-3 rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-white)] p-5">
        <h2 className="text-base font-bold text-[var(--p-ink)]">
          Redemption History
        </h2>
        <DataTable
          rowKey={(r) => r.id}
          rows={history}
          columns={[
            {
              key: "code",
              header: "Voucher",
              render: (r) => <span className="font-mono font-bold">{r.code}</span>,
            },
            {
              key: "venue",
              header: "Venue / Booking",
              render: (r) => `${r.venueName} (${r.bookingRef})`,
            },
            {
              key: "total",
              header: "Discounted Total",
              render: (r) =>
                r.finalPayableInr
                  ? `₹${r.finalPayableInr} (10% off ₹${r.billAmountInr})`
                  : "10% applied",
            },
          ]}
        />
      </div>
    </div>
  );
}

export function PartnerStatementsView() {
  const { session } = usePortalSession();
  const [rows, setRows] = useState<MonthlyStatementRow[]>([]);
  const [selectedMonth, setSelectedMonth] = useState("ALL");

  useEffect(() => {
    setRows(getPartnerMonthlyStatements(session));
  }, [session]);

  const filtered = rows.filter(
    (r) => selectedMonth === "ALL" || r.month === selectedMonth
  );

  const handleDownloadStatement = () => {
    const csv = [
      "Month,Footfall,GrossDiscountedSpendINR,CommissionRatePct,CommissionOwedINR,PayoutStatus",
      ...filtered.map(
        (r) =>
          `${r.month},${r.redeemedFootfall},${r.grossDiscountedSpendInr},${r.commissionRatePct},${r.commissionOwedInr},"${r.payoutStatus}"`
      ),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `date2-partner-statement-${selectedMonth}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-white)] p-4">
        <select
          aria-label="Filter statement by month"
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          className="min-h-[48px] rounded-[8px] border border-[var(--p-sky-border)] bg-[var(--p-paper)] px-3 text-sm font-semibold"
        >
          <option value="ALL">All Months</option>
          {rows.map((r) => (
            <option key={r.month} value={r.month}>
              {r.month}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={handleDownloadStatement}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-[8px] bg-[var(--p-ink)] px-4 text-sm font-bold text-[var(--p-white)]"
        >
          <Download className="h-4 w-4" />
          <span>Download Statement CSV</span>
        </button>
      </div>

      <DataTable
        rowKey={(r) => r.month}
        rows={filtered}
        columns={[
          { key: "month", header: "Month", render: (r) => r.month },
          {
            key: "footfall",
            header: "Redeemed Footfall",
            render: (r) => `${r.redeemedFootfall} couples`,
          },
          {
            key: "spend",
            header: "Gross Discounted Spend",
            render: (r) =>
              `₹${r.grossDiscountedSpendInr.toLocaleString("en-IN")}`,
          },
          {
            key: "comm",
            header: "Commission (10–15%)",
            render: (r) =>
              `${r.commissionRatePct}% (₹${r.commissionOwedInr.toLocaleString("en-IN")})`,
          },
          {
            key: "payout",
            header: "Payout Status",
            render: (r) => (
              <span className="rounded-[8px] bg-[var(--p-sky)] px-2.5 py-1 text-xs font-bold">
                {r.payoutStatus}
              </span>
            ),
          },
        ]}
      />
    </div>
  );
}

export function PartnerAnalyticsView() {
  const { session } = usePortalSession();
  const [metrics, setMetrics] = useState<ReturnType<
    typeof getPartnerRoiMetrics
  > | null>(null);

  useEffect(() => {
    setMetrics(getPartnerRoiMetrics(session));
  }, [session]);

  if (!metrics) return null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard
          label="Avg Spend per Date Visit"
          value={`₹${metrics.avgSpendPerVisitInr}`}
          sublabel="After 10% Date² check-in voucher"
          accent="teal"
        />
        <KpiCard
          label="Net Partner ROI"
          value={`${metrics.netRoiMultiple}x`}
          sublabel="Revenue vs. Date² commission"
          accent="peach"
        />
        <KpiCard
          label="Repeat Visit Share"
          value={`${metrics.repeatDateReturnPct}%`}
          sublabel="Couples returning within 45 days"
          accent="lilac"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-white)] p-5 lg:col-span-2">
          <h2 className="text-base font-bold text-[var(--p-ink)]">
            Monthly Diner Footfall Trend
          </h2>
          <AreaLineChart data={metrics.monthlyTrend} strokeColor="var(--blue)" />
        </div>
        <div className="flex items-center rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-white)] p-5">
          <DonutGauge
            percent={metrics.repeatDateReturnPct}
            label="Repeat Couple Visits"
            color="var(--magenta)"
          />
        </div>
      </div>

      <div className="rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-white)] p-5">
        <h2 className="text-base font-bold text-[var(--p-ink)]">
          Commission vs. Net Revenue Retained (₹ Thousands)
        </h2>
        <BarChart
          barColor="var(--lime)"
          data={[
            { label: "Gross Spend", value: 237 },
            { label: "10% Discount", value: 26 },
            { label: "Commission", value: 28 },
            { label: "Net Retained", value: 209 },
          ]}
        />
      </div>
    </div>
  );
}
