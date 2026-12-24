export type SubscriptionTierId = "plus" | "premium";
export type DatePlanPackId = "date_plan_29" | "date_plan_49";
export type CheckoutTargetId = SubscriptionTierId | DatePlanPackId;

export interface SubscriptionTierLimits {
  canSeeAllLikes: boolean;
  /** -1 means unlimited */
  dailySwipes: number;
  /** -1 means unlimited */
  dailyUndoPasses: number;
  /** -1 means unlimited */
  weeklyAiDatePlans: number;
  /** -1 means unlimited */
  companionBookingsPerMonth: number;
  monthlyRewinds: number;
  incognitoAccess: boolean;
  customChatThemes: boolean;
}

export interface SubscriptionTierConfig {
  id: SubscriptionTierId;
  name: string;
  priceInr: number;
  priceLabel: string;
  cadence: string;
  autopay: boolean;
  badge?: string;
  description: string;
  features: readonly string[];
  limits: SubscriptionTierLimits;
}

export interface DatePlanPackConfig {
  id: DatePlanPackId;
  title: string;
  subtitle: string;
  priceInr: number;
  credits: number;
  includesVenuePerks: boolean;
}

/**
 * Baseline feature limits when no paid subscription tier is selected yet.
 */
export const DEFAULT_UNSUBSCRIBED_LIMITS: SubscriptionTierLimits = {
  canSeeAllLikes: false,
  dailySwipes: 15,
  dailyUndoPasses: 1,
  weeklyAiDatePlans: 1,
  companionBookingsPerMonth: 1,
  monthlyRewinds: 0,
  incognitoAccess: false,
  customChatThemes: false,
};

export interface DemoMicroUnlockItem {
  id: string;
  title: string;
  subtitle: string;
  priceInr: number;
  disabled: true;
  badge: "Demo";
}

/**
 * Paid-only Date² subscription tiers and pay-per-plan date itinerary passes.
 * Internal IDs ("plus", "premium") and limits remain unchanged so stored state stays compatible.
 */
export const SUBSCRIPTION_TIERS: readonly SubscriptionTierConfig[] = [
  {
    id: "plus",
    name: "Basic",
    priceInr: 50,
    priceLabel: "₹50",
    cadence: "/ month · Demo UI",
    autopay: true,
    badge: "Popular",
    description:
      "Unlimited swipes, 3 Companion bookings/mo, 5 AI Date Plans, and Likes visibility.",
    features: [
      "Unlimited swipes & see who liked you",
      "Up to 3 Companion bookings per month",
      "Up to 5 AI Date Plans per week",
      "5 Undo Passes/day & instant partner discounts",
    ],
    limits: {
      canSeeAllLikes: true,
      dailySwipes: -1,
      dailyUndoPasses: 5,
      weeklyAiDatePlans: 5,
      companionBookingsPerMonth: 3,
      monthlyRewinds: 0,
      incognitoAccess: false,
      customChatThemes: false,
    },
  },
  {
    id: "premium",
    name: "Pro",
    priceInr: 100,
    priceLabel: "₹100",
    cadence: "/ month · Demo UI",
    autopay: true,
    badge: "Best Value",
    description:
      "Full Incognito Shield, unlimited AI plans + 10% vouchers, priority Companion escrow, and Rewinds.",
    features: [
      "Everything in Basic + Incognito Privacy Shield",
      "Unlimited AI Date Plans & 10% partner vouchers",
      "Priority Companion Escrow (unlimited) & concierge",
      "5 monthly Rewinds, unlimited video calls & custom chat themes",
    ],
    limits: {
      canSeeAllLikes: true,
      dailySwipes: -1,
      dailyUndoPasses: -1,
      weeklyAiDatePlans: -1,
      companionBookingsPerMonth: -1,
      monthlyRewinds: 5,
      incognitoAccess: true,
      customChatThemes: true,
    },
  },
] as const;

export const PAY_PER_PLAN_OPTIONS: readonly DatePlanPackConfig[] = [
  {
    id: "date_plan_29",
    title: "Single Date Plan",
    subtitle: "Unlock 1 curated AI date itinerary with stop voting (Demo)",
    priceInr: 29,
    credits: 1,
    includesVenuePerks: false,
  },
  {
    id: "date_plan_49",
    title: "Curated Date Plan + Venue Perks",
    subtitle: "Unlock 1 itinerary with partner venue perks & refinements (Demo)",
    priceInr: 49,
    credits: 1,
    includesVenuePerks: true,
  },
] as const;

export const DISABLED_DEMO_MICRO_UNLOCKS: readonly DemoMicroUnlockItem[] = [
  {
    id: "boost_29",
    title: "Profile Boost",
    subtitle: "Place your card higher in local discovery for 60 minutes (Demo — not active on web).",
    priceInr: 29,
    disabled: true,
    badge: "Demo",
  },
  {
    id: "rewind_49",
    title: "Rewind Pass",
    subtitle: "Undo past swipes and revisit missed connections (Demo — not active on web).",
    priceInr: 49,
    disabled: true,
    badge: "Demo",
  },
] as const;

export function getTierConfig(
  tierId?: SubscriptionTierId | null
): SubscriptionTierConfig {
  if (!tierId) return SUBSCRIPTION_TIERS[0];
  return (
    SUBSCRIPTION_TIERS.find((t) => t.id === tierId) ?? SUBSCRIPTION_TIERS[0]
  );
}

export function getEffectiveLimits(
  tierId?: SubscriptionTierId | null
): SubscriptionTierLimits {
  if (!tierId) return DEFAULT_UNSUBSCRIBED_LIMITS;
  return getTierConfig(tierId).limits;
}

export function getDatePlanPackConfig(
  packId: DatePlanPackId
): DatePlanPackConfig {
  return (
    PAY_PER_PLAN_OPTIONS.find((p) => p.id === packId) ?? PAY_PER_PLAN_OPTIONS[0]
  );
}
