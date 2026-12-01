import {
  PAY_PER_PLAN_OPTIONS,
  SUBSCRIPTION_TIERS,
  getDatePlanPackConfig,
  getTierConfig,
  type DatePlanPackConfig,
  type DatePlanPackId,
  type SubscriptionTierConfig,
  type SubscriptionTierId,
} from "@/config/plans";

const BILLING_STORAGE_KEY = "date2_v1_billing";
export const BILLING_UPDATED_EVENT = "date2-billing-updated";

export type SubscriptionStatus = "none" | "active" | "cancelled";

export interface SubscriptionRecord {
  tierId: SubscriptionTierId | null;
  status: SubscriptionStatus;
  billingCycleLabel: string;
  nextBillingDate: string | null;
  datePlanCredits: number;
  updatedAt: string;
}

export interface BillingHistoryEntry {
  id: string;
  referenceId: string;
  title: string;
  kind: "subscription" | "date_plan";
  amountInr: number;
  status: "preview" | "scheduled";
  method: string;
  createdAt: string;
  note?: string;
}

export interface BillingStoreState {
  subscription: SubscriptionRecord;
  history: BillingHistoryEntry[];
}

const SHOWCASE_HISTORY: BillingHistoryEntry[] = [
  {
    id: "bill_showcase_1",
    referenceId: "PREVIEW-PLUS-050",
    title: "Plus · Monthly Plan (UI Showcase)",
    kind: "subscription",
    amountInr: 50,
    status: "preview",
    method: "UPI AutoPay (Display Only)",
    createdAt: "2026-11-15T10:30:00.000Z",
    note: "Sample billing entry — real checkout is not active yet.",
  },
  {
    id: "bill_showcase_2",
    referenceId: "PREVIEW-DATE-049",
    title: "Curated Date Plan + Venue Perks (UI Showcase)",
    kind: "date_plan",
    amountInr: 49,
    status: "preview",
    method: "UPI Pass (Display Only)",
    createdAt: "2026-11-22T14:15:00.000Z",
    note: "Sample date pass statement line.",
  },
];

const DEFAULT_STORE: BillingStoreState = {
  subscription: {
    tierId: null,
    status: "none",
    billingCycleLabel: "Monthly · UI Preview",
    nextBillingDate: null,
    datePlanCredits: 0,
    updatedAt: "2026-12-01T09:00:00.000Z",
  },
  history: SHOWCASE_HISTORY,
};

function addDaysIso(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString();
}

function normalizeTierId(value: unknown): SubscriptionTierId | null {
  if (value === "plus" || value === "premium") return value;
  return null;
}

function readStore(): BillingStoreState {
  if (typeof window === "undefined") return DEFAULT_STORE;
  try {
    const raw = window.localStorage.getItem(BILLING_STORAGE_KEY);
    if (!raw) return DEFAULT_STORE;
    const parsed = JSON.parse(raw) as Partial<BillingStoreState> & {
      activePlan?: string;
    };
    if (parsed.subscription && Array.isArray(parsed.history)) {
      const normalizedTier = normalizeTierId(parsed.subscription.tierId);
      const rawStatus = parsed.subscription.status as string | undefined;
      const status: SubscriptionStatus =
        normalizedTier && rawStatus === "active"
          ? "active"
          : rawStatus === "cancelled"
            ? "cancelled"
            : "none";

      return {
        subscription: {
          ...DEFAULT_STORE.subscription,
          ...parsed.subscription,
          tierId: status === "active" ? normalizedTier : null,
          status,
          nextBillingDate:
            status === "active"
              ? parsed.subscription.nextBillingDate ?? addDaysIso(30)
              : null,
        },
        history:
          parsed.history.length > 0 ? parsed.history : SHOWCASE_HISTORY,
      };
    }
    if (parsed.activePlan) {
      const legacyTier: SubscriptionTierId | null =
        parsed.activePlan === "micro_50"
          ? "plus"
          : parsed.activePlan === "pro_100"
            ? "premium"
            : null;
      return {
        subscription: {
          ...DEFAULT_STORE.subscription,
          tierId: legacyTier,
          status: legacyTier ? "active" : "none",
          nextBillingDate: legacyTier ? addDaysIso(30) : null,
        },
        history: SHOWCASE_HISTORY,
      };
    }
    return DEFAULT_STORE;
  } catch {
    return DEFAULT_STORE;
  }
}

function writeStore(next: BillingStoreState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(BILLING_STORAGE_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(BILLING_UPDATED_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Reads cached UI-only subscription state for client components inside useEffect.
 */
export function readCachedSubscription(): SubscriptionRecord {
  return readStore().subscription;
}

/**
 * Subscribes a component (inside useEffect) to synchronized UI billing updates
 * across all flows and browser tabs.
 */
export function subscribeBillingUpdates(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handleStorage = (e: StorageEvent) => {
    if (!e.key || e.key === BILLING_STORAGE_KEY) {
      listener();
    }
  };
  window.addEventListener(BILLING_UPDATED_EVENT, listener);
  window.addEventListener("storage", handleStorage);
  return () => {
    window.removeEventListener(BILLING_UPDATED_EVENT, listener);
    window.removeEventListener("storage", handleStorage);
  };
}

/**
 * Returns static/mock plan catalog and current UI-only billing showcase state.
 * Real Razorpay / backend billing endpoints are intentionally not wired yet.
 */
export function getBillingShowcaseData(): {
  tiers: readonly SubscriptionTierConfig[];
  datePlanPacks: readonly DatePlanPackConfig[];
  subscription: SubscriptionRecord;
  history: BillingHistoryEntry[];
} {
  // TODO(backend): GET /v1/billing/plans & GET /v1/billing/subscription
  const store = readStore();
  return {
    tiers: SUBSCRIPTION_TIERS,
    datePlanPacks: PAY_PER_PLAN_OPTIONS,
    subscription: store.subscription,
    history: store.history,
  };
}

/**
 * Updates UI-only preview tier selection so all flows stay synchronized without
 * executing real payment or Razorpay UPI AutoPay mandates.
 */
export function selectPreviewTier(
  tierId: SubscriptionTierId
): BillingStoreState {
  // TODO(backend): POST /v1/billing/checkout (Razorpay UPI AutoPay integration later)
  const store = readStore();
  const tier = getTierConfig(tierId);
  const now = new Date().toISOString();
  const nextSub: SubscriptionRecord = {
    ...store.subscription,
    tierId,
    status: "active",
    billingCycleLabel: `${tier.priceLabel}/month · UI Preview`,
    nextBillingDate: addDaysIso(30),
    updatedAt: now,
  };
  const nextState: BillingStoreState = {
    subscription: nextSub,
    history: store.history,
  };
  writeStore(nextState);
  return nextState;
}

/**
 * Clears the UI preview selection back to no active paid plan.
 */
export function clearPreviewTier(): BillingStoreState {
  // TODO(backend): POST /v1/billing/subscriptions/cancel
  const store = readStore();
  const nextState: BillingStoreState = {
    subscription: {
      ...store.subscription,
      tierId: null,
      status: "cancelled",
      billingCycleLabel: "No active paid plan · UI Preview",
      nextBillingDate: null,
      updatedAt: new Date().toISOString(),
    },
    history: store.history,
  };
  writeStore(nextState);
  return nextState;
}

/**
 * Adds a UI-only preview Date Plan credit without processing a payment.
 */
export function selectPreviewDatePlanPack(
  packId: DatePlanPackId
): BillingStoreState {
  // TODO(backend): POST /v1/billing/date-plans/purchase
  const store = readStore();
  const pack = getDatePlanPackConfig(packId);
  const nextState: BillingStoreState = {
    subscription: {
      ...store.subscription,
      datePlanCredits: store.subscription.datePlanCredits + pack.credits,
      updatedAt: new Date().toISOString(),
    },
    history: store.history,
  };
  writeStore(nextState);
  return nextState;
}

export function consumeDatePlanCredit(): SubscriptionRecord {
  const store = readStore();
  if (store.subscription.datePlanCredits <= 0) {
    return store.subscription;
  }
  const next: BillingStoreState = {
    ...store,
    subscription: {
      ...store.subscription,
      datePlanCredits: Math.max(0, store.subscription.datePlanCredits - 1),
      updatedAt: new Date().toISOString(),
    },
  };
  writeStore(next);
  return next.subscription;
}
