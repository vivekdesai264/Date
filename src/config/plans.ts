export type SubscriptionTierId = "plus" | "premium";
export type DatePlanPackId = "date_plan_29" | "date_plan_49";
export type CheckoutTargetId = SubscriptionTierId | DatePlanPackId;

export interface SubscriptionTierLimits {
  canSeeAllLikes: boolean;
  /** -1 means unlimited */
  dailyUndoPasses: number;
  /** -1 means unlimited */
  weeklyAiDatePlans: number;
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
<<<<<<< HEAD
 * Baseline feature limits when no paid subscription tier is selected yet.
 */
export const DEFAULT_UNSUBSCRIBED_LIMITS: SubscriptionTierLimits = {
  canSeeAllLikes: false,
  dailyUndoPasses: 1,
  weeklyAiDatePlans: 1,
=======
 * Gated defaults applied when no paid plan is selected in UI preview state.
 */
export const DEFAULT_NO_PLAN_LIMITS: SubscriptionTierLimits = {
  canSeeAllLikes: false,
  dailyUndoPasses: 0,
  weeklyAiDatePlans: 0,
>>>>>>> 7a441d45edf374380577ab6c3b0d56dea0f552a1
  incognitoAccess: false,
  customChatThemes: false,
};

/**
<<<<<<< HEAD
 * Paid-only Date² subscription tiers and pay-per-plan date itinerary passes.
=======
 * Single editable source of truth for DaTe² paid subscription tiers and
 * pay-per-plan date itinerary passes.
>>>>>>> 7a441d45edf374380577ab6c3b0d56dea0f552a1
 */
export const SUBSCRIPTION_TIERS: readonly SubscriptionTierConfig[] = [
  {
    id: "plus",
    name: "Plus",
    priceInr: 50,
    priceLabel: "₹50",
    cadence: "/ month · UPI AutoPay",
    autopay: true,
    badge: "Popular",
    description: "Unlock Likes visibility, more undo passes, and unlimited AI Date Plans.",
    features: [
      "See everyone who liked your profile",
      "Unlimited AI Date Planner itineraries",
      "5 Undo Passes per day",
      "Priority First Move icebreakers",
    ],
    limits: {
      canSeeAllLikes: true,
      dailyUndoPasses: 5,
      weeklyAiDatePlans: -1,
      incognitoAccess: false,
      customChatThemes: false,
    },
  },
  {
    id: "premium",
    name: "Premium",
    priceInr: 100,
    priceLabel: "₹100",
    cadence: "/ month · UPI AutoPay",
    autopay: true,
    badge: "Best Value",
    description: "Full privacy shields, unlimited passes, boosts, and custom chat themes.",
    features: [
      "Everything in Plus",
      "Unlimited Undo Passes + Incognito Shield",
      "2x weekly Spotlight Boosts",
      "Custom chat themes & wallpapers",
    ],
    limits: {
      canSeeAllLikes: true,
      dailyUndoPasses: -1,
      weeklyAiDatePlans: -1,
      incognitoAccess: true,
      customChatThemes: true,
    },
  },
] as const;

export const PAY_PER_PLAN_OPTIONS: readonly DatePlanPackConfig[] = [
  {
    id: "date_plan_29",
    title: "Single Date Plan",
    subtitle: "Unlock 1 curated AI date itinerary with stop voting",
    priceInr: 29,
    credits: 1,
    includesVenuePerks: false,
  },
  {
    id: "date_plan_49",
    title: "Curated Date Plan + Venue Perks",
    subtitle: "Unlock 1 itinerary with partner venue perks & refinements",
    priceInr: 49,
    credits: 1,
    includesVenuePerks: true,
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

<<<<<<< HEAD
export function getEffectiveLimits(
  tierId?: SubscriptionTierId | null
): SubscriptionTierLimits {
  if (!tierId) return DEFAULT_UNSUBSCRIBED_LIMITS;
=======
export function getTierLimits(
  tierId: SubscriptionTierId | null | undefined
): SubscriptionTierLimits {
  if (!tierId) return DEFAULT_NO_PLAN_LIMITS;
>>>>>>> 7a441d45edf374380577ab6c3b0d56dea0f552a1
  return getTierConfig(tierId).limits;
}

export function getDatePlanPackConfig(
  packId: DatePlanPackId
): DatePlanPackConfig {
  return (
    PAY_PER_PLAN_OPTIONS.find((p) => p.id === packId) ?? PAY_PER_PLAN_OPTIONS[0]
  );
}
