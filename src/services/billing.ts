import {
  PAY_PER_PLAN_OPTIONS,
  SUBSCRIPTION_TIERS,
  getDatePlanPackConfig,
  getTierConfig,
  type CheckoutTargetId,
  type DatePlanPackConfig,
  type DatePlanPackId,
  type SubscriptionTierConfig,
  type SubscriptionTierId,
} from "@/config/plans";

const BILLING_STORAGE_KEY = "date2_v1_billing";
const BILLING_UPDATE_EVENT = "date2:billing-updated";

export type SubscriptionStatus = "none" | "active" | "cancelled";

export interface SubscriptionRecord {
  tierId: SubscriptionTierId | null;
  status: SubscriptionStatus;
  upiId?: string;
  mandateId?: string;
  nextBillingDate: string | null;
  gracePeriodEndsAt: string | null;
  datePlanCredits: number;
  updatedAt: string;
}

export interface BillingHistoryEntry {
  id: string;
  referenceId: string;
  title: string;
  kind: "subscription" | "date_plan" | "cancellation";
  amountInr: number;
  status: "selected" | "cancelled";
  method: string;
  createdAt: string;
  note?: string;
}

export interface BillingStoreState {
  subscription: SubscriptionRecord;
  history: BillingHistoryEntry[];
}

const DEFAULT_STORE: BillingStoreState = {
  subscription: {
    tierId: null,
    status: "none",
    nextBillingDate: null,
    gracePeriodEndsAt: null,
    datePlanCredits: 0,
    updatedAt: "2026-12-01T09:00:00.000Z",
  },
  history: [],
};

function addDaysIso(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date.toISOString();
}

function normalizeTierId(raw: unknown): SubscriptionTierId | null {
  if (raw === "plus" || raw === "premium") return raw;
  if (raw === "micro_50" || raw === "Basic") return "plus";
  if (raw === "pro_100" || raw === "Pro") return "premium";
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
        normalizedTier && rawStatus !== "cancelled" ? "active" : "none";

      return {
        subscription: {
          ...DEFAULT_STORE.subscription,
          ...parsed.subscription,
          tierId: normalizedTier,
          status,
        },
        history: parsed.history,
      };
    }

    if (parsed.activePlan) {
      const legacyTier = normalizeTierId(parsed.activePlan);
      return {
        subscription: {
          ...DEFAULT_STORE.subscription,
          tierId: legacyTier,
          status: legacyTier ? "active" : "none",
          nextBillingDate: legacyTier ? addDaysIso(30) : null,
        },
        history: [],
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
    window.dispatchEvent(new Event(BILLING_UPDATE_EVENT));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Subscribe to cross-flow Subscription & Billing local state updates.
 */
export function subscribeBillingUpdates(listener: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const handleStorage = (e: StorageEvent) => {
    if (!e.key || e.key === BILLING_STORAGE_KEY) {
      listener();
    }
  };
  window.addEventListener(BILLING_UPDATE_EVENT, listener);
  window.addEventListener("storage", handleStorage);
  return () => {
    window.removeEventListener(BILLING_UPDATE_EVENT, listener);
    window.removeEventListener("storage", handleStorage);
  };
}

/**
 * Reads cached subscription state for client components inside useEffect.
 */
export function readCachedSubscription(): SubscriptionRecord {
  return readStore().subscription;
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

/**
 * UI-only selection of a paid subscription tier (no payment gateway mutation).
 */
export function selectSubscriptionPlan(
  tierId: SubscriptionTierId
): BillingStoreState {
  const tier = getTierConfig(tierId);
  const store = readStore();
  const now = new Date().toISOString();

  const nextSub: SubscriptionRecord = {
    ...store.subscription,
    tierId,
    status: "active",
    nextBillingDate: addDaysIso(30),
    gracePeriodEndsAt: null,
    updatedAt: now,
  };

  const entry: BillingHistoryEntry = {
    id: `plan_${Date.now()}`,
    referenceId: `UI-${tier.id.toUpperCase()}-${Date.now().toString().slice(-4)}`,
    title: `${tier.name} (${tier.priceLabel}/mo) selected`,
    kind: "subscription",
    amountInr: tier.priceInr,
    status: "selected",
    method: "UI Preview · Payment not connected",
    createdAt: now,
  };

  const next: BillingStoreState = {
    subscription: nextSub,
    history: [entry, ...store.history.slice(0, 14)],
  };
  writeStore(next);
  return next;
}

/**
 * UI-only selection of a pay-per-plan Date Plan pass (no live payment execution).
 */
export function selectDatePlanPack(
  packId: DatePlanPackId
): BillingStoreState {
  const pack = getDatePlanPackConfig(packId);
  const store = readStore();
  const now = new Date().toISOString();

  const nextSub: SubscriptionRecord = {
    ...store.subscription,
    datePlanCredits: store.subscription.datePlanCredits + pack.credits,
    updatedAt: now,
  };

  const entry: BillingHistoryEntry = {
    id: `pack_${Date.now()}`,
    referenceId: `UI-PASS-${Date.now().toString().slice(-4)}`,
    title: `${pack.title} preview pass added`,
    kind: "date_plan",
    amountInr: pack.priceInr,
    status: "selected",
    method: "UI Preview · Payment not connected",
    createdAt: now,
  };

  const next: BillingStoreState = {
    subscription: nextSub,
    history: [entry, ...store.history.slice(0, 14)],
  };
  writeStore(next);
  return next;
}

export function clearSelectedSubscription(): BillingStoreState {
  const store = readStore();
  const prevName = store.subscription.tierId
    ? getTierConfig(store.subscription.tierId).name
    : "Plan";
  const now = new Date().toISOString();

  const nextSub: SubscriptionRecord = {
    ...store.subscription,
    tierId: null,
    status: "none",
    nextBillingDate: null,
    gracePeriodEndsAt: null,
    updatedAt: now,
  };

  const entry: BillingHistoryEntry = {
    id: `cnl_${Date.now()}`,
    referenceId: `UI-CLEAR-${Date.now().toString().slice(-4)}`,
    title: `${prevName} selection cleared`,
    kind: "cancellation",
    amountInr: 0,
    status: "cancelled",
    method: "UI State",
    createdAt: now,
  };

  const next: BillingStoreState = {
    subscription: nextSub,
    history: [entry, ...store.history.slice(0, 14)],
  };
  writeStore(next);
  return next;
}

export async function getPlans(): Promise<{
  tiers: readonly SubscriptionTierConfig[];
  datePlanPacks: readonly DatePlanPackConfig[];
}> {
  return {
    tiers: SUBSCRIPTION_TIERS,
    datePlanPacks: PAY_PER_PLAN_OPTIONS,
  };
}

export async function getSubscription(): Promise<SubscriptionRecord> {
  return readStore().subscription;
}

export async function getBillingHistory(): Promise<BillingHistoryEntry[]> {
  return readStore().history;
}

export function getDisplayTargetTitle(targetId: CheckoutTargetId): string {
  if (targetId === "date_plan_29" || targetId === "date_plan_49") {
    return getDatePlanPackConfig(targetId).title;
  }
  return getTierConfig(targetId).name;
}

// TODO(backend): POST /v1/billing/mandate
export function toggleAutoPayMandate(enabled: boolean): BillingStoreState {
  const store = readStore();
  const now = new Date().toISOString();
  const mandateId = enabled
    ? store.subscription.mandateId || `MND-${Date.now().toString().slice(-6)}`
    : undefined;

  const nextSub: SubscriptionRecord = {
    ...store.subscription,
    mandateId,
    updatedAt: now,
  };

  const entry: BillingHistoryEntry = {
    id: `mnd_${Date.now()}`,
    referenceId: mandateId ?? `MND-OFF-${Date.now().toString().slice(-4)}`,
    title: enabled
      ? "UPI AutoPay mandate enabled (Demo)"
      : "UPI AutoPay mandate cancelled (Demo)",
    kind: enabled ? "subscription" : "cancellation",
    amountInr: 0,
    status: enabled ? "selected" : "cancelled",
    method: "UI Preview · UPI AutoPay",
    createdAt: now,
  };

  const next: BillingStoreState = {
    subscription: nextSub,
    history: [entry, ...store.history.slice(0, 14)],
  };
  writeStore(next);
  return next;
}

// TODO(backend): POST /v1/billing/grace-demo
export function setGracePeriodDemo(active: boolean): BillingStoreState {
  const store = readStore();
  const now = new Date().toISOString();
  const nextSub: SubscriptionRecord = {
    ...store.subscription,
    gracePeriodEndsAt: active ? addDaysIso(2) : null,
    updatedAt: now,
  };
  const next: BillingStoreState = {
    ...store,
    subscription: nextSub,
  };
  writeStore(next);
  return next;
}
