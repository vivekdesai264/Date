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
  kind: "subscription" | "date_plan" | "mandate_retry" | "cancellation";
  amountInr: number;
  status: "paid" | "failed" | "cancelled";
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
    tierId: "free",
    status: "free",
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

function readStore(): BillingStoreState {
  if (typeof window === "undefined") return DEFAULT_STORE;
  try {
    const raw = window.localStorage.getItem(BILLING_STORAGE_KEY);
    if (!raw) return DEFAULT_STORE;
    const parsed = JSON.parse(raw) as Partial<BillingStoreState> & {
      activePlan?: string;
    };

    if (parsed.subscription && Array.isArray(parsed.history)) {
      return {
        subscription: {
          ...DEFAULT_STORE.subscription,
          ...parsed.subscription,
        },
        history:
          parsed.history.length > 0 ? parsed.history : SHOWCASE_HISTORY,
      };
    }
    // Migrate legacy simple billing object if present
    if (parsed.activePlan) {
      const legacyTier: SubscriptionTierId =
        parsed.activePlan === "micro_50"
          ? "plus"
          : parsed.activePlan === "pro_100"
            ? "premium"
            : "free";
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
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * Subscribe to cross-flow Subscription & Billing local state updates.
 */
export function subscribeBillingUpdates(listener: () => void): () => void {
  if (typeof window === "undefined") return () => { };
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
  if (typeof window === "undefined") return () => { };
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

export async function getPlans(): Promise<{
  tiers: readonly SubscriptionTierConfig[];
  datePlanPacks: readonly DatePlanPackConfig[];
}> {
  if (!USE_MOCK) {
    // TODO(backend): GET /v1/billing/plans
    throw new Error("Real billing backend not connected.");
  }
  await sleep(120);
  return {
    tiers: SUBSCRIPTION_TIERS,
    datePlanPacks: PAY_PER_PLAN_OPTIONS,
  };
}

export async function getSubscription(): Promise<SubscriptionRecord> {
  if (!USE_MOCK) {
    // TODO(backend): GET /v1/billing/subscription
    throw new Error("Real billing backend not connected.");
  }
  await sleep(140);
  return readStore().subscription;
}

export async function getBillingHistory(): Promise<BillingHistoryEntry[]> {
  if (!USE_MOCK) {
    // TODO(backend): GET /v1/billing/history
    throw new Error("Real billing backend not connected.");
  }
  await sleep(140);
  return readStore().history;
}

export async function startCheckout(
  planId: CheckoutTargetId
): Promise<CheckoutSession> {
  if (!USE_MOCK) {
    // TODO(backend): POST /v1/billing/checkout
    throw new Error("Real billing backend not connected.");
  }
  await sleep(250);

  const isDatePlan =
    planId === "date_plan_29" || planId === "date_plan_49";

  if (isDatePlan) {
    const pack = getDatePlanPackConfig(planId);
    return {
      sessionId: `rzp_sess_${Date.now()}`,
      gateway: "razorpay",
      keyId: RAZORPAY_KEY_ID,
      orderId: `order_date2_${Date.now()}`,
      planId,
      kind: "date_plan",
      title: pack.title,
      amountInr: pack.priceInr,
      currency: "INR",
    };
  }

  const tier = getTierConfig(planId);
  return {
    sessionId: `rzp_sess_${Date.now()}`,
    gateway: "razorpay",
    keyId: RAZORPAY_KEY_ID,
    mandateTokenId: `sub_date2_${Date.now()}`,
    planId,
    kind: "subscription",
    title: `${tier.name} (${tier.priceLabel}/mo)`,
    amountInr: tier.priceInr,
    currency: "INR",
  };
}

export async function confirmMandate(params: {
  session: CheckoutSession;
  planId: SubscriptionTierId;
  upiId: string;
  simulateFailure?: boolean;
}): Promise<{
  ok: boolean;
  subscription: SubscriptionRecord;
  entry: BillingHistoryEntry;
  errorMessage?: string;
}> {
  if (!USE_MOCK) {
    // TODO(backend): POST /v1/billing/mandates/confirm
    // TODO(backend): POST /v1/webhooks/razorpay (server-side signature verification)
    throw new Error("Real billing backend not connected.");
  }

  // Simulated 2s UPI AutoPay authorization processing window
  await sleep(2000);

  const tier = getTierConfig(params.planId);
  const store = readStore();
  const now = new Date().toISOString();

  if (params.simulateFailure) {
    const failedSub: SubscriptionRecord = {
      ...store.subscription,
      tierId: params.planId,
      status: "past_due",
      upiId: params.upiId,
      mandateId: params.session.mandateTokenId ?? `mnd_${Date.now()}`,
      nextBillingDate: addDaysIso(30),
      gracePeriodEndsAt: addDaysIso(3),
      updatedAt: now,
    };
    const failedEntry: BillingHistoryEntry = {
      id: `bill_${Date.now()}`,
      referenceId: params.session.mandateTokenId ?? `pay_fail_${Date.now()}`,
      title: `${tier.name} · UPI AutoPay`,
      kind: "subscription",
      amountInr: tier.priceInr,
      status: "failed",
      method: `UPI AutoPay (${params.upiId})`,
      createdAt: now,
      note: "UPI mandate authorization declined — 3-day grace period active.",
    };
    writeStore({
      subscription: failedSub,
      history: [failedEntry, ...store.history],
    });
    return {
      ok: false,
      subscription: failedSub,
      entry: failedEntry,
      errorMessage:
        "UPI AutoPay mandate could not be verified. Your plan is in a 3-day grace period — please retry authorization.",
    };
  }

  const nextSub: SubscriptionRecord = {
    ...store.subscription,
    tierId: params.planId,
    status: params.planId === "free" ? "free" : "active",
    upiId: params.upiId,
    mandateId:
      params.planId === "free"
        ? undefined
        : params.session.mandateTokenId ?? `mnd_${Date.now()}`,
    nextBillingDate: params.planId === "free" ? null : addDaysIso(30),
    gracePeriodEndsAt: null,
    updatedAt: now,
  };

  const entry: BillingHistoryEntry = {
    id: `bill_${Date.now()}`,
    referenceId: params.session.mandateTokenId ?? `pay_${Date.now()}`,
    title: `${tier.name} · Monthly Plan`,
    kind:
      store.subscription.status === "past_due"
        ? "mandate_retry"
        : "subscription",
    amountInr: tier.priceInr,
    status: "paid",
    method: `UPI AutoPay (${params.upiId})`,
    createdAt: now,
  };

  writeStore({
    subscription: nextSub,
    history: [entry, ...store.history],
  });

  return {
    ok: true,
    subscription: nextSub,
    entry,
  };
}

export async function changePlan(params: {
  planId: SubscriptionTierId;
  upiId?: string;
  simulateFailure?: boolean;
}): Promise<{
  ok: boolean;
  subscription: SubscriptionRecord;
  entry?: BillingHistoryEntry;
  errorMessage?: string;
}> {
  if (!USE_MOCK) {
    // TODO(backend): POST /v1/billing/subscriptions/change
    throw new Error("Real billing backend not connected.");
  }

  if (params.planId === "free") {
    return {
      ok: true,
      subscription: await cancelSubscription(),
    };
  }

  const session = await startCheckout(params.planId);
  return confirmMandate({
    session,
    planId: params.planId,
    upiId: params.upiId || "member@okaxis",
    simulateFailure: params.simulateFailure,
  });
}

export async function cancelSubscription(): Promise<SubscriptionRecord> {
  if (!USE_MOCK) {
    // TODO(backend): POST /v1/billing/subscriptions/cancel
    throw new Error("Real billing backend not connected.");
  }
  await sleep(600);

  const store = readStore();
  const prevTier = getTierConfig(store.subscription.tierId);
  const now = new Date().toISOString();
  const nextSub: SubscriptionRecord = {
    ...store.subscription,
    tierId: "free",
    status: "cancelled",
    nextBillingDate: null,
    gracePeriodEndsAt: null,
    updatedAt: now,
  };

  const cancelEntry: BillingHistoryEntry = {
    id: `bill_${Date.now()}`,
    referenceId: store.subscription.mandateId ?? `cnl_${Date.now()}`,
    title: `${prevTier.name} · Cancelled`,
    kind: "cancellation",
    amountInr: 0,
    status: "cancelled",
    method: store.subscription.upiId
      ? `UPI AutoPay (${store.subscription.upiId})`
      : "UPI AutoPay",
    createdAt: now,
    note: "AutoPay mandate revoked; reverted to Free tier.",
  };

  writeStore({
    subscription: nextSub,
    history: [cancelEntry, ...store.history],
  });

  return nextSub;
}

export async function purchaseDatePlan(params: {
  session: CheckoutSession;
  packId: DatePlanPackId;
  upiId: string;
  simulateFailure?: boolean;
}): Promise<{
  ok: boolean;
  subscription: SubscriptionRecord;
  entry: BillingHistoryEntry;
  errorMessage?: string;
}> {
  if (!USE_MOCK) {
    // TODO(backend): POST /v1/billing/date-plans/purchase
    throw new Error("Real billing backend not connected.");
  }

  // Simulated 2s UPI authorization processing window
  await sleep(2000);

  const pack = getDatePlanPackConfig(params.packId);
  const store = readStore();
  const now = new Date().toISOString();

  if (params.simulateFailure) {
    const failedEntry: BillingHistoryEntry = {
      id: `bill_${Date.now()}`,
      referenceId: params.session.orderId ?? `ord_fail_${Date.now()}`,
      title: pack.title,
      kind: "date_plan",
      amountInr: pack.priceInr,
      status: "failed",
      method: `UPI (${params.upiId})`,
      createdAt: now,
      note: "UPI collect declined before capture.",
    };
    writeStore({
      subscription: store.subscription,
      history: [failedEntry, ...store.history],
    });
    return {
      ok: false,
      subscription: store.subscription,
      entry: failedEntry,
      errorMessage: "UPI payment failed. No amount was charged.",
    };
  }

  const nextSub: SubscriptionRecord = {
    ...store.subscription,
    datePlanCredits: store.subscription.datePlanCredits + pack.credits,
    updatedAt: now,
  };
  const entry: BillingHistoryEntry = {
    id: `bill_${Date.now()}`,
    referenceId: params.session.orderId ?? `ord_${Date.now()}`,
    title: pack.title,
    kind: "date_plan",
    amountInr: pack.priceInr,
    status: "paid",
    method: `UPI (${params.upiId})`,
    createdAt: now,
  };

  writeStore({
    subscription: nextSub,
    history: [entry, ...store.history],
  });

  return {
    ok: true,
    subscription: nextSub,
    entry,
  };
}
