import { assertCan, type PortalSessionLike } from "@/portals/auth/permissions";
import { getVenues } from "@/portals/adapters/clientDataAdapter";
import type { VenueSnapshot } from "@/portals/mock/clientSnapshots";
import {
  INITIAL_REDEMPTION_HISTORY,
  type PartnerRedemptionRecord,
} from "@/portals/mock/portalData";
import { appendAuditEntry } from "./auditService";
import { readPortalStorage, writePortalStorage } from "./portalStorage";

const VENUES_STORAGE_SUFFIX = "partner:venues:v1";
const REDEMPTIONS_STORAGE_SUFFIX = "partner:redemptions:v1";

export const SPEND_FOR_TWO_BANDS = [
  "₹500–₹1,000",
  "₹1,000–₹2,000",
  "₹2,000–₹3,500",
  "₹3,500–₹5,000",
] as const;

export interface PartnerVenueProfile extends VenueSnapshot {
  updatedAt: string;
}

export interface MonthlyStatementRow {
  month: string;
  redeemedFootfall: number;
  grossDiscountedSpendInr: number;
  commissionRatePct: number;
  commissionOwedInr: number;
  payoutStatus: "Settled via NEFT" | "Scheduled (T+2)" | "In Review";
}

export interface VoucherRedeemApiResult {
  ok: boolean;
  validity: "valid" | "invalid" | "already_used" | "expired";
  code?: string;
  venueName?: string;
  bookingRef?: string;
  discountPercent?: number;
  billAmountInr?: number | null;
  discountAmountInr?: number | null;
  finalPayableInr?: number | null;
  redeemedAt?: string;
  reason?: string;
}

export function getPartnerVenues(
  session: PortalSessionLike
): PartnerVenueProfile[] {
  // TODO(backend): GET /v1/partner/venues
  assertCan(session, "venue:read");
  const seed = getVenues().map((v) => ({
    ...v,
    dietaryTags: [...v.dietaryTags],
    updatedAt: "2026-12-01T08:00:00.000Z",
  }));
  return readPortalStorage<PartnerVenueProfile[]>(VENUES_STORAGE_SUFFIX, seed);
}

export function updatePartnerVenue(
  session: PortalSessionLike,
  venueId: string,
  patch: Partial<
    Pick<
      PartnerVenueProfile,
      "name" | "neighborhood" | "city" | "lat" | "lng" | "spendBand" | "dietaryTags"
    >
  >
): PartnerVenueProfile[] {
  // TODO(backend): PATCH /v1/partner/venues/{id}
  assertCan(session, "venue:write");
  const current = getPartnerVenues(session);
  const next = current.map((v) =>
    v.venueId === venueId
      ? {
          ...v,
          ...patch,
          updatedAt: new Date().toISOString(),
        }
      : v
  );
  writePortalStorage(VENUES_STORAGE_SUFFIX, next);
  appendAuditEntry(session, {
    module: "partner",
    action: "VENUE_PROFILE_UPDATED",
    targetRef: venueId,
    reasonCode: "PARTNER_STUDIO_EDIT",
  });
  return next;
}

/**
 * Verified badge status is read-only for partners. Partners may only submit
 * declared -> pending review requests.
 */
export function submitBadgeVerificationRequest(
  session: PortalSessionLike,
  venueId: string,
  badgeType: "queerFriendly" | "dateSafe"
): PartnerVenueProfile[] {
  assertCan(session, "venue:write");
  const current = getPartnerVenues(session);
  const next = current.map((v) => {
    if (v.venueId !== venueId) return v;
    if (v[badgeType] === "verified") return v;
    return {
      ...v,
      [badgeType]: "pending" as const,
      updatedAt: new Date().toISOString(),
    };
  });
  writePortalStorage(VENUES_STORAGE_SUFFIX, next);
  appendAuditEntry(session, {
    module: "partner",
    action: `BADGE_REVIEW_REQUESTED_${badgeType.toUpperCase()}`,
    targetRef: venueId,
    reasonCode: "PARTNER_DECLARATION_SUBMITTED",
  });
  return next;
}

export async function redeemVoucher(
  session: PortalSessionLike,
  code: string,
  billAmountInr?: number
): Promise<VoucherRedeemApiResult> {
  // TODO(backend): POST /v1/venues/vouchers/redeem
  assertCan(session, "voucher:redeem");
  const response = await fetch("/api/portal/vouchers/redeem", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, billAmountInr }),
  });
  const data = (await response.json()) as VoucherRedeemApiResult;
  if (data.ok && data.code) {
    const existing = readPortalStorage<PartnerRedemptionRecord[]>(
      REDEMPTIONS_STORAGE_SUFFIX,
      [...INITIAL_REDEMPTION_HISTORY]
    );
    const entry: PartnerRedemptionRecord = {
      id: `red-${Date.now()}`,
      code: data.code,
      bookingRef: data.bookingRef ?? "BK-NEW",
      venueName: data.venueName ?? "Partner Venue",
      city: "Bengaluru",
      discountPercent: 10,
      billAmountInr: data.billAmountInr ?? null,
      finalPayableInr: data.finalPayableInr ?? null,
      redeemedAt: data.redeemedAt ?? new Date().toISOString(),
    };
    writePortalStorage(REDEMPTIONS_STORAGE_SUFFIX, [entry, ...existing]);
  }
  return data;
}

export function getRedemptionHistory(
  session: PortalSessionLike
): PartnerRedemptionRecord[] {
  assertCan(session, "voucher:redeem");
  return readPortalStorage<PartnerRedemptionRecord[]>(REDEMPTIONS_STORAGE_SUFFIX, [
    ...INITIAL_REDEMPTION_HISTORY,
  ]);
}

export function getPartnerMonthlyStatements(
  session: PortalSessionLike
): MonthlyStatementRow[] {
  // TODO(backend): GET /v1/partner/statements
  assertCan(session, "statements:read");
  return [
    {
      month: "2026-12",
      redeemedFootfall: 148,
      grossDiscountedSpendInr: 236800,
      commissionRatePct: 12,
      commissionOwedInr: 28416,
      payoutStatus: "Scheduled (T+2)",
    },
    {
      month: "2026-11",
      redeemedFootfall: 131,
      grossDiscountedSpendInr: 204360,
      commissionRatePct: 12,
      commissionOwedInr: 24523,
      payoutStatus: "Settled via NEFT",
    },
    {
      month: "2026-10",
      redeemedFootfall: 112,
      grossDiscountedSpendInr: 171200,
      commissionRatePct: 10,
      commissionOwedInr: 17120,
      payoutStatus: "Settled via NEFT",
    },
  ];
}

export function getPartnerRoiMetrics(session: PortalSessionLike) {
  // TODO(backend): GET /v1/partner/analytics/roi
  assertCan(session, "roi:read");
  return {
    monthlyTrend: [
      { label: "Jul", value: 78 },
      { label: "Aug", value: 94 },
      { label: "Sep", value: 108 },
      { label: "Oct", value: 112 },
      { label: "Nov", value: 131 },
      { label: "Dec", value: 148 },
    ],
    avgSpendPerVisitInr: 1600,
    repeatDateReturnPct: 34,
    netRoiMultiple: 5.8,
  };
}
