export type SubscriptionTierId = "free" | "plus" | "premium";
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
 * Single editable source of truth for DaTe² subscription tiers and pay-per-plan
 * date itinerary purchases.
 */
export const SUBSCRIPTION_TIERS: readonly SubscriptionTierConfig[] = [
  {
    id: "free",
    name: "Free",
    priceInr: 0,
    priceLabel: "₹0",
    cadence: "Always free",
    autopay: false,
    description: "Core verified matching, chats, and icebreakers.",
    features: [
      "Verified discovery & mutual matches",
      "Standard chats, Vanish Mode & mini-games",
      "1 Undo Pass per day",
      "1 AI Date Plan per week",
    ],
    limits: {
      canSeeAllLikes: false,
      dailyUndoPasses: 1,
      weeklyAiDatePlans: 1,
      incognitoAccess: false,
      customChatThemes: false,
    },
  },
  {
    id: "plus",
    name: "Plus",
    priceInr: 50,
    priceLabel: "₹50",
    cadence: "/ month · UPI AutoPay",
    autopay: true,
    badge: "Popular",
    description: "Unlock Likes visibility and unlimited AI Date Plans.",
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
    description: "Full privacy controls, unlimited passes, and boosts.",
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

export function getTierConfig(tierId: SubscriptionTierId): SubscriptionTierConfig {
  return (
    SUBSCRIPTION_TIERS.find((t) => t.id === tierId) ?? SUBSCRIPTION_TIERS[0]
  );
}

export function getDatePlanPackConfig(
  packId: DatePlanPackId
): DatePlanPackConfig {
  return (
    PAY_PER_PLAN_OPTIONS.find((p) => p.id === packId) ?? PAY_PER_PLAN_OPTIONS[0]
  );
}
