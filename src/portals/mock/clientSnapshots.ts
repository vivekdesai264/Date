import type { PortalCity } from "@/portals/guards/PortalSessionContext";

export interface AnonymizedClientUser {
  userRef: string;
  city: Exclude<PortalCity, "ALL">;
  neighborhood: string;
  accountAgeDays: number;
  kycState: "verified" | "pending" | "flagged";
  planTier: "plus" | "premium" | "none";
  genderLabel: string;
  safetyScore: number;
}

export interface ClientMatchSnapshot {
  matchRef: string;
  city: Exclude<PortalCity, "ALL">;
  initiatorRef: string;
  peerRef: string;
  compatibilityPct: number;
  matchedAt: string;
  state: "active" | "date_planned" | "expired";
}

export interface ClientChatSummary {
  threadRef: string;
  city: Exclude<PortalCity, "ALL">;
  participantRefs: readonly [string, string];
  messageCount: number;
  vanishEnabled: boolean;
  lastActivityAt: string;
}

export interface ClientGameResultSnapshot {
  roundRef: string;
  city: Exclude<PortalCity, "ALL">;
  gameKey: "two_truths_lie" | "compatibility_trivia" | "would_you_rather";
  mode: "solo" | "match";
  agreementPct: number;
  completedAt: string;
}

export interface ClientProfileAggregate {
  totalProfiles: number;
  verifiedPct: number;
  activeSubscribersPct: number;
  topInterests: readonly { tag: string; sharePct: number }[];
  cityBreakdown: readonly { city: Exclude<PortalCity, "ALL">; activeUsers: number }[];
}

export interface OperationalTelemetrySnapshot {
  dailyActiveUsers: number;
  matchesToday: number;
  checkInsCompleted: number;
  avgNlpLatencyMs: number;
  activeBookingsCount: number;
  openSafetyAlerts: number;
}

export interface VenueSnapshot {
  venueId: string;
  name: string;
  neighborhood: string;
  city: Exclude<PortalCity, "ALL">;
  lat: number;
  lng: number;
  spendBand: "₹500–₹1,000" | "₹1,000–₹2,000" | "₹2,000–₹3,500" | "₹3,500–₹5,000";
  dietaryTags: readonly string[];
  queerFriendly: "declared" | "pending" | "verified";
  dateSafe: "declared" | "pending" | "verified";
  monthlyBookings: number;
  commissionRatePct: number;
}

export const SEEDED_CLIENT_USERS: readonly AnonymizedClientUser[] = [
  {
    userRef: "u_7f3a9c12",
    city: "Bengaluru",
    neighborhood: "Indiranagar",
    accountAgeDays: 94,
    kycState: "verified",
    planTier: "premium",
    genderLabel: "Woman",
    safetyScore: 98,
  },
  {
    userRef: "u_4b8e21a0",
    city: "Mumbai",
    neighborhood: "Bandra West",
    accountAgeDays: 42,
    kycState: "verified",
    planTier: "plus",
    genderLabel: "Man",
    safetyScore: 95,
  },
  {
    userRef: "u_9c12df08",
    city: "Bengaluru",
    neighborhood: "Koramangala",
    accountAgeDays: 19,
    kycState: "pending",
    planTier: "none",
    genderLabel: "Non-binary",
    safetyScore: 92,
  },
  {
    userRef: "u_2e70aa54",
    city: "Pune",
    neighborhood: "Koregaon Park",
    accountAgeDays: 121,
    kycState: "verified",
    planTier: "plus",
    genderLabel: "Woman",
    safetyScore: 99,
  },
  {
    userRef: "u_6d19c431",
    city: "Delhi NCR",
    neighborhood: "Hauz Khas",
    accountAgeDays: 8,
    kycState: "flagged",
    planTier: "none",
    genderLabel: "Man",
    safetyScore: 61,
  },
  {
    userRef: "u_8a44b902",
    city: "Pune",
    neighborhood: "Baner",
    accountAgeDays: 63,
    kycState: "verified",
    planTier: "premium",
    genderLabel: "Woman",
    safetyScore: 97,
  },
];

export const SEEDED_MATCHES: readonly ClientMatchSnapshot[] = [
  {
    matchRef: "m_91a40b",
    city: "Bengaluru",
    initiatorRef: "u_7f3a9c12",
    peerRef: "u_9c12df08",
    compatibilityPct: 97,
    matchedAt: "2026-11-30T14:20:00.000Z",
    state: "date_planned",
  },
  {
    matchRef: "m_32c81e",
    city: "Mumbai",
    initiatorRef: "u_4b8e21a0",
    peerRef: "u_7f3a9c12",
    compatibilityPct: 89,
    matchedAt: "2026-11-29T18:05:00.000Z",
    state: "active",
  },
  {
    matchRef: "m_54f19d",
    city: "Pune",
    initiatorRef: "u_2e70aa54",
    peerRef: "u_8a44b902",
    compatibilityPct: 93,
    matchedAt: "2026-11-28T11:40:00.000Z",
    state: "date_planned",
  },
  {
    matchRef: "m_77b02c",
    city: "Delhi NCR",
    initiatorRef: "u_6d19c431",
    peerRef: "u_4b8e21a0",
    compatibilityPct: 76,
    matchedAt: "2026-11-25T20:10:00.000Z",
    state: "expired",
  },
];

export const SEEDED_CHAT_SUMMARIES: readonly ClientChatSummary[] = [
  {
    threadRef: "thr_a10c",
    city: "Bengaluru",
    participantRefs: ["u_7f3a9c12", "u_9c12df08"],
    messageCount: 28,
    vanishEnabled: false,
    lastActivityAt: "2026-12-01T12:15:00.000Z",
  },
  {
    threadRef: "thr_b49e",
    city: "Mumbai",
    participantRefs: ["u_4b8e21a0", "u_7f3a9c12"],
    messageCount: 14,
    vanishEnabled: true,
    lastActivityAt: "2026-12-01T11:40:00.000Z",
  },
  {
    threadRef: "thr_c881",
    city: "Pune",
    participantRefs: ["u_2e70aa54", "u_8a44b902"],
    messageCount: 41,
    vanishEnabled: false,
    lastActivityAt: "2026-12-01T09:50:00.000Z",
  },
];

export const SEEDED_GAME_RESULTS: readonly ClientGameResultSnapshot[] = [
  {
    roundRef: "gm_501",
    city: "Bengaluru",
    gameKey: "would_you_rather",
    mode: "match",
    agreementPct: 80,
    completedAt: "2026-12-01T10:30:00.000Z",
  },
  {
    roundRef: "gm_502",
    city: "Pune",
    gameKey: "two_truths_lie",
    mode: "match",
    agreementPct: 67,
    completedAt: "2026-11-30T21:15:00.000Z",
  },
  {
    roundRef: "gm_503",
    city: "Mumbai",
    gameKey: "compatibility_trivia",
    mode: "solo",
    agreementPct: 100,
    completedAt: "2026-11-30T16:45:00.000Z",
  },
];

export const SEEDED_PROFILE_STATS: ClientProfileAggregate = {
  totalProfiles: 18420,
  verifiedPct: 91.4,
  activeSubscribersPct: 38.6,
  topInterests: [
    { tag: "Specialty Coffee", sharePct: 64 },
    { tag: "Indie Music & Vinyl", sharePct: 49 },
    { tag: "Art Galleries", sharePct: 41 },
    { tag: "Coastal Walks", sharePct: 36 },
  ],
  cityBreakdown: [
    { city: "Bengaluru", activeUsers: 6840 },
    { city: "Mumbai", activeUsers: 5120 },
    { city: "Delhi NCR", activeUsers: 3910 },
    { city: "Pune", activeUsers: 2550 },
  ],
};

export const SEEDED_OPERATIONAL_TELEMETRY: OperationalTelemetrySnapshot = {
  dailyActiveUsers: 4892,
  matchesToday: 612,
  checkInsCompleted: 148,
  avgNlpLatencyMs: 84,
  activeBookingsCount: 64,
  openSafetyAlerts: 2,
};

export const SEEDED_VENUES: readonly VenueSnapshot[] = [
  {
    venueId: "ven_blr_01",
    name: "Third Wave Roasters",
    neighborhood: "Indiranagar",
    city: "Bengaluru",
    lat: 12.9784,
    lng: 77.6408,
    spendBand: "₹500–₹1,000",
    dietaryTags: ["Vegan", "Gluten-Free", "Artisanal Coffee"],
    queerFriendly: "verified",
    dateSafe: "verified",
    monthlyBookings: 92,
    commissionRatePct: 12,
  },
  {
    venueId: "ven_mum_02",
    name: "Subko Craft Bakehouse",
    neighborhood: "Bandra West",
    city: "Mumbai",
    lat: 19.0596,
    lng: 72.8295,
    spendBand: "₹1,000–₹2,000",
    dietaryTags: ["Vegetarian", "Eggless", "Specialty Coffee"],
    queerFriendly: "verified",
    dateSafe: "pending",
    monthlyBookings: 74,
    commissionRatePct: 12,
  },
  {
    venueId: "ven_pun_03",
    name: "The Daily Roast Yard",
    neighborhood: "Koregaon Park",
    city: "Pune",
    lat: 18.5362,
    lng: 73.8939,
    spendBand: "₹1,000–₹2,000",
    dietaryTags: ["Vegan", "Outdoor Patio"],
    queerFriendly: "pending",
    dateSafe: "verified",
    monthlyBookings: 51,
    commissionRatePct: 10,
  },
  {
    venueId: "ven_del_04",
    name: "Blue Tokai Sanctuary",
    neighborhood: "Khan Market",
    city: "Delhi NCR",
    lat: 28.6001,
    lng: 77.227,
    spendBand: "₹2,000–₹3,500",
    dietaryTags: ["Vegetarian", "Gluten-Free"],
    queerFriendly: "verified",
    dateSafe: "verified",
    monthlyBookings: 63,
    commissionRatePct: 15,
  },
];
