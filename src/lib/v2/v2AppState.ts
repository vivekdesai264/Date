"use client";

import {
  readDate2Storage,
  writeDate2Storage,
} from "@/lib/storage/date2Storage";

export type GenderIdentity = "Male" | "Female" | "Trans" | "Others";
export type DateIntention = "Long-term" | "Short-term" | "Open to both";
export type GameId = "two-truths" | "trivia" | "would-you-rather";
export type GameMode = "solo" | "match";
export type ReportCategory = "Harassment" | "Inappropriate content" | "Other";

export interface V2ProfileItem {
  id: string;
  name: string;
  initial: string;
  age: number;
  distanceKm: number;
  distanceLabel: string;
  verifiedLabel: string;
  sharedInterest: string;
  sharedDetails: string[];
  promptQuestion: string;
  promptAnswer: string;
  intention: DateIntention;
  bio: string;
}

export interface V2ChatMessage {
  id: string;
  sender: "them" | "me";
  text: string;
  timestamp?: string;
  failed?: boolean;
}

export interface V2ChatThread {
  id: string;
  matchId: string;
  name: string;
  initial: string;
  statusLine: string;
  online: boolean;
  unreadCount: number;
  expired?: boolean;
  rematchRequested?: boolean;
  vanishMode: boolean;
  vanishExpired: boolean;
  vanishMessages: V2ChatMessage[];
  messages: V2ChatMessage[];
  draftText: string;
}

export interface V2GameQuestion {
  id: string;
  optionA: { title: string; subtitle: string };
  optionB: { title: string; subtitle: string };
  mayaPick: "A" | "B";
}

export interface V2DateStop {
  id: string;
  timeTitle: string;
  details: string;
  confirmedSubtitle: string;
  votes: number;
  votedByMe: boolean;
}

export interface V2DatePlan {
  id: string;
  title: string;
  neighborhood: string;
  budget: string;
  vibe: "Cozy" | "Outdoors" | "Lively";
  dateTime: string;
  estimatedEach: string;
  stops: V2DateStop[];
  status: "draft" | "shared" | "accepted" | "changes_requested";
  refineQuickChanges: string[];
  refineNotes: string;
  rainCheckNewTime: string;
  rainCheckNote: string;
}

export interface V2AppState {
  onboarding: {
    gender: GenderIdentity | null;
    showGenderOnProfile: boolean;
    interestedIn: GenderIdentity[];
    interests: string[];
    verified: boolean;
  };
  profile: {
    name: string;
    initial: string;
    age: number;
    location: string;
    bio: string;
    selectedPromptId: string;
    selectedPromptTitle: string;
    promptAnswer: string;
    showPromptOnProfile: boolean;
  };
  privacy: {
    discoveryPaused: boolean;
    showOnlineStatus: boolean;
    readReceipts: boolean;
    incognitoMode: boolean;
  };
  filters: {
    distanceKm: number;
    ageMin: number;
    ageMax: number;
    intention: DateIntention;
    sharedInterestsLabel: string;
  };
  discovery: {
    activeProfileIndex: number;
    likedIds: string[];
    passedIds: string[];
    lastPassedId: string | null;
    matchedProfileId: string;
    showEndState: boolean;
  };
  likes: {
    receivedIds: string[];
    sentIds: string[];
  };
  threads: V2ChatThread[];
  activeThreadId: string;
  games: {
    selectedGame: GameId;
    mode: GameMode;
    opponentName: string;
    opponentInitial: string;
    inviteSent: boolean;
    inviteCancelled: boolean;
    incomingInvitePending: boolean;
    currentQuestionIndex: number;
    userAnswers: Record<number, "A" | "B">;
    lockedQuestionIndex: number | null;
    completedScore: number;
    lastPlayedSummary: string;
  };
  planner: V2DatePlan;
  call: {
    matchName: string;
    matchInitial: string;
    muted: boolean;
    speakerOn: boolean;
    frontCamera: boolean;
    lastReportCategory: ReportCategory;
    lastReportDetails: string;
    reportSubmitted: boolean;
  };
  aiCoach: {
    messages: { id: string; sender: "me" | "coach"; title?: string; text: string }[];
    lastSuggestedReply: string;
  };
}

export const V2_STATE_KEY = "date2_v2_client_state";

export const V2_DISCOVERY_PROFILES: V2ProfileItem[] = [
  {
    id: "maya",
    name: "Maya",
    initial: "M",
    age: 24,
    distanceKm: 4,
    distanceLabel: "4 km away",
    verifiedLabel: "Face scan verified",
    sharedInterest: "coffee and live music",
    sharedDetails: ["Coffee", "Live music", "Bookshops"],
    promptQuestion: "My perfect free Sunday",
    promptAnswer: "A bakery run, a long walk, and finding a record I didn't know I needed.",
    intention: "Long-term",
    bio: "Acoustic gigs, pour-overs in Indiranagar, and indie bookstores.",
  },
  {
    id: "arjun",
    name: "Arjun",
    initial: "A",
    age: 27,
    distanceKm: 7,
    distanceLabel: "7 km away",
    verifiedLabel: "Face scan verified",
    sharedInterest: "hiking and photography",
    sharedDetails: ["Hiking", "Photography", "Coffee"],
    promptQuestion: "A topic I won't shut up about",
    promptAnswer: "35mm film cameras and hidden sunrise trails outside the city.",
    intention: "Long-term",
    bio: "Architecture nerd who always brings a film camera on weekend treks.",
  },
  {
    id: "tara",
    name: "Tara",
    initial: "T",
    age: 25,
    distanceKm: 11,
    distanceLabel: "11 km away",
    verifiedLabel: "Face scan verified",
    sharedInterest: "pottery and indie films",
    sharedDetails: ["Pottery", "Indie films", "Street food"],
    promptQuestion: "We'll get along if...",
    promptAnswer: "You order way too much street food and stay for the film credits.",
    intention: "Open to both",
    bio: "Ceramic studio regular and late-night cinema fan.",
  },
  {
    id: "neha",
    name: "Neha",
    initial: "N",
    age: 26,
    distanceKm: 5,
    distanceLabel: "Mumbai · 5 km away · 87% vibe match",
    verifiedLabel: "Face scan verified",
    sharedInterest: "matcha and coastal walks",
    sharedDetails: ["Matcha", "Art galleries", "Running", "Jazz"],
    promptQuestion: "My perfect free Sunday",
    promptAnswer: "Morning coastal run, gallery stroll in Kala Ghoda, and slow matcha.",
    intention: "Long-term",
    bio: "Product designer in Mumbai who loves coastal runs and vinyl jazz.",
  },
  {
    id: "kabir",
    name: "Kabir",
    initial: "K",
    age: 29,
    distanceKm: 8,
    distanceLabel: "Delhi · 8 km away · 79% vibe match",
    verifiedLabel: "Face scan verified",
    sharedInterest: "sourdough and trivia nights",
    sharedDetails: ["Baking", "Trivia", "Cycling", "Coffee"],
    promptQuestion: "A topic I won't shut up about",
    promptAnswer: "Sourdough hydration ratios and obscure 90s cinema trivia.",
    intention: "Open to both",
    bio: "Data storyteller in Delhi, amateur baker, and weekend cyclist.",
  },
  {
    id: "meera",
    name: "Meera",
    initial: "M",
    age: 25,
    distanceKm: 6,
    distanceLabel: "Pune · 6 km away · 92% vibe match",
    verifiedLabel: "Face scan verified",
    sharedInterest: "bookstore cafés and acoustic gigs",
    sharedDetails: ["Bookshops", "Live music", "Photography", "Travel"],
    promptQuestion: "We'll get along if...",
    promptAnswer: "You browse used bookshops for hours and love acoustic sets.",
    intention: "Long-term",
    bio: "Spatial architect in Pune hunting for hidden bookshops and chai spots.",
  },
];

export const V2_GAME_QUESTIONS: V2GameQuestion[] = [
  {
    id: "q1",
    optionA: { title: "Sunrise trek", subtitle: "Early start with quiet views" },
    optionB: { title: "Late-night diner", subtitle: "Midnight coffee and stories" },
    mayaPick: "A",
  },
  {
    id: "q2",
    optionA: { title: "Coffee and a bookstore", subtitle: "A slow morning in the city" },
    optionB: { title: "Hike and a picnic", subtitle: "An afternoon outdoors" },
    mayaPick: "A",
  },
  {
    id: "q3",
    optionA: { title: "Live acoustic gig", subtitle: "Small room, close to the stage" },
    optionB: { title: "Outdoor movie night", subtitle: "Blankets and indie films" },
    mayaPick: "B",
  },
  {
    id: "q4",
    optionA: { title: "Cook dinner together", subtitle: "Playlists and shared kitchen" },
    optionB: { title: "Street food crawl", subtitle: "Try four spots in one walk" },
    mayaPick: "B",
  },
  {
    id: "q5",
    optionA: { title: "Pottery workshop", subtitle: "Make something with your hands" },
    optionB: { title: "Botanical garden walk", subtitle: "No rush, just talking" },
    mayaPick: "A",
  },
];

export const V2_PROMPT_OPTIONS = [
  {
    id: "sunday",
    title: "My perfect free Sunday",
    category: "Everyday life",
    defaultAnswer:
      "A bakery run, a long walk, and finding a record I didn’t know I needed.",
  },
  {
    id: "topic",
    title: "A topic I won’t shut up about",
    category: "Interests",
    defaultAnswer:
      "Why independent neighborhood cafés always have the best playlists.",
  },
  {
    id: "along",
    title: "We’ll get along if…",
    category: "Values",
    defaultAnswer:
      "You appreciate good coffee, honest conversation, and spontaneous gigs.",
  },
] as const;

export const DEFAULT_V2_APP_STATE: V2AppState = {
  onboarding: {
    gender: "Female",
    showGenderOnProfile: true,
    interestedIn: ["Male", "Trans"],
    interests: ["Coffee", "Live music", "Hiking"],
    verified: true,
  },
  profile: {
    name: "Sam",
    initial: "S",
    age: 26,
    location: "Indiranagar, Bengaluru",
    bio: "Design, pour-over coffee, and live acoustic sets.",
    selectedPromptId: "sunday",
    selectedPromptTitle: "My perfect free Sunday",
    promptAnswer:
      "A bakery run, a long walk, and finding a record I didn’t know I needed.",
    showPromptOnProfile: true,
  },
  privacy: {
    discoveryPaused: false,
    showOnlineStatus: true,
    readReceipts: true,
    incognitoMode: false,
  },
  filters: {
    distanceKm: 15,
    ageMin: 23,
    ageMax: 31,
    intention: "Long-term",
    sharedInterestsLabel: "Coffee, music, and more",
  },
  discovery: {
    activeProfileIndex: 0,
    likedIds: [],
    passedIds: [],
    lastPassedId: "maya",
    matchedProfileId: "maya",
    showEndState: false,
  },
  likes: {
    receivedIds: ["maya", "arjun"],
    sentIds: ["tara"],
  },
  threads: [
    {
      id: "thread-maya",
      matchId: "maya",
      name: "Maya",
      initial: "M",
      statusLine: "Online · Coffee & live music",
      online: true,
      unreadCount: 1,
      expired: false,
      rematchRequested: false,
      vanishMode: false,
      vanishExpired: false,
      vanishMessages: [
        {
          id: "vm1",
          sender: "them",
          text: "Want to surprise them with the plan?",
        },
        {
          id: "vm2",
          sender: "me",
          text: "Yes, let’s keep it between us.",
        },
      ],
      messages: [
        {
          id: "m1",
          sender: "them",
          text: "Have you been to the café in Indiranagar?",
          timestamp: "TODAY",
        },
        {
          id: "m2",
          sender: "me",
          text: "Not yet. Want to go this weekend?",
          timestamp: "TODAY",
        },
      ],
      draftText: "",
    },
    {
      id: "thread-arjun",
      matchId: "arjun",
      name: "Arjun",
      initial: "A",
      statusLine: "7 km away · Hiking & photography",
      online: false,
      unreadCount: 0,
      expired: true,
      rematchRequested: false,
      vanishMode: false,
      vanishExpired: false,
      vanishMessages: [],
      messages: [
        {
          id: "am1",
          sender: "them",
          text: "Still down for that sunrise trail sometime?",
          timestamp: "3d ago",
        },
      ],
      draftText: "",
    },
  ],
  activeThreadId: "thread-maya",
  games: {
    selectedGame: "would-you-rather",
    mode: "match",
    opponentName: "Maya",
    opponentInitial: "M",
    inviteSent: false,
    inviteCancelled: false,
    incomingInvitePending: true,
    currentQuestionIndex: 1, // 0-based (1 = 2 of 5 per PDF p25)
    userAnswers: { 0: "A", 1: "A" },
    lockedQuestionIndex: 1,
    completedScore: 4,
    lastPlayedSummary: "You agreed on 4 of 5 answers.",
  },
  planner: {
    id: "plan-coffee-gig",
    title: "Coffee, then a gig",
    neighborhood: "Indiranagar, Bengaluru",
    budget: "₹500–₹1,000",
    vibe: "Cozy",
    dateTime: "Saturday · 5:30 PM",
    estimatedEach: "₹800",
    stops: [
      {
        id: "stop-1",
        timeTitle: "5:30 PM · Coffee",
        details: "Quiet café · Estimated ₹350 per person",
        confirmedSubtitle: "Meet at the café",
        votes: 1,
        votedByMe: true,
      },
      {
        id: "stop-2",
        timeTitle: "7:00 PM · Live music",
        details: "Look for a small acoustic gig nearby.",
        confirmedSubtitle: "Check venue listings",
        votes: 0,
        votedByMe: false,
      },
    ],
    status: "shared",
    refineQuickChanges: ["Lower budget"],
    refineNotes: "Keep the café and swap the music stop for something quieter.",
    rainCheckNewTime: "Sunday · 4:00 PM",
    rainCheckNote: "",
  },
  call: {
    matchName: "Maya",
    matchInitial: "M",
    muted: false,
    speakerOn: false,
    frontCamera: true,
    lastReportCategory: "Harassment",
    lastReportDetails: "",
    reportSubmitted: false,
  },
  aiCoach: {
    messages: [
      {
        id: "c1",
        sender: "me",
        text: "How can I suggest a low-key first date?",
      },
      {
        id: "c2",
        sender: "coach",
        title: "Try a short, specific invite",
        text: "“Want to grab coffee in Indiranagar on Saturday around 5:30?”",
      },
    ],
    lastSuggestedReply:
      "Want to grab coffee in Indiranagar on Saturday around 5:30?",
  },
};

function getSessionOverrides(): Partial<V2AppState["profile"]> & Partial<V2AppState["onboarding"]> {
  if (typeof window === "undefined") return {};
  const result: Partial<V2AppState["profile"]> & Partial<V2AppState["onboarding"]> = {};
  try {
    const rawSession = window.localStorage.getItem("date2_v1_session");
    if (rawSession) {
      const user = JSON.parse(rawSession) as { id?: string; username?: string };
      if (user?.username?.trim()) {
        const clean = user.username.trim();
        result.name = clean;
        result.initial = clean.charAt(0).toUpperCase();
      }
      if (user?.id) {
        const spectrumRaw = window.localStorage.getItem(
          `date2_v1_spectrum_${user.id}`
        );
        if (spectrumRaw) {
          const spectrum = JSON.parse(spectrumRaw) as {
            firstName?: string;
            shortBio?: string;
          };
          if (spectrum?.firstName?.trim()) {
            result.name = spectrum.firstName.trim();
            result.initial = spectrum.firstName.trim().charAt(0).toUpperCase();
          }
          if (spectrum?.shortBio?.trim()) {
            result.bio = spectrum.shortBio.trim();
          }
        }
      }
    }
    const rawGender = window.sessionStorage.getItem("onboarding_gender");
    if (rawGender) {
      const g = JSON.parse(rawGender) as {
        value?: GenderIdentity;
        showOnProfile?: boolean;
      };
      if (g.value) result.gender = g.value;
      if (typeof g.showOnProfile === "boolean") {
        result.showGenderOnProfile = g.showOnProfile;
      }
    }
    const rawPref = window.sessionStorage.getItem("onboarding_preference");
    if (rawPref) {
      const arr = JSON.parse(rawPref) as GenderIdentity[];
      if (Array.isArray(arr) && arr.length > 0) result.interestedIn = arr;
    }
    const rawInterests = window.sessionStorage.getItem("onboarding_interests");
    if (rawInterests) {
      const arr = JSON.parse(rawInterests) as string[];
      if (Array.isArray(arr) && arr.length > 0) result.interests = arr;
    }
  } catch {
    // ignore storage errors
  }
  return result;
}

export function readV2State(): V2AppState {
  const stored = readDate2Storage<Partial<V2AppState> | null>(
    V2_STATE_KEY,
    null
  );
  const overrides = getSessionOverrides();
  const base = DEFAULT_V2_APP_STATE;

  return {
    ...base,
    ...stored,
    onboarding: {
      ...base.onboarding,
      ...(stored?.onboarding ?? {}),
      ...(overrides.gender ? { gender: overrides.gender } : {}),
      ...(typeof overrides.showGenderOnProfile === "boolean"
        ? { showGenderOnProfile: overrides.showGenderOnProfile }
        : {}),
      ...(overrides.interestedIn ? { interestedIn: overrides.interestedIn } : {}),
      ...(overrides.interests ? { interests: overrides.interests } : {}),
    },
    profile: {
      ...base.profile,
      ...(stored?.profile ?? {}),
      ...(overrides.name && !stored?.profile?.name
        ? { name: overrides.name, initial: overrides.initial }
        : {}),
      ...(overrides.bio && !stored?.profile?.bio ? { bio: overrides.bio } : {}),
    },
    privacy: {
      ...base.privacy,
      ...(stored?.privacy ?? {}),
    },
    filters: {
      ...base.filters,
      ...(stored?.filters ?? {}),
    },
    discovery: {
      ...base.discovery,
      ...(stored?.discovery ?? {}),
    },
    likes: {
      ...base.likes,
      ...(stored?.likes ?? {}),
    },
    threads: stored?.threads?.length ? stored.threads : base.threads,
    games: {
      ...base.games,
      ...(stored?.games ?? {}),
    },
    planner: {
      ...base.planner,
      ...(stored?.planner ?? {}),
      stops: stored?.planner?.stops?.length
        ? stored.planner.stops
        : base.planner.stops,
    },
    call: {
      ...base.call,
      ...(stored?.call ?? {}),
    },
    aiCoach: {
      ...base.aiCoach,
      ...(stored?.aiCoach ?? {}),
      messages: stored?.aiCoach?.messages?.length
        ? stored.aiCoach.messages
        : base.aiCoach.messages,
    },
  };
}

export function writeV2State(state: V2AppState): void {
  writeDate2Storage(V2_STATE_KEY, state);
}
