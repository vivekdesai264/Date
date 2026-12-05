"use client";

import {
  readDate2Storage,
  writeDate2Storage,
} from "@/lib/storage/date2Storage";

export type CoreProfile = {
  id: string;
  name: string;
  age: number;
  location: string;
  distanceLabel: string;
  verified: boolean;
  headline: string;
  bio: string;
  promptQuestion: string;
  promptAnswer: string;
  image: string;
  commonGround: string[];
  basics: {
    intent: string;
    lifestyle: string;
    height: string;
    work: string;
  };
};

export type LikeRecord = {
  id: string;
  profileId: string;
  name: string;
  age: number;
  location: string;
  image: string;
  note?: string;
  timestamp: string;
  matched: boolean;
};

export type ChatMessage = {
  id: string;
  sender: "me" | "them";
  text: string;
  timestamp: string;
};

export type ChatThread = {
  id: string;
  profileId: string;
  name: string;
  age: number;
  image: string;
  verified: boolean;
  online: boolean;
  lastActive: string;
  unreadCount: number;
  isNewConnection?: boolean;
  commonGroundNote?: string;
  messages: ChatMessage[];
};

export type AppSettingsState = {
  discoveryPaused: boolean;
  showOnlineStatus: boolean;
  readReceipts: boolean;
  pushDailyConnection: boolean;
  pushNewMessages: boolean;
  pushLikes: boolean;
  emailDigest: boolean;
  incognitoMode: boolean;
};

export type DiscoveryPreferencesState = {
  interestedIn: "Everyone" | "Women" | "Men" | "Non-binary";
  ageMin: number;
  ageMax: number;
  maxDistanceKm: number;
  verifiedOnly: boolean;
  relationshipIntent: "A relationship" | "Open to see" | "Short-term" | "Friends first";
  locationLabel: string;
  showMeOnDate2: boolean;
  selectedInterests: string[];
};

export type CoreAppState = {
  dailyConnectionIndex: number;
  likedProfileIds: string[];
  passedProfileIds: string[];
  receivedLikes: LikeRecord[];
  sentLikes: LikeRecord[];
  threads: ChatThread[];
  activeInterestCategory: string;
  settings: AppSettingsState;
  preferences: DiscoveryPreferencesState;
};

const CORE_APP_STORAGE_KEY = "date2_core_app_state_v2";

export const CURRENT_USER_SUMMARY = {
  name: "Maya",
  age: 28,
  handle: "@maya.rose",
  location: "Lisbon, Portugal",
  verified: true,
  completionPercent: 80,
  bio: "Product designer who loves slow Sunday mornings, film photography, and finding the best pour-over in town.",
  interests: ["Coffee", "Outdoors", "Slow Sundays", "Book people"],
  avatar: "/images/face-check-guide.jpg",
};

export const COMMON_GROUND_TAGS = [
  "Food lovers",
  "Live music",
  "Book people",
  "Art & culture",
  "Travel",
  "Dog people",
] as const;

export const CORE_PROFILES: CoreProfile[] = [
  {
    id: "alex",
    name: "Alex",
    age: 29,
    location: "Lisbon",
    distanceLabel: "3 km away",
    verified: true,
    headline: "Architect",
    bio: "Collector of good coffee spots, coastal walks, and stories worth staying up for.",
    promptQuestion: "YOU BOTH LOVE SLOW SUNDAYS",
    promptAnswer: "A good coffee, a long walk, and no plans.",
    image: "/images/welcome-couple.jpg",
    commonGround: ["Coffee", "Outdoors", "Slow Sundays"],
    basics: {
      intent: "Looking for a long-term relationship",
      lifestyle: "Active · Social drinker",
      height: "5'11\"",
      work: "Architect",
    },
  },
  {
    id: "sam",
    name: "Sam",
    age: 30,
    location: "Lisbon",
    distanceLabel: "4 km away",
    verified: true,
    headline: "Editorial photographer",
    bio: "Coffee & long walks. Always down to explore a new neighbourhood cafe or coastal trail.",
    promptQuestion: "YOU BOTH LOVE COFFEE & WALKS",
    promptAnswer: "A quiet morning espresso before the city wakes up.",
    image: "/images/face-check-guide.jpg",
    commonGround: ["Coffee", "Outdoors", "Live music"],
    basics: {
      intent: "Looking for a long-term relationship",
      lifestyle: "Vegetarian · Non-smoker",
      height: "5'9\"",
      work: "Photographer",
    },
  },
  {
    id: "jamie",
    name: "Jamie",
    age: 28,
    location: "Lisbon",
    distanceLabel: "6 km away",
    verified: true,
    headline: "Bookshop buyer",
    bio: "Art & weekend trips. Tell me the last book that kept you up past midnight.",
    promptQuestion: "YOU BOTH LOVE BOOKSHOPS",
    promptAnswer: "Getting lost in independent bookshops on rainy afternoons.",
    image: "/images/welcome-couple.jpg",
    commonGround: ["Art & culture", "Book people", "Travel"],
    basics: {
      intent: "Open to see",
      lifestyle: "Outdoorsy · Coffee lover",
      height: "5'8\"",
      work: "Book Buyer",
    },
  },
];

export const DEFAULT_CORE_APP_STATE: CoreAppState = {
  dailyConnectionIndex: 0,
  likedProfileIds: [],
  passedProfileIds: [],
  activeInterestCategory: "All",
  receivedLikes: [
    {
      id: "like-rec-1",
      profileId: "sam",
      name: "Sam",
      age: 30,
      location: "4 km away",
      image: "/images/face-check-guide.jpg",
      note: "Coffee & long walks",
      timestamp: "2h ago",
      matched: false,
    },
    {
      id: "like-rec-2",
      profileId: "jamie",
      name: "Jamie",
      age: 28,
      location: "6 km away",
      image: "/images/welcome-couple.jpg",
      note: "Art & weekend trips",
      timestamp: "Yesterday",
      matched: false,
    },
  ],
  sentLikes: [
    {
      id: "like-sent-1",
      profileId: "alex",
      name: "Alex",
      age: 29,
      location: "3 km away",
      image: "/images/welcome-couple.jpg",
      note: "Coffee & coastal walks",
      timestamp: "1d ago",
      matched: true,
    },
    {
      id: "like-sent-2",
      profileId: "sam",
      name: "Sam",
      age: 30,
      location: "4 km away",
      image: "/images/face-check-guide.jpg",
      note: "Coffee & long walks",
      timestamp: "2d ago",
      matched: false,
    },
    {
      id: "like-sent-3",
      profileId: "jamie",
      name: "Jamie",
      age: 28,
      location: "6 km away",
      image: "/images/welcome-couple.jpg",
      note: "Art & weekend trips",
      timestamp: "3d ago",
      matched: false,
    },
    {
      id: "like-sent-4",
      profileId: "alex",
      name: "Alex",
      age: 29,
      location: "3 km away",
      image: "/images/welcome-couple.jpg",
      timestamp: "5d ago",
      matched: false,
    },
    {
      id: "like-sent-5",
      profileId: "sam",
      name: "Sam",
      age: 30,
      location: "4 km away",
      image: "/images/face-check-guide.jpg",
      timestamp: "1w ago",
      matched: false,
    },
  ],
  threads: [
    {
      id: "thread-alex",
      profileId: "alex",
      name: "Alex",
      age: 29,
      image: "/images/welcome-couple.jpg",
      verified: true,
      online: true,
      lastActive: "You matched today",
      unreadCount: 1,
      isNewConnection: true,
      commonGroundNote: "You both love coffee & the outdoors.",
      messages: [
        {
          id: "m-1",
          sender: "them",
          text: "Hey Maya! Your ideal Sunday sounds a lot like mine. Any favourite coffee spots?",
          timestamp: "9:41 AM",
        },
        {
          id: "m-2",
          sender: "me",
          text: "Absolutely. There's a little place in Príncipe Real I keep going back to ☕",
          timestamp: "9:43 AM",
        },
        {
          id: "m-3",
          sender: "them",
          text: "That sounds like my perfect Sunday. Coffee and a walk this weekend?",
          timestamp: "2m",
        },
      ],
    },
    {
      id: "thread-sam",
      profileId: "sam",
      name: "Sam",
      age: 30,
      image: "/images/face-check-guide.jpg",
      verified: true,
      online: false,
      lastActive: "1h",
      unreadCount: 1,
      isNewConnection: true,
      commonGroundNote: "You both love coffee & long walks.",
      messages: [
        {
          id: "m-4",
          sender: "them",
          text: "Have you tried the place on Rua Nova?",
          timestamp: "1h",
        },
      ],
    },
    {
      id: "thread-jamie",
      profileId: "jamie",
      name: "Jamie",
      age: 28,
      image: "/images/welcome-couple.jpg",
      verified: true,
      online: false,
      lastActive: "Yesterday",
      unreadCount: 0,
      isNewConnection: true,
      commonGroundNote: "You both love art & bookshops.",
      messages: [
        {
          id: "m-6",
          sender: "them",
          text: "You had me at bookshop hopping.",
          timestamp: "Yesterday",
        },
      ],
    },
  ],
  settings: {
    discoveryPaused: false,
    showOnlineStatus: true,
    readReceipts: true,
    pushDailyConnection: true,
    pushNewMessages: true,
    pushLikes: true,
    emailDigest: false,
    incognitoMode: false,
  },
  preferences: {
    interestedIn: "Men",
    ageMin: 25,
    ageMax: 35,
    maxDistanceKm: 25,
    verifiedOnly: true,
    relationshipIntent: "A relationship",
    locationLabel: "Lisbon, Portugal",
    showMeOnDate2: true,
    selectedInterests: [
      "Food lovers",
      "Live music",
      "Book people",
      "Art & culture",
    ],
  },
};

export function readCoreAppState(): CoreAppState {
  const parsed = readDate2Storage<Partial<CoreAppState> | null>(
    CORE_APP_STORAGE_KEY,
    null
  );
  if (!parsed) return DEFAULT_CORE_APP_STATE;
  return {
    ...DEFAULT_CORE_APP_STATE,
    ...parsed,
    settings: {
      ...DEFAULT_CORE_APP_STATE.settings,
      ...(parsed.settings ?? {}),
    },
    preferences: {
      ...DEFAULT_CORE_APP_STATE.preferences,
      ...(parsed.preferences ?? {}),
    },
  };
}

export function writeCoreAppState(state: CoreAppState): void {
  writeDate2Storage(CORE_APP_STORAGE_KEY, state);
}
