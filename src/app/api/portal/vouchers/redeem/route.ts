import { NextResponse } from "next/server";
import { assertCan, PermissionError } from "@/portals/auth/permissions";
import { getServerPortalSession } from "@/portals/auth/sessionServer";

type VoucherStatus = "valid" | "already_used" | "expired";

interface ServerVoucherRecord {
  code: string;
  venueName: string;
  bookingRef: string;
  status: VoucherStatus;
  discountPercent: 10;
  expiresAt: string;
  redeemedAt?: string;
}

/**
 * Server-only voucher store so validity checks never live in client code or bundles.
 */
const SERVER_VOUCHER_LEDGER = new Map<string, ServerVoucherRecord>([
  [
    "D2-BLR-4812",
    {
      code: "D2-BLR-4812",
      venueName: "Third Wave Roasters, Indiranagar",
      bookingRef: "BK-9041",
      status: "valid",
      discountPercent: 10,
      expiresAt: "2026-12-31T23:59:59.000Z",
    },
  ],
  [
    "D2-MUM-7721",
    {
      code: "D2-MUM-7721",
      venueName: "Subko Craft Bakehouse, Bandra West",
      bookingRef: "BK-9088",
      status: "valid",
      discountPercent: 10,
      expiresAt: "2026-12-31T23:59:59.000Z",
    },
  ],
  [
    "D2-PUN-3309",
    {
      code: "D2-PUN-3309",
      venueName: "Third Wave Roasters, Koregaon Park",
      bookingRef: "BK-9114",
      status: "valid",
      discountPercent: 10,
      expiresAt: "2026-12-31T23:59:59.000Z",
    },
  ],
  [
    "D2-DEL-1094",
    {
      code: "D2-DEL-1094",
      venueName: "Blue Tokai Sanctuary, Khan Market",
      bookingRef: "BK-8840",
      status: "already_used",
      discountPercent: 10,
      expiresAt: "2026-12-31T23:59:59.000Z",
      redeemedAt: "2026-11-28T19:15:00.000Z",
    },
  ],
  [
    "D2-BLR-0091",
    {
      code: "D2-BLR-0091",
      venueName: "Third Wave Roasters, Indiranagar",
      bookingRef: "BK-7902",
      status: "expired",
      discountPercent: 10,
      expiresAt: "2026-10-15T23:59:59.000Z",
    },
  ],
]);

export async function POST(request: Request) {
  // TODO(backend): POST /v1/venues/vouchers/redeem
  const session = await getServerPortalSession("partner");
  try {
    assertCan(session, "voucher:redeem");
  } catch (err) {
    if (err instanceof PermissionError) {
      return NextResponse.json(
        { ok: false, validity: "invalid", reason: err.message },
        { status: 403 }
      );
    }
    return NextResponse.json(
      { ok: false, validity: "invalid", reason: "Unauthorized." },
      { status: 401 }
    );
  }

  let body: { code?: unknown; billAmountInr?: unknown };
  try {
    body = (await request.json()) as { code?: unknown; billAmountInr?: unknown };
  } catch {
    return NextResponse.json(
      { ok: false, validity: "invalid", reason: "Malformed voucher payload." },
      { status: 400 }
    );
  }

  const normalized =
    typeof body.code === "string" ? body.code.trim().toUpperCase() : "";
  if (!normalized) {
    return NextResponse.json(
      { ok: false, validity: "invalid", reason: "Enter or scan a voucher code." },
      { status: 400 }
    );
  }

  const record = SERVER_VOUCHER_LEDGER.get(normalized);
  if (!record) {
    return NextResponse.json({
      ok: false,
      validity: "invalid",
      code: normalized,
      reason: "Voucher code not found in Date² active booking ledger.",
    });
  }

  if (record.status === "already_used") {
    return NextResponse.json({
      ok: false,
      validity: "already_used",
      code: record.code,
      venueName: record.venueName,
      bookingRef: record.bookingRef,
      reason: `Already redeemed on ${record.redeemedAt?.slice(0, 10) ?? "a prior check-in"}.`,
    });
  }

  if (record.status === "expired" || new Date(record.expiresAt).getTime() < Date.now()) {
    return NextResponse.json({
      ok: false,
      validity: "expired",
      code: record.code,
      venueName: record.venueName,
      bookingRef: record.bookingRef,
      reason: `Voucher expired on ${record.expiresAt.slice(0, 10)}.`,
    });
  }

  const bill =
    typeof body.billAmountInr === "number" &&
    Number.isFinite(body.billAmountInr) &&
    body.billAmountInr > 0
      ? Math.round(body.billAmountInr)
      : null;
  const discountAmountInr = bill ? Math.round(bill * 0.1) : null;
  const finalPayableInr =
    bill && discountAmountInr !== null ? bill - discountAmountInr : null;

  const redeemedAt = new Date().toISOString();
  SERVER_VOUCHER_LEDGER.set(record.code, {
    ...record,
    status: "already_used",
    redeemedAt,
  });

  return NextResponse.json({
    ok: true,
    validity: "valid",
    code: record.code,
    venueName: record.venueName,
    bookingRef: record.bookingRef,
    discountPercent: 10,
    billAmountInr: bill,
    discountAmountInr,
    finalPayableInr,
    redeemedAt,
    redeemedBy: session?.userId ?? "staff",
  });
}
