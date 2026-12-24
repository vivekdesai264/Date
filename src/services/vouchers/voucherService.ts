import {
  getScopedDate2Key,
  readDate2Storage,
  writeDate2Storage,
} from "@/lib/storage/date2Storage";
import type { DatePlanRecordV2 } from "@/lib/v2/date2V2State";

export interface PartnerVoucherV2 {
  id: string;
  planId: string;
  conversationId: string;
  partnerName: string;
  planTitle: string;
  neighborhood: string;
  estimatedTotalEach: number;
  estimatedSavingsInr: number;
  code: string;
  venues: string[];
  redeemed: boolean;
  redeemedAt?: string;
  createdAt: string;
}

const VOUCHERS_STORAGE_BASE = "date2_v2_vouchers";

function getVouchersKey(): string {
  return getScopedDate2Key(VOUCHERS_STORAGE_BASE);
}

// TODO(backend): GET /v1/date-planner/vouchers
export function readPartnerVouchersV2(): PartnerVoucherV2[] {
  const list = readDate2Storage<PartnerVoucherV2[]>(getVouchersKey(), []);
  return Array.isArray(list) ? list : [];
}

/**
 * Ensures at most ONE demo partner voucher exists per confirmed date plan ID.
 */
// TODO(backend): POST /v1/date-planner/vouchers
export function ensureVoucherForDatePlan(
  plan: DatePlanRecordV2
): PartnerVoucherV2 {
  const current = readPartnerVouchersV2();
  const existing = current.find((v) => v.planId === plan.id);
  if (existing) {
    return existing;
  }

  const savings = Math.max(50, Math.round(plan.estimatedTotalEach * 0.1));
  const shortId = plan.id.replace(/[^a-zA-Z0-9]/g, "").slice(-5).toUpperCase();
  const created: PartnerVoucherV2 = {
    id: `voucher-${plan.id}`,
    planId: plan.id,
    conversationId: plan.conversationId,
    partnerName: plan.partnerName,
    planTitle: plan.title,
    neighborhood: plan.neighborhood,
    estimatedTotalEach: plan.estimatedTotalEach,
    estimatedSavingsInr: savings,
    code: `DATE2-${shortId || "10OFF"}`,
    venues: ["Subko Coffee", "Olive Bistro", "Kala Ghoda Art Café"],
    redeemed: false,
    createdAt: new Date().toISOString(),
  };

  writeDate2Storage(getVouchersKey(), [created, ...current]);
  return created;
}

// TODO(backend): POST /v1/date-planner/vouchers/{id}/redeem
export function redeemDemoVoucherV2(voucherId: string): PartnerVoucherV2[] {
  const current = readPartnerVouchersV2();
  const now = new Date().toISOString();
  const next = current.map((v) =>
    v.id === voucherId && !v.redeemed
      ? { ...v, redeemed: true, redeemedAt: now }
      : v
  );
  writeDate2Storage(getVouchersKey(), next);
  return next;
}
