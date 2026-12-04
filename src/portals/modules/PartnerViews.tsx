"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  MapPin,
  Printer,
  QrCode,
  ShieldCheck,
  XCircle,
} from "lucide-react";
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
import {
  PartnerAreaChart,
  PartnerBarChart,
  PartnerChip,
  PartnerDataTable,
  PartnerDonutGauge,
  PartnerEmptyState,
  PartnerKpiCard,
  PartnerSegmentedProgress,
  PartnerToastStack,
  PartnerVoucherSuccessModal,
  type PartnerToast,
} from "@/components/partner/PartnerPrimitives";
import {
  appendPartnerNotification,
  readPartnerVenueDraft,
  writePartnerVenueDraft,
} from "@/components/partner/partnerStorage";

const DIETARY_SUGGESTIONS = [
  "Vegetarian",
  "Vegan",
  "Gluten-Free",
  "Jain-Friendly",
  "Eggless Bakes",
  "Alcohol-Free",
  "Halal",
] as const;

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
  const primaryVenue = filtered[0] ?? venues[0] ?? null;

  // Profile-strength calculation mirroring consumer onboarding checklist
  const checklist = primaryVenue
    ? [
        { label: "Venue name & neighborhood", done: Boolean(primaryVenue.name && primaryVenue.neighborhood) },
        { label: "Verified map coordinates", done: primaryVenue.lat >= 6 && primaryVenue.lng >= 68 },
        { label: "At least 2 dietary options", done: primaryVenue.dietaryTags.length >= 2 },
        {
          label: "Safety badge submitted",
          done:
            primaryVenue.queerFriendly !== "declared" ||
            primaryVenue.dateSafe !== "declared",
        },
      ]
    : [];
  const completedCount = checklist.filter((c) => c.done).length;
  const pct =
    checklist.length > 0 ? Math.round((completedCount / checklist.length) * 100) : 75;
  const nextMissing = checklist.find((c) => !c.done)?.label;

  return (
    <div className="space-y-6">
      {/* Partner Onboarding Progress Card (Client Profile-Strength style) */}
      <section className="rounded-[24px] border border-[var(--pt-ink)] bg-[var(--pt-lime)] p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1">
            <span className="inline-block rounded-full bg-[var(--pt-magenta)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--pt-white)]">
              VENUE STRENGTH · {pct}%
            </span>
            <h2 className="text-xl font-bold text-[var(--pt-ink)]">
              {pct === 100
                ? `${primaryVenue?.name ?? "Your venue"} is 100% ready for Date² diners.`
                : `Venue profile ${pct}%: ${
                    nextMissing ? `add ${nextMissing.toLowerCase()} to finish` : "finish setup"
                  }`}
            </h2>
            <p className="text-xs text-[var(--pt-ink)]/85">
              Verified partner listings with dietary tags &amp; safety badges get higher Date Planner placement.
            </p>
          </div>
          <Link
            href="/partner/venue"
            className="inline-flex min-h-[48px] shrink-0 items-center justify-center rounded-[12px] bg-[var(--pt-white)] px-5 text-xs font-bold text-[var(--pt-ink)] transition-colors hover:bg-[var(--pt-sage)]"
          >
            Open Venue Studio →
          </Link>
        </div>
        <div className="mt-4 grid grid-cols-4 gap-2">
          {checklist.map((item) => (
            <div
              key={item.label}
              className={`h-1.5 rounded-full ${
                item.done ? "bg-[var(--pt-blue)]" : "bg-[var(--pt-white)]/80"
              }`}
            />
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <PartnerKpiCard
          label="Active Venues"
          value={filtered.length}
          sublabel={cityFilter === "ALL" ? "Across 4 cities" : `Filtered: ${cityFilter}`}
        />
        <PartnerKpiCard
          label="Monthly Footfall"
          value={currentMonth?.redeemedFootfall ?? 148}
          sublabel="Redeemed Date² voucher diners"
        />
        <PartnerKpiCard
          label="Gross Discounted Spend"
          value={`₹${(currentMonth?.grossDiscountedSpendInr ?? 236800).toLocaleString("en-IN")}`}
          sublabel="After 10% instant check-in discount"
        />
        <PartnerKpiCard
          label="Commission Owed"
          value={`₹${(currentMonth?.commissionOwedInr ?? 28416).toLocaleString("en-IN")}`}
          sublabel={`${currentMonth?.commissionRatePct ?? 12}% partner rate · NEFT`}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Link
          href="/partner/validator"
          className="flex min-h-[120px] flex-col justify-between rounded-[20px] border border-[var(--pt-ink)] bg-[var(--pt-ink)] p-5 text-[var(--pt-white)] transition-colors hover:bg-[var(--pt-ink-hover)]"
        >
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--pt-lime)]">
              FRONT-OF-HOUSE CHECK-IN
            </p>
            <h2 className="mt-1.5 text-lg font-bold">
              Launch 10% Instant Voucher Validator →
            </h2>
          </div>
          <p className="mt-2 text-xs text-[var(--pt-line)]">
            Scan QR via BarcodeDetector or validate booking codes on mobile.
          </p>
        </Link>

        <Link
          href="/partner/statements"
          className="flex min-h-[120px] flex-col justify-between rounded-[20px] border border-[var(--pt-line)] bg-[var(--pt-white)] p-5 text-[var(--pt-ink)] transition-colors hover:bg-[var(--pt-sage)]"
        >
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--pt-muted)]">
              PAYOUTS &amp; ROI
            </p>
            <h2 className="mt-1.5 text-lg font-bold">
              Monthly Statements &amp; ROI Analytics →
            </h2>
          </div>
          <p className="mt-2 text-xs text-[var(--pt-muted)]">
            Download 10–15% commission CSVs or open printable statement summary.
          </p>
        </Link>
      </div>
    </div>
  );
}

const STEP_LABELS: Record<1 | 2 | 3 | 4, string> = {
  1: "STEP 1 · VENUE DETAILS",
  2: "STEP 2 · MAP COORDINATES",
  3: "STEP 3 · SPEND, DIETARY & BADGES",
  4: "STEP 4 · REVIEW & PUBLISH",
};

export function PartnerVenueStudioView() {
  const { session, cityFilter } = usePortalSession();
  const [venues, setVenues] = useState<PartnerVenueProfile[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [toasts, setToasts] = useState<PartnerToast[]>([]);
  const [coordError, setCoordError] = useState<string | null>(null);

  const [name, setName] = useState("");
  const [neighborhood, setNeighborhood] = useState("");
  const [city, setCity] = useState<CityName>("Bengaluru");
  const [latStr, setLatStr] = useState("");
  const [lngStr, setLngStr] = useState("");
  const [spendBand, setSpendBand] =
    useState<PartnerVenueProfile["spendBand"]>("₹1,000–₹2,000");
  const [dietaryTags, setDietaryTags] = useState<string[]>([]);
  const [customDietary, setCustomDietary] = useState("");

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

  useEffect(() => {
    if (!venue) return;
    const savedDraft = readPartnerVenueDraft(venue.venueId);
    if (savedDraft) {
      setStep(savedDraft.step);
      setName(savedDraft.name);
      setNeighborhood(savedDraft.neighborhood);
      setCity(savedDraft.city);
      setLatStr(savedDraft.latStr);
      setLngStr(savedDraft.lngStr);
      setSpendBand(savedDraft.spendBand);
      setDietaryTags(savedDraft.dietaryTags);
      return;
    }
    setStep(1);
    setName(venue.name);
    setNeighborhood(venue.neighborhood);
    setCity(venue.city);
    setLatStr(String(venue.lat));
    setLngStr(String(venue.lng));
    setSpendBand(venue.spendBand);
    setDietaryTags([...venue.dietaryTags]);
  }, [venue]);

  // Persist in-progress onboarding steps locally
  useEffect(() => {
    if (!venue) return;
    writePartnerVenueDraft({
      venueId: venue.venueId,
      step,
      name,
      neighborhood,
      city,
      latStr,
      lngStr,
      spendBand,
      dietaryTags,
      updatedAt: new Date().toISOString(),
    });
  }, [venue, step, name, neighborhood, city, latStr, lngStr, spendBand, dietaryTags]);

  const pushToast = (message: string) => {
    const id = `pt-${Date.now()}`;
    setToasts((prev) => [...prev, { id, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3400);
  };

  if (!venue) {
    return (
      <PartnerEmptyState
        title="No venues match the active city filter"
        description="Switch the top-bar city filter back to All Cities to view your onboarded studios."
      />
    );
  }

  const validateCoordinates = (): { lat: number; lng: number } | null => {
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
        "Coordinates must be valid Indian latitude (6.0 to 38.0) and longitude (68.0 to 98.0)."
      );
      return null;
    }
    setCoordError(null);
    return { lat, lng };
  };

  const handleStepNext = () => {
    if (step === 1 && (!name.trim() || !neighborhood.trim())) {
      pushToast("Enter both venue name and neighborhood to continue.");
      return;
    }
    if (step === 2 && !validateCoordinates()) {
      return;
    }
    setStep((s) => (s < 4 ? ((s + 1) as 1 | 2 | 3 | 4) : s));
  };

  const handleSaveFinal = () => {
    const coords = validateCoordinates();
    if (!coords) {
      setStep(2);
      return;
    }
    const updated = updatePartnerVenue(session, venue.venueId, {
      name: name.trim(),
      neighborhood: neighborhood.trim(),
      city,
      lat: coords.lat,
      lng: coords.lng,
      spendBand,
      dietaryTags,
    });
    setVenues(updated);
    writePartnerVenueDraft(null);
    pushToast(`Published onboarding updates for ${name.trim()}.`);
  };

  const toggleDietary = (tag: string) => {
    setDietaryTags((prev) =>
      prev.includes(tag) ? prev.filter((t) => t !== tag) : [...prev, tag]
    );
  };

  // Map SVG pin coordinates dynamically from lat/lng
  const parsedLat = Number(latStr);
  const parsedLng = Number(lngStr);
  const pinX = Number.isFinite(parsedLng)
    ? Math.max(24, Math.min(296, ((parsedLng - 72) / 7) * 260 + 30))
    : 160;
  const pinY = Number.isFinite(parsedLat)
    ? Math.max(24, Math.min(156, (1 - (parsedLat - 12) / 18) * 130 + 25))
    : 90;

  return (
    <div className="space-y-6">
      {/* Venue Switcher Chips */}
      <div className="flex flex-wrap gap-2">
        {filtered.map((v) => (
          <PartnerChip
            key={v.venueId}
            label={`${v.name} (${v.city})`}
            selected={venue.venueId === v.venueId}
            onClick={() => setSelectedId(v.venueId)}
          />
        ))}
      </div>

      {/* Multi-Step Segmented Progress Bar ("01 / 04") */}
      <div className="rounded-[24px] border border-[var(--pt-line)] bg-[var(--pt-white)] p-5 sm:p-6 space-y-6">
        <PartnerSegmentedProgress
          currentStep={step}
          totalSteps={4}
          stepLabel={STEP_LABELS[step]}
        />

        {/* Step Navigation Pills */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              [1, "1. Venue Details"],
              [2, "2. Map Pin"],
              [3, "3. Spend & Badges"],
              [4, "4. Review & Submit"],
            ] as const
          ).map(([idx, label]) => (
            <button
              key={idx}
              type="button"
              onClick={() => setStep(idx)}
              className={`min-h-[40px] rounded-full px-3.5 text-xs font-semibold transition-colors ${
                step === idx
                  ? "bg-[var(--pt-ink)] text-[var(--pt-white)]"
                  : "border border-[var(--pt-line)] bg-[var(--pt-sage)] text-[var(--pt-ink)] hover:bg-[var(--pt-lime-soft)]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {/* Step 1: Venue Details */}
        {step === 1 && (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm font-semibold">
              <span className="text-xs uppercase tracking-[0.06em] text-[var(--pt-muted)]">
                Venue Name
              </span>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="min-h-[48px] w-full rounded-[12px] border border-[var(--pt-line)] bg-[var(--pt-white)] px-3.5 text-sm text-[var(--pt-ink)]"
              />
            </label>
            <label className="space-y-1.5 text-sm font-semibold">
              <span className="text-xs uppercase tracking-[0.06em] text-[var(--pt-muted)]">
                Neighborhood
              </span>
              <input
                type="text"
                required
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                className="min-h-[48px] w-full rounded-[12px] border border-[var(--pt-line)] bg-[var(--pt-white)] px-3.5 text-sm text-[var(--pt-ink)]"
              />
            </label>
            <label className="space-y-1.5 text-sm font-semibold sm:col-span-2">
              <span className="text-xs uppercase tracking-[0.06em] text-[var(--pt-muted)]">
                City Hub
              </span>
              <div className="flex flex-wrap gap-2 pt-1">
                {(["Bengaluru", "Mumbai", "Pune", "Delhi NCR"] as CityName[]).map(
                  (c) => (
                    <PartnerChip
                      key={c}
                      label={c}
                      selected={city === c}
                      onClick={() => setCity(c)}
                    />
                  )
                )}
              </div>
            </label>
          </div>
        )}

        {/* Step 2: Coordinates & Interactive SVG Pin */}
        {step === 2 && (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <label className="block space-y-1.5 text-sm font-semibold">
                <span className="text-xs uppercase tracking-[0.06em] text-[var(--pt-muted)]">
                  Latitude (6.0–38.0)
                </span>
                <input
                  type="text"
                  value={latStr}
                  onChange={(e) => setLatStr(e.target.value)}
                  className="min-h-[48px] w-full rounded-[12px] border border-[var(--pt-line)] bg-[var(--pt-white)] px-3.5 font-mono text-sm text-[var(--pt-ink)]"
                />
              </label>
              <label className="block space-y-1.5 text-sm font-semibold">
                <span className="text-xs uppercase tracking-[0.06em] text-[var(--pt-muted)]">
                  Longitude (68.0–98.0)
                </span>
                <input
                  type="text"
                  value={lngStr}
                  onChange={(e) => setLngStr(e.target.value)}
                  className="min-h-[48px] w-full rounded-[12px] border border-[var(--pt-line)] bg-[var(--pt-white)] px-3.5 font-mono text-sm text-[var(--pt-ink)]"
                />
              </label>
              {coordError && (
                <p
                  role="alert"
                  className="rounded-[12px] border border-[var(--pt-danger)] bg-[var(--pt-danger-soft)] px-3 py-2 text-xs font-semibold text-[var(--pt-danger)]"
                >
                  {coordError}
                </p>
              )}
            </div>

            <div className="rounded-[20px] border border-[var(--pt-line)] bg-[var(--pt-sage)] p-4 lg:col-span-7">
              <div className="flex items-center justify-between gap-2 text-xs font-semibold text-[var(--pt-ink)]">
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-[var(--pt-blue)]" />
                  <span>Click pin map to position {name}</span>
                </span>
                <span className="font-mono text-[11px] text-[var(--pt-muted)]">
                  {latStr}, {lngStr}
                </span>
              </div>
              <svg
                viewBox="0 0 320 180"
                role="img"
                aria-label="Interactive venue coordinate pin selector"
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const rx = (e.clientX - rect.left) / rect.width;
                  const ry = (e.clientY - rect.top) / rect.height;
                  const nextLat = (12.0 + (1 - ry) * 18).toFixed(4);
                  const nextLng = (72.0 + rx * 7).toFixed(4);
                  setLatStr(nextLat);
                  setLngStr(nextLng);
                  setCoordError(null);
                }}
                className="mt-3 h-auto w-full cursor-crosshair rounded-[16px] border border-[var(--pt-line)] bg-[var(--pt-white)]"
              >
                {[40, 80, 120, 160, 200, 240, 280].map((x) => (
                  <line
                    key={x}
                    x1={x}
                    y1={0}
                    x2={x}
                    y2={180}
                    stroke="var(--pt-line)"
                  />
                ))}
                {[36, 72, 108, 144].map((y) => (
                  <line
                    key={y}
                    x1={0}
                    y1={y}
                    x2={320}
                    y2={y}
                    stroke="var(--pt-line)"
                  />
                ))}
                <circle
                  cx={pinX}
                  cy={pinY}
                  r={18}
                  fill="var(--pt-lime-soft)"
                  stroke="var(--pt-blue)"
                  strokeDasharray="3 2"
                />
                <circle
                  cx={pinX}
                  cy={pinY}
                  r={8}
                  fill="var(--pt-lime)"
                  stroke="var(--pt-ink)"
                  strokeWidth="2.5"
                />
              </svg>
            </div>
          </div>
        )}

        {/* Step 3: Spend Tiers, Dietary Chips & Verification Badges */}
        {step === 3 && (
          <div className="space-y-6">
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--pt-muted)]">
                Average Spend for Two (₹500–₹5,000 Tiers)
              </p>
              <div className="flex flex-wrap gap-2">
                {SPEND_FOR_TWO_BANDS.map((band) => (
                  <PartnerChip
                    key={band}
                    label={band}
                    selected={spendBand === band}
                    onClick={() => setSpendBand(band)}
                  />
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--pt-muted)]">
                Dietary Options &amp; Tags
              </p>
              <div className="flex flex-wrap gap-2">
                {Array.from(new Set([...DIETARY_SUGGESTIONS, ...dietaryTags])).map(
                  (tag) => (
                    <PartnerChip
                      key={tag}
                      label={tag}
                      selected={dietaryTags.includes(tag)}
                      onClick={() => toggleDietary(tag)}
                    />
                  )
                )}
              </div>
              <div className="flex flex-wrap gap-2 pt-2">
                <input
                  type="text"
                  value={customDietary}
                  onChange={(e) => setCustomDietary(e.target.value)}
                  placeholder="Add custom dietary option..."
                  className="min-h-[44px] flex-1 rounded-[12px] border border-[var(--pt-line)] bg-[var(--pt-white)] px-3 text-xs text-[var(--pt-ink)]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const clean = customDietary.trim();
                    if (!clean) return;
                    if (!dietaryTags.includes(clean)) {
                      setDietaryTags((prev) => [...prev, clean]);
                    }
                    setCustomDietary("");
                  }}
                  className="min-h-[44px] rounded-[12px] border border-[var(--pt-line)] bg-[var(--pt-sage)] px-4 text-xs font-bold text-[var(--pt-ink)] hover:bg-[var(--pt-lime-soft)]"
                >
                  Add Tag
                </button>
              </div>
            </div>

            <div className="space-y-3 border-t border-[var(--pt-line)] pt-4">
              <p className="text-xs font-semibold uppercase tracking-[0.06em] text-[var(--pt-muted)]">
                Safety &amp; Inclusivity Badges (Verified = Admin Read-Only)
              </p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(["queerFriendly", "dateSafe"] as const).map((badgeKey) => {
                  const status = venue[badgeKey];
                  const label =
                    badgeKey === "queerFriendly" ? "Queer-Friendly" : "Date-Safe";
                  return (
                    <div
                      key={badgeKey}
                      className="flex items-center justify-between gap-3 rounded-[16px] border border-[var(--pt-line)] bg-[var(--pt-sage)] p-4"
                    >
                      <div>
                        <p className="text-sm font-bold text-[var(--pt-ink)]">
                          {label}
                        </p>
                        <p className="text-xs uppercase text-[var(--pt-muted)]">
                          Status: {status}
                        </p>
                      </div>
                      {status === "verified" ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--pt-lime)] px-3 py-1 text-xs font-bold text-[var(--pt-ink)]">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Verified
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
                            appendPartnerNotification({
                              title: `${label} badge verification requested`,
                              detail: `${venue.name} moved to Admin review queue.`,
                              timeLabel: "Just now",
                              href: "/partner/venue",
                            });
                            pushToast(`Submitted ${label} badge for admin review.`);
                          }}
                          className="min-h-[44px] rounded-[12px] bg-[var(--pt-white)] px-3.5 text-xs font-bold text-[var(--pt-ink)] border border-[var(--pt-line)] hover:bg-[var(--pt-lime-soft)] disabled:opacity-50"
                        >
                          {status === "pending" ? "Pending Review" : "Request Verify"}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* Step 4: Review & Submit */}
        {step === 4 && (
          <div className="space-y-4 rounded-[20px] border border-[var(--pt-line)] bg-[var(--pt-sage)] p-5">
            <h2 className="text-base font-bold text-[var(--pt-ink)]">
              Review Onboarding Summary
            </h2>
            <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-xs text-[var(--pt-muted)]">Venue</dt>
                <dd className="font-bold text-[var(--pt-ink)]">
                  {name} ({neighborhood}, {city})
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--pt-muted)]">Coordinates</dt>
                <dd className="font-mono font-bold text-[var(--pt-ink)]">
                  {latStr}, {lngStr}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--pt-muted)]">Spend for Two</dt>
                <dd className="font-bold text-[var(--pt-ink)]">{spendBand}</dd>
              </div>
              <div>
                <dt className="text-xs text-[var(--pt-muted)]">Dietary Tags</dt>
                <dd className="font-semibold text-[var(--pt-ink)]">
                  {dietaryTags.join(", ") || "None selected"}
                </dd>
              </div>
            </dl>
          </div>
        )}

        {/* Step Controls */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--pt-line)] pt-4">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => (s > 1 ? ((s - 1) as 1 | 2 | 3 | 4) : s))}
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-[12px] border border-[var(--pt-line)] bg-[var(--pt-white)] px-4 text-sm font-semibold text-[var(--pt-ink)] hover:bg-[var(--pt-sage)] disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Back</span>
          </button>

          {step < 4 ? (
            <button
              type="button"
              onClick={handleStepNext}
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-[12px] bg-[var(--pt-lime)] px-5 text-sm font-bold text-[var(--pt-ink)] hover:bg-[var(--pt-lime-hover)]"
            >
              <span>Continue</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <Can permission="venue:write">
              <button
                type="button"
                onClick={handleSaveFinal}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-[12px] bg-[var(--pt-lime)] px-6 text-sm font-bold text-[var(--pt-ink)] hover:bg-[var(--pt-lime-hover)]"
              >
                <Check className="h-4 w-4" />
                <span>Submit Venue Profile</span>
              </button>
            </Can>
          )}
        </div>
      </div>

      <PartnerToastStack
        toasts={toasts}
        onDismiss={(id) =>
          setToasts((prev) => prev.filter((t) => t.id !== id))
        }
      />
    </div>
  );
}

export function PartnerValidatorView() {
  const { session } = usePortalSession();
  const [code, setCode] = useState("");
  const [billAmount, setBillAmount] = useState("");
  const [result, setResult] = useState<VoucherRedeemApiResult | null>(null);
  const [successOpen, setSuccessOpen] = useState(false);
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
        "BarcodeDetector camera scan is unavailable in this browser. Enter or tap a sample voucher code below."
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
      setCameraNote("Camera ready. Hold Date² booking QR steady.");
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
          // Ignore transient frame read error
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
      if (res.ok) {
        setSuccessOpen(true);
        appendPartnerNotification({
          title: `Voucher ${res.code} redeemed`,
          detail:
            res.finalPayableInr !== null && res.finalPayableInr !== undefined
              ? `${res.venueName} · Final payable ₹${res.finalPayableInr}`
              : `${res.venueName} · 10% applied`,
          timeLabel: "Just now",
          href: "/partner/validator",
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="space-y-4 rounded-[24px] border border-[var(--pt-line)] bg-[var(--pt-white)] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--pt-muted)]">
              SERVER-VALIDATED CHECK-IN
            </p>
            <h2 className="mt-0.5 text-lg font-bold text-[var(--pt-ink)]">
              10% Instant Discount Validator
            </h2>
          </div>
          <QrCode className="h-6 w-6 text-[var(--pt-ink)]" />
        </div>

        {/* Fast Sample Voucher Chips */}
        <div className="flex flex-wrap gap-2">
          {(["D2-BLR-4812", "D2-MUM-7721", "D2-DEL-1094", "D2-BLR-0091"] as const).map(
            (sample) => (
              <PartnerChip
                key={sample}
                label={sample}
                selected={code.toUpperCase() === sample}
                onClick={() => setCode(sample)}
              />
            )
          )}
        </div>

        <div>
          <button
            type="button"
            onClick={() =>
              cameraActive ? stopCamera() : void handleStartCamera()
            }
            className="inline-flex min-h-[48px] items-center gap-2 rounded-[12px] border border-[var(--pt-line)] bg-[var(--pt-sage)] px-4 text-xs font-bold text-[var(--pt-ink)] hover:bg-[var(--pt-lime-soft)]"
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
            className="w-full rounded-[16px] border border-[var(--pt-line)] bg-black"
          />
        )}

        {cameraNote && (
          <p className="rounded-[12px] bg-[var(--pt-sage)] px-3.5 py-2.5 text-xs text-[var(--pt-muted)]">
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
              className="min-h-[52px] w-full rounded-[12px] border border-[var(--pt-line)] bg-[var(--pt-white)] px-4 font-mono text-base font-bold uppercase text-[var(--pt-ink)]"
            />
            <input
              type="number"
              min={0}
              value={billAmount}
              onChange={(e) => setBillAmount(e.target.value)}
              placeholder="Optional bill ₹ (calculates 10%)"
              aria-label="Optional bill amount in INR"
              className="min-h-[52px] w-full rounded-[12px] border border-[var(--pt-line)] bg-[var(--pt-white)] px-4 text-base text-[var(--pt-ink)]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[12px] bg-[var(--pt-lime)] px-5 text-sm font-bold text-[var(--pt-ink)] transition-colors hover:bg-[var(--pt-lime-hover)] disabled:opacity-50"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>
              {submitting
                ? "Validating on Server..."
                : "Validate & Redeem 10% Discount"}
            </span>
          </button>
        </form>

        {/* Inline Failure / Last Status Alert */}
        {result && !result.ok && (
          <div
            role="status"
            className="flex items-start gap-3 rounded-[16px] border border-[var(--pt-danger)] bg-[var(--pt-danger-soft)] p-4 text-[var(--pt-danger)]"
          >
            <XCircle className="mt-0.5 h-5 w-5 shrink-0" />
            <div className="text-xs">
              <p className="text-sm font-bold uppercase">
                REJECTED · {result.validity}
              </p>
              <p className="mt-0.5">{result.reason}</p>
            </div>
          </div>
        )}
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-[0.08em] text-[var(--pt-muted)]">
          Redemption History ({history.length})
        </h2>
        <PartnerDataTable
          rowKey={(r) => r.id}
          rows={history}
          columns={[
            {
              key: "code",
              header: "Voucher",
              render: (r) => (
                <span className="font-mono font-bold">{r.code}</span>
              ),
            },
            {
              key: "venue",
              header: "Venue / Booking",
              render: (r) => (
                <div>
                  <p className="font-semibold">{r.venueName}</p>
                  <p className="font-mono text-xs text-[var(--pt-muted)]">
                    {r.bookingRef}
                  </p>
                </div>
              ),
            },
            {
              key: "total",
              header: "Discounted Total",
              render: (r) =>
                r.finalPayableInr ? (
                  <span className="font-bold">
                    ₹{r.finalPayableInr.toLocaleString("en-IN")}{" "}
                    <span className="text-xs font-normal text-[var(--pt-muted)]">
                      (10% off ₹{r.billAmountInr?.toLocaleString("en-IN")})
                    </span>
                  </span>
                ) : (
                  "10% applied"
                ),
            },
          ]}
        />
      </div>

      <PartnerVoucherSuccessModal
        open={successOpen && Boolean(result?.ok)}
        code={result?.code}
        venueName={result?.venueName}
        bookingRef={result?.bookingRef}
        billAmountInr={result?.billAmountInr}
        discountAmountInr={result?.discountAmountInr}
        finalPayableInr={result?.finalPayableInr}
        onDone={() => setSuccessOpen(false)}
        onRedeemAnother={() => {
          setSuccessOpen(false);
          setCode("");
          setBillAmount("");
        }}
      />
    </div>
  );
}

export function PartnerStatementsView() {
  const { session } = usePortalSession();
  const [rows, setRows] = useState<MonthlyStatementRow[]>([]);
  const [selectedMonth, setSelectedMonth] = useState("ALL");
  const [printPreviewOpen, setPrintPreviewOpen] = useState(false);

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
      <div className="partner-no-print flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[var(--pt-line)] bg-[var(--pt-white)] p-4">
        <select
          aria-label="Filter statement by month"
          value={selectedMonth}
          onChange={(e) => setSelectedMonth(e.target.value)}
          className="min-h-[48px] rounded-[12px] border border-[var(--pt-line)] bg-[var(--pt-white)] px-3.5 text-sm font-semibold text-[var(--pt-ink)]"
        >
          <option value="ALL">All Months</option>
          {rows.map((r) => (
            <option key={r.month} value={r.month}>
              {r.month}
            </option>
          ))}
        </select>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setPrintPreviewOpen((p) => !p)}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-[12px] border border-[var(--pt-line)] bg-[var(--pt-sage)] px-4 text-xs font-bold text-[var(--pt-ink)] hover:bg-[var(--pt-lime-soft)]"
          >
            <Printer className="h-4 w-4" />
            <span>{printPreviewOpen ? "Hide Print Summary" : "Printable Summary"}</span>
          </button>

          <button
            type="button"
            onClick={handleDownloadStatement}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-[12px] bg-[var(--pt-lime)] px-4 text-xs font-bold text-[var(--pt-ink)] hover:bg-[var(--pt-lime-hover)]"
          >
            <Download className="h-4 w-4" />
            <span>Download Statement CSV</span>
          </button>
        </div>
      </div>

      {printPreviewOpen && (
        <section className="space-y-4 rounded-[24px] border border-[var(--pt-ink)] bg-[var(--pt-white)] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--pt-line)] pb-4">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--pt-muted)]">
                PRINTABLE PARTNER STATEMENT
              </p>
              <h2 className="text-lg font-bold text-[var(--pt-ink)]">
                Date² Commission &amp; NEFT Settlement Summary
              </h2>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="partner-no-print inline-flex min-h-[44px] items-center gap-2 rounded-[12px] bg-[var(--pt-ink)] px-4 text-xs font-bold text-[var(--pt-white)]"
            >
              <Printer className="h-4 w-4" />
              <span>Print / Save PDF</span>
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="rounded-[14px] bg-[var(--pt-sage)] p-3.5">
              <p className="text-xs text-[var(--pt-muted)]">Total Footfall</p>
              <p className="mt-1 text-xl font-bold text-[var(--pt-ink)] tabular-nums">
                {filtered.reduce((s, r) => s + r.redeemedFootfall, 0)} couples
              </p>
            </div>
            <div className="rounded-[14px] bg-[var(--pt-sage)] p-3.5">
              <p className="text-xs text-[var(--pt-muted)]">Gross Spend</p>
              <p className="mt-1 text-xl font-bold text-[var(--pt-ink)] tabular-nums">
                ₹
                {filtered
                  .reduce((s, r) => s + r.grossDiscountedSpendInr, 0)
                  .toLocaleString("en-IN")}
              </p>
            </div>
            <div className="rounded-[14px] bg-[var(--pt-lime-soft)] p-3.5">
              <p className="text-xs text-[var(--pt-muted)]">Commission Owed</p>
              <p className="mt-1 text-xl font-bold text-[var(--pt-ink)] tabular-nums">
                ₹
                {filtered
                  .reduce((s, r) => s + r.commissionOwedInr, 0)
                  .toLocaleString("en-IN")}
              </p>
            </div>
          </div>
        </section>
      )}

      <PartnerDataTable
        rowKey={(r) => r.month}
        rows={filtered}
        columns={[
          {
            key: "month",
            header: "Month",
            render: (r) => <span className="font-mono font-bold">{r.month}</span>,
          },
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
              <span
                className={`inline-block rounded-full px-3 py-1 text-xs font-bold ${
                  r.payoutStatus.includes("Settled")
                    ? "bg-[var(--pt-success-soft)] text-[var(--pt-success)]"
                    : "bg-[var(--pt-lime-soft)] text-[var(--pt-ink)]"
                }`}
              >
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
  const { session, cityFilter } = usePortalSession();
  const [venues, setVenues] = useState<PartnerVenueProfile[]>([]);
  const [selectedVenueId, setSelectedVenueId] = useState("ALL");
  const [range, setRange] = useState<"30d" | "90d" | "6m">("6m");
  const [metrics, setMetrics] = useState<ReturnType<
    typeof getPartnerRoiMetrics
  > | null>(null);

  useEffect(() => {
    setVenues(getPartnerVenues(session));
    setMetrics(getPartnerRoiMetrics(session));
  }, [session]);

  if (!metrics) return null;

  const filteredVenues = venues.filter(
    (v) => cityFilter === "ALL" || v.city === cityFilter
  );
  const scaleFactor =
    (range === "30d" ? 0.35 : range === "90d" ? 0.68 : 1) *
    (selectedVenueId === "ALL" ? 1 : 0.6);

  const visibleTrend =
    range === "30d"
      ? metrics.monthlyTrend.slice(-2)
      : range === "90d"
        ? metrics.monthlyTrend.slice(-4)
        : metrics.monthlyTrend;

  return (
    <div className="space-y-6">
      {/* Phase 4 Date-Range & Multi-Venue / City Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[var(--pt-line)] bg-[var(--pt-white)] p-4">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["30d", "Last 30 Days"],
              ["90d", "Quarter (90d)"],
              ["6m", "Last 6 Months"],
            ] as const
          ).map(([key, label]) => (
            <PartnerChip
              key={key}
              label={label}
              selected={range === key}
              onClick={() => setRange(key)}
            />
          ))}
        </div>

        <select
          aria-label="Filter analytics by venue"
          value={selectedVenueId}
          onChange={(e) => setSelectedVenueId(e.target.value)}
          className="min-h-[44px] rounded-[12px] border border-[var(--pt-line)] bg-[var(--pt-white)] px-3 text-xs font-semibold text-[var(--pt-ink)]"
        >
          <option value="ALL">
            All Venues ({filteredVenues.length})
          </option>
          {filteredVenues.map((v) => (
            <option key={v.venueId} value={v.venueId}>
              {v.name} · {v.city}
            </option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <PartnerKpiCard
          label="Avg Spend per Date Visit"
          value={`₹${Math.round(metrics.avgSpendPerVisitInr * (selectedVenueId === "ALL" ? 1 : 1.08)).toLocaleString("en-IN")}`}
          sublabel="After 10% Date² check-in voucher"
        />
        <PartnerKpiCard
          label="Net Partner ROI"
          value={`${metrics.netRoiMultiple}x`}
          sublabel="Retained revenue vs. commission"
          highlight
        />
        <PartnerKpiCard
          label="Repeat Visit Share"
          value={`${metrics.repeatDateReturnPct}%`}
          sublabel="Couples returning within 45 days"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="rounded-[20px] border border-[var(--pt-line)] bg-[var(--pt-white)] p-5 lg:col-span-8">
          <h2 className="text-base font-bold text-[var(--pt-ink)]">
            Monthly Diner Footfall Trend
          </h2>
          <p className="mb-3 text-xs text-[var(--pt-muted)]">
            Showing {visibleTrend.length} interval(s) · Direct diner counts
          </p>
          <PartnerAreaChart
            data={visibleTrend.map((d) => ({
              label: d.label,
              value: Math.max(12, Math.round(d.value * (selectedVenueId === "ALL" ? 1 : 0.58))),
            }))}
          />
        </div>
        <div className="flex items-center rounded-[20px] border border-[var(--pt-line)] bg-[var(--pt-white)] p-5 lg:col-span-4">
          <PartnerDonutGauge
            percent={metrics.repeatDateReturnPct}
            label="Repeat Couple Visits"
          />
        </div>
      </div>

      <div className="rounded-[20px] border border-[var(--pt-line)] bg-[var(--pt-white)] p-5">
        <h2 className="text-base font-bold text-[var(--pt-ink)]">
          Commission vs. Net Revenue Retained (₹ Thousands)
        </h2>
        <PartnerBarChart
          data={[
            { label: "Gross Spend", value: Math.round(237 * scaleFactor) },
            { label: "10% Discount", value: Math.round(26 * scaleFactor) },
            { label: "Commission", value: Math.round(28 * scaleFactor) },
            { label: "Net Retained", value: Math.round(209 * scaleFactor) },
          ]}
        />
      </div>
    </div>
  );
}
