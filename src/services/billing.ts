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

const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK !== "false";
const RAZORPAY_KEY_ID =
  process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID ?? "rzp_test_date2_placeholder";

const BILLING_STORAGE_KEY = "date2_v1_billing";

export type SubscriptionStatus =
  | "free"
  | "active"
  | "past_due"
  | "cancelled";

export interface SubscriptionRecord {
  tierId: SubscriptionTierId;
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
  kind: "subscription" | "date_plan" | "mandate_retry" | "cancellation";
  amountInr: number;
  status: "paid" | "failed" | "cancelled";
  method: string;
  createdAt: string;
  note?: string;
}

export interface CheckoutSession {
  sessionId: string;
  gateway: "razorpay";
  keyId: string;
  orderId?: string;
  mandateTokenId?: string;
  planId: CheckoutTargetId;
  kind: "subscription" | "date_plan";
  title: string;
  amountInr: number;
  currency: "INR";
}

export interface BillingStoreState {
  subscription: SubscriptionRecord;
  history: BillingHistoryEntry[];
}

const DEFAULT_STORE: BillingStoreState = {
  subscription: {
    tierId: "free",
    status: "free",
    nextBillingDate: null,
    gracePeriodEndsAt: null,
    datePlanCredits: 0,
    updatedAt: "2026-12-01T09:00:00.000Z",
  },
  history: [],
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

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
        history: parsed.history,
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
          status: legacyTier === "free" ? "free" : "active",
          nextBillingDate: legacyTier === "free" ? null : addDaysIso(30),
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
  } catch {
    // Ignore storage quota errors
  }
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
