import {
  getScopedDate2Key,
  readDate2Storage,
  writeDate2Storage,
} from "@/lib/storage/date2Storage";
import type { ChatConversation } from "@/services/chat/types";
import type { CandidateProfile } from "@/services/home/types";

export type DateIntentionOption = "Long-term" | "Short-term" | "Open to both";

export interface DiscoveryPreferencesV2 {
  distanceKm: number;
  ageMin: number;
  ageMax: number;
  dateIntention: DateIntentionOption;
  sharedInterests: string[];
}

export interface ProfilePromptV2 {
  promptId: string;
  question: string;
  category: string;
  answer: string;
  showOnProfile: boolean;
}

export interface DatePlanStopV2 {
  id: string;
  order: number;
  time: string;
  title: string;
  subtitle: string;
  estimatedPerPerson: number;
  votes: string[];
}

export interface DatePlanRecordV2 {
  id: string;
  conversationId: string;
  partnerName: string;
  title: string;
  neighborhood: string;
  budgetLabel: string;
  vibe: "Cozy" | "Outdoors" | "Lively";
  dateTimeLabel: string;
  dietaryTags?: string[];
  estimatedTotalEach: number;
  stops: DatePlanStopV2[];
  status: "draft" | "awaiting_partner" | "accepted" | "rain_check_sent";
  rainCheckTime?: string;
  rainCheckNote?: string;
  updatedAt: string;
}

export interface WouldYouRatherQuestionV2 {
  id: string;
  prompt: string;
  optionA: { id: "A"; title: string; subtitle: string };
  optionB: { id: "B"; title: string; subtitle: string };
  partnerPick: "A" | "B";
}

export interface GameRoundSummaryV2 {
  id: string;
  gameId:
    | "would_you_rather"
    | "this_or_that"
    | "two_truths_lie"
    | "compatibility_trivia";
  gameTitle: string;
  partnerId: string;
  partnerName: string;
  mode: "solo" | "match";
  score: number;
  total: number;
  summaryText: string;
  items: {
    question: string;
    yourPick: string;
    partnerPick: string;
    matched: boolean;
  }[];
  completedAt: string;
}

export interface IncomingLikeProfileV2 {
  id: string;
  name: string;
  age: number;
  location: string;
  distanceKm: number;
  verified: boolean;
  sharedInterests: string[];
  icebreaker: string;
  photoUrl?: string;
  likedAtLabel: string;
  initial: string;
}

export type SafetyReportReasonV2 =
  | "Harassment"
  | "Inappropriate content"
  | "Spam or scam"
  | "Fake profile"
  | "Safety concern"
  | "Other";

export interface SafetyReportV2 {
  id: string;
  partnerId?: string;
  partnerName: string;
  conversationId?: string;
  category: SafetyReportReasonV2;
  details: string;
  createdAt: string;
}

export interface ExpiredConversationV2 {
  id: string;
  partnerId: string;
  partnerName: string;
  initial: string;
  sharedInterest: string;
  expiredLabel: string;
  rematchRequested: boolean;
}

export const PROMPT_CATALOG_V2 = [
  {
    id: "perfect-sunday",
    question: "My perfect free Sunday",
    category: "Everyday life",
    placeholder:
      "A bakery run, a long walk, and finding a record I didn’t know I needed.",
  },
  {
    id: "topic-nonstop",
    question: "A topic I won’t shut up about",
    category: "Interests",
    placeholder:
      "Why tiny acoustic venues always beat stadium concerts.",
  },
  {
    id: "get-along-if",
    question: "We’ll get along if…",
    category: "Values",
    placeholder:
      "You appreciate slow coffee mornings, honest conversation, and spontaneous walks.",
  },
] as const;

export const THIS_OR_THAT_QUESTIONS_V2: WouldYouRatherQuestionV2[] = [
  {
    id: "tot-1",
    prompt: "Coffee order on a first meetup?",
    optionA: {
      id: "A",
      title: "Iced pour-over",
      subtitle: "Single-origin, slow sips",
    },
    optionB: {
      id: "B",
      title: "Masala chai",
      subtitle: "Warm, spiced, classic",
    },
    partnerPick: "A",
  },
  {
    id: "tot-2",
    prompt: "Friday night energy?",
    optionA: {
      id: "A",
      title: "Indie bookstore & gelato",
      subtitle: "Unhurried browsing",
    },
    optionB: {
      id: "B",
      title: "Live comedy & street food",
      subtitle: "Laughs and late bites",
    },
    partnerPick: "B",
  },
  {
    id: "tot-3",
    prompt: "Travel style?",
    optionA: {
      id: "A",
      title: "Spontaneous road trip",
      subtitle: "Playlist & detours",
    },
    optionB: {
      id: "B",
      title: "Curated boutique itinerary",
      subtitle: "Every hidden café mapped",
    },
    partnerPick: "A",
  },
];

export const WOULD_YOU_RATHER_QUESTIONS_V2: WouldYouRatherQuestionV2[] = [
  {
    id: "wyr-1",
    prompt: "Pick your Saturday morning.",
    optionA: {
      id: "A",
      title: "Filter coffee & vinyl browsing",
      subtitle: "Slow start in a quiet corner",
    },
    optionB: {
      id: "B",
      title: "Sunrise walk & street breakfast",
      subtitle: "Fresh air and local flavours",
    },
    partnerPick: "A",
  },
  {
    id: "wyr-2",
    prompt: "Pick your plot twist.",
    optionA: {
      id: "A",
      title: "Coffee and a bookstore",
      subtitle: "A slow morning in the city",
    },
    optionB: {
      id: "B",
      title: "Hike and a picnic",
      subtitle: "An afternoon outdoors",
    },
    partnerPick: "A",
  },
  {
    id: "wyr-3",
    prompt: "Pick your evening plan.",
    optionA: {
      id: "A",
      title: "Live acoustic gig",
      subtitle: "Intimate 40-seat indie room",
    },
    optionB: {
      id: "B",
      title: "Rooftop movie night",
      subtitle: "Classic film under string lights",
    },
    partnerPick: "B",
  },
  {
    id: "wyr-4",
    prompt: "Pick your weekend detour.",
    optionA: {
      id: "A",
      title: "Pottery studio trial",
      subtitle: "Hands-on and slightly messy",
    },
    optionB: {
      id: "B",
      title: "Board-game café showdown",
      subtitle: "Two hours of friendly rivalry",
    },
    partnerPick: "A",
  },
  {
    id: "wyr-5",
    prompt: "Pick your ideal third date.",
    optionA: {
      id: "A",
      title: "Cook dinner together",
      subtitle: "Playlist on, phones away",
    },
    optionB: {
      id: "B",
      title: "Short road trip for dessert",
      subtitle: "Late-night drive & good music",
    },
    partnerPick: "A",
  },
];

export const DEFAULT_DISCOVERY_PREFERENCES_V2: DiscoveryPreferencesV2 = {
  distanceKm: 15,
  ageMin: 23,
  ageMax: 31,
  dateIntention: "Long-term",
  sharedInterests: ["Coffee", "Live music"],
};

export const DEFAULT_PROFILE_PROMPT_V2: ProfilePromptV2 = {
  promptId: "perfect-sunday",
  question: "My perfect free Sunday",
  category: "Everyday life",
  answer:
    "A bakery run, a long walk, and finding a record I didn’t know I needed.",
  showOnProfile: true,
};

export const DEFAULT_INCOMING_LIKES_V2: IncomingLikeProfileV2[] = [
  {
    id: "like-maya",
    name: "Maya",
    age: 25,
    location: "Indiranagar, Bengaluru",
    distanceKm: 1.5,
    verified: true,
    sharedInterests: ["Coffee", "Live music"],
    icebreaker: "Found any good live gigs lately?",
    photoUrl:
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=80",
    likedAtLabel: "Liked you 18m ago",
    initial: "M",
  },
  {
    id: "like-ananya",
    name: "Ananya",
    age: 24,
    location: "Indiranagar, Bengaluru",
    distanceKm: 2.1,
    verified: true,
    sharedInterests: ["Coffee", "Art", "Photography"],
    icebreaker: "Best filter coffee spot near 12th Main?",
    photoUrl:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80",
    likedAtLabel: "Liked you 2h ago",
    initial: "A",
  },
  {
    id: "like-kabir",
    name: "Kabir",
    age: 28,
    location: "Koramangala, Bengaluru",
    distanceKm: 4.8,
    verified: true,
    sharedInterests: ["Hiking", "Baking", "Coffee"],
    icebreaker: "Sourdough toast + pour over this weekend?",
    photoUrl:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=80",
    likedAtLabel: "Liked you yesterday",
    initial: "K",
  },
];

export const DEFAULT_EXPIRED_CONVERSATIONS_V2: ExpiredConversationV2[] = [
  {
    id: "exp-1",
    partnerId: "cand-expired-1",
    partnerName: "Maya",
    initial: "M",
    sharedInterest: "Coffee & live music",
    expiredLabel: "Expired 2 days ago",
    rematchRequested: false,
  },
];

const V2_KEYS = {
  discoveryPrefs: "date2_v2_discovery_prefs",
  discoveryPaused: "date2_v2_discovery_paused",
  lastPassed: "date2_v2_last_passed",
  profilePrompt: "date2_v2_profile_prompt",
  datePlans: "date2_v2_date_plans",
  gameSummaries: "date2_v2_game_summaries",
  incomingLikes: "date2_v2_incoming_likes",
  expiredConversations: "date2_v2_expired_conversations",
  safetyReports: "date2_v2_safety_reports",
  pendingDraft: "date2_v2_pending_draft",
  activeIncomingGameInvite: "date2_v2_incoming_game_invite",
  activeOutgoingGameInvite: "date2_v2_outgoing_game_invite",
} as const;

export function readDiscoveryPreferencesV2(): DiscoveryPreferencesV2 {
  return readDate2Storage<DiscoveryPreferencesV2>(
    V2_KEYS.discoveryPrefs,
    DEFAULT_DISCOVERY_PREFERENCES_V2
  );
}

export function writeDiscoveryPreferencesV2(prefs: DiscoveryPreferencesV2): void {
  writeDate2Storage(V2_KEYS.discoveryPrefs, prefs);
}

export const DISCOVERY_PAUSED_STORAGE_KEY = "date2_discovery_paused";
export const DISCOVERY_STATUS_EVENT = "date2:discovery-status-updated";

export function readDiscoveryPausedV2(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const primary = window.localStorage.getItem(DISCOVERY_PAUSED_STORAGE_KEY);
    if (primary !== null) {
      return JSON.parse(primary) === true;
    }
  } catch {
    // Fallback to legacy V2 key
  }
  return readDate2Storage<boolean>(V2_KEYS.discoveryPaused, false);
}

export function writeDiscoveryPausedV2(paused: boolean): void {
  writeDate2Storage(DISCOVERY_PAUSED_STORAGE_KEY, paused);
  writeDate2Storage(V2_KEYS.discoveryPaused, paused);

  if (typeof window !== "undefined") {
    try {
      const rawV2State = window.localStorage.getItem("date2_v2_client_state");
      if (rawV2State) {
        const parsed = JSON.parse(rawV2State) as {
          privacy?: Record<string, unknown>;
        };
        if (parsed && typeof parsed === "object") {
          const next = {
            ...parsed,
            privacy: {
              ...(parsed.privacy ?? {}),
              discoveryPaused: paused,
            },
          };
          window.localStorage.setItem(
            "date2_v2_client_state",
            JSON.stringify(next)
          );
        }
      }
    } catch {
      // Ignore secondary state sync errors
    }
    window.dispatchEvent(new Event(DISCOVERY_STATUS_EVENT));
  }
}

export function readLastPassedCandidateV2(): CandidateProfile | null {
  return readDate2Storage<CandidateProfile | null>(V2_KEYS.lastPassed, null);
}

export function writeLastPassedCandidateV2(
  candidate: CandidateProfile | null
): void {
  writeDate2Storage(V2_KEYS.lastPassed, candidate);
}

export function readProfilePromptV2(): ProfilePromptV2 {
  return readDate2Storage<ProfilePromptV2>(
    V2_KEYS.profilePrompt,
    DEFAULT_PROFILE_PROMPT_V2
  );
}

export function writeProfilePromptV2(prompt: ProfilePromptV2): void {
  writeDate2Storage(V2_KEYS.profilePrompt, prompt);
}

export function readDatePlansV2(): Record<string, DatePlanRecordV2> {
  return readDate2Storage<Record<string, DatePlanRecordV2>>(
    V2_KEYS.datePlans,
    {}
  );
}

export function writeDatePlanV2(plan: DatePlanRecordV2): void {
  const existing = readDatePlansV2();
  writeDate2Storage(V2_KEYS.datePlans, {
    ...existing,
    [plan.conversationId]: plan,
  });
  if (plan.status === "accepted") {
    ensureVoucherForConfirmedPlanV2(plan);
  }
}

export function readGameSummariesV2(): GameRoundSummaryV2[] {
  const saved = readDate2Storage<GameRoundSummaryV2[] | null>(
    V2_KEYS.gameSummaries,
    null
  );
  if (saved && saved.length > 0) return saved;
  return [
    {
      id: "round-seed-1",
      gameId: "would_you_rather",
      gameTitle: "Would You Rather?",
      partnerId: "match-maya",
      partnerName: "Maya",
      mode: "match",
      score: 4,
      total: 5,
      summaryText: "You agreed on 4 of 5 answers.",
      items: [
        {
          question: "Coffee and a bookstore or Hike and a picnic?",
          yourPick: "Coffee and a bookstore",
          partnerPick: "Coffee and a bookstore",
          matched: true,
        },
        {
          question: "Live music or movie night?",
          yourPick: "Live music",
          partnerPick: "Movie night",
          matched: false,
        },
        {
          question: "Filter coffee & vinyl or Sunrise walk?",
          yourPick: "Filter coffee & vinyl",
          partnerPick: "Filter coffee & vinyl",
          matched: true,
        },
        {
          question: "Pottery studio or Board-game café?",
          yourPick: "Pottery studio",
          partnerPick: "Pottery studio",
          matched: true,
        },
        {
          question: "Cook dinner together or Short road trip?",
          yourPick: "Cook dinner together",
          partnerPick: "Cook dinner together",
          matched: true,
        },
      ],
      completedAt: new Date(Date.now() - 3600_000).toISOString(),
    },
  ];
}

export function addGameSummaryV2(summary: GameRoundSummaryV2): void {
  const current = readGameSummariesV2();
  writeDate2Storage(V2_KEYS.gameSummaries, [summary, ...current.slice(0, 9)]);
}

export function readIncomingLikesV2(): IncomingLikeProfileV2[] {
  return readDate2Storage<IncomingLikeProfileV2[]>(
    V2_KEYS.incomingLikes,
    DEFAULT_INCOMING_LIKES_V2
  );
}

export function writeIncomingLikesV2(items: IncomingLikeProfileV2[]): void {
  writeDate2Storage(V2_KEYS.incomingLikes, items);
}

export function readExpiredConversationsV2(): ExpiredConversationV2[] {
  return readDate2Storage<ExpiredConversationV2[]>(
    V2_KEYS.expiredConversations,
    DEFAULT_EXPIRED_CONVERSATIONS_V2
  );
}

export function writeExpiredConversationsV2(
  items: ExpiredConversationV2[]
): void {
  writeDate2Storage(V2_KEYS.expiredConversations, items);
}

export function readSafetyReportsV2(): SafetyReportV2[] {
  return readDate2Storage<SafetyReportV2[]>(V2_KEYS.safetyReports, []);
}

export function addSafetyReportV2(report: SafetyReportV2): void {
  const existing = readSafetyReportsV2();
  if (existing.some((item) => item.id === report.id)) {
    return;
  }
  writeDate2Storage(V2_KEYS.safetyReports, [report, ...existing]);
}

export function readPendingChatDraftV2(): {
  conversationId?: string;
  text: string;
} | null {
  return readDate2Storage<{ conversationId?: string; text: string } | null>(
    V2_KEYS.pendingDraft,
    null
  );
}

export function writePendingChatDraftV2(
  draft: { conversationId?: string; text: string } | null
): void {
  writeDate2Storage(V2_KEYS.pendingDraft, draft);
}

export function readOutgoingGameInviteV2(): {
  partnerId: string;
  partnerName: string;
  gameTitle: string;
  sentAt: string;
} | null {
  return readDate2Storage(V2_KEYS.activeOutgoingGameInvite, null);
}

export function writeOutgoingGameInviteV2(
  invite: {
    partnerId: string;
    partnerName: string;
    gameTitle: string;
    sentAt: string;
  } | null
): void {
  writeDate2Storage(V2_KEYS.activeOutgoingGameInvite, invite);
}

export interface BlockedUserV2 {
  id: string;
  name: string;
  blockedAt: string;
}

export function readIncognitoShieldV2(): boolean {
  return readDate2Storage<boolean>("date2_v2_incognito_shield", false);
}

export function writeIncognitoShieldV2(enabled: boolean): void {
  writeDate2Storage("date2_v2_incognito_shield", enabled);
}

export function readMutedChatIdsV2(): string[] {
  return readDate2Storage<string[]>("date2_v2_muted_chats", []);
}

export function toggleMutedChatIdV2(convId: string): string[] {
  const current = readMutedChatIdsV2();
  const next = current.includes(convId)
    ? current.filter((id) => id !== convId)
    : [...current, convId];
  writeDate2Storage("date2_v2_muted_chats", next);
  return next;
}

export function readBlockedUsersV2(): BlockedUserV2[] {
  return readDate2Storage<BlockedUserV2[]>("date2_v2_blocked_users", []);
}

export function blockUserV2(id: string, name: string): BlockedUserV2[] {
  const current = readBlockedUsersV2();
  if (current.some((u) => u.id === id)) return current;
  const next = [
    { id, name, blockedAt: new Date().toISOString() },
    ...current,
  ];
  writeDate2Storage("date2_v2_blocked_users", next);
  return next;
}

export function unblockUserV2(id: string): BlockedUserV2[] {
  const current = readBlockedUsersV2();
  const next = current.filter((u) => u.id !== id);
  writeDate2Storage("date2_v2_blocked_users", next);
  return next;
}

export function readFollowedHandlesV2(): string[] {
  return readDate2Storage<string[]>("date2_v2_followed_handles", [
    "@ananya_24",
    "@maya_creates",
  ]);
}

export function toggleFollowedHandleV2(handle: string): string[] {
  const current = readFollowedHandlesV2();
  const next = current.includes(handle)
    ? current.filter((h) => h !== handle)
    : [...current, handle];
  writeDate2Storage("date2_v2_followed_handles", next);
  return next;
}

export function readFeedLikesV2(): Record<string, boolean> {
  return readDate2Storage<Record<string, boolean>>("date2_v2_feed_likes", {});
}

export function writeFeedLikesV2(likes: Record<string, boolean>): void {
  writeDate2Storage("date2_v2_feed_likes", likes);
}

export function readFeedBookmarksV2(): Record<string, boolean> {
  return readDate2Storage<Record<string, boolean>>("date2_v2_feed_bookmarks", {});
}

export function writeFeedBookmarksV2(bookmarks: Record<string, boolean>): void {
  writeDate2Storage("date2_v2_feed_bookmarks", bookmarks);
}

export function readFeedRepliesV2(): Record<
  string,
  { id: string; author: string; text: string }[]
> {
  return readDate2Storage("date2_v2_feed_replies", {});
}

export function writeFeedRepliesV2(
  replies: Record<string, { id: string; author: string; text: string }[]>
): void {
  writeDate2Storage("date2_v2_feed_replies", replies);
}

export function readClearedChatIdsV2(): string[] {
  return readDate2Storage<string[]>("date2_v2_cleared_chats", []);
}

export function addClearedChatIdV2(convId: string): string[] {
  const current = readClearedChatIdsV2();
  if (current.includes(convId)) return current;
  const next = [...current, convId];
  writeDate2Storage("date2_v2_cleared_chats", next);
  return next;
}

export function removeClearedChatIdV2(convId: string): string[] {
  const current = readClearedChatIdsV2();
  const next = current.filter((id) => id !== convId);
  writeDate2Storage("date2_v2_cleared_chats", next);
  return next;
}

export interface UserUploadedPostV2 {
  id: string;
  author: string;
  handle: string;
  avatarUrl?: string;
  neighborhood?: string;
  caption: string;
  hashtags: string[];
  mediaUrl?: string;
  createdAt: string;
}

const USER_POSTS_STORAGE_KEY = "date2_v2_user_posts";
const USER_POSTS_EVENT = "date2:user-posts-updated";

export function readUserPostsV2(): UserUploadedPostV2[] {
  return readDate2Storage<UserUploadedPostV2[]>(USER_POSTS_STORAGE_KEY, []);
}

export function writeUserPostsV2(posts: UserUploadedPostV2[]): void {
  writeDate2Storage(USER_POSTS_STORAGE_KEY, posts);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(USER_POSTS_EVENT));
  }
}

export function addUserPostV2(post: UserUploadedPostV2): UserUploadedPostV2[] {
  const current = readUserPostsV2();
  const next = [post, ...current.filter((p) => p.id !== post.id)].slice(0, 30);
  writeUserPostsV2(next);
  return next;
}

export function deleteUserPostV2(postId: string): UserUploadedPostV2[] {
  const current = readUserPostsV2();
  const next = current.filter((p) => p.id !== postId);
  writeUserPostsV2(next);
  return next;
}

export function subscribeUserPostsV2(onUpdate: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const onStorage = (event: StorageEvent) => {
    if (event.key === USER_POSTS_STORAGE_KEY) onUpdate();
  };
  window.addEventListener(USER_POSTS_EVENT, onUpdate);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(USER_POSTS_EVENT, onUpdate);
    window.removeEventListener("storage", onStorage);
  };
}

/* -------------------------------------------------------------------------- */
/* Call History (date2_v2_call_history, per-user, newest first, max 100)      */
/* -------------------------------------------------------------------------- */

export type CallHistoryDirectionV2 = "outgoing" | "incoming";
export type CallHistoryMediumV2 = "Video" | "Voice";
export type CallHistoryOutcomeV2 =
  | "completed"
  | "declined"
  | "cancelled"
  | "missed";

export interface CallHistoryEntryV2 {
  id: string;
  conversationId: string;
  partnerId: string;
  partnerName: string;
  partnerPhotoUrl?: string;
  direction: CallHistoryDirectionV2;
  medium: CallHistoryMediumV2;
  outcome: CallHistoryOutcomeV2;
  startedAt: string;
  durationSec: number;
}

const CALL_HISTORY_BASE_KEY = "date2_v2_call_history";
const CALL_HISTORY_EVENT = "date2:call-history-updated";
const MAX_CALL_HISTORY_ENTRIES = 100;

function isValidCallHistoryEntry(raw: unknown): raw is CallHistoryEntryV2 {
  if (!raw || typeof raw !== "object") return false;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.id !== "string" || !obj.id.trim()) return false;
  if (typeof obj.conversationId !== "string" || !obj.conversationId.trim()) {
    return false;
  }
  if (typeof obj.partnerId !== "string" || !obj.partnerId.trim()) return false;
  if (typeof obj.partnerName !== "string" || !obj.partnerName.trim()) {
    return false;
  }
  if (obj.direction !== "outgoing" && obj.direction !== "incoming") {
    return false;
  }
  if (obj.medium !== "Video" && obj.medium !== "Voice") return false;
  if (
    obj.outcome !== "completed" &&
    obj.outcome !== "declined" &&
    obj.outcome !== "cancelled" &&
    obj.outcome !== "missed"
  ) {
    return false;
  }
  if (
    typeof obj.startedAt !== "string" ||
    Number.isNaN(new Date(obj.startedAt).getTime())
  ) {
    return false;
  }
  if (
    typeof obj.durationSec !== "number" ||
    !Number.isFinite(obj.durationSec) ||
    obj.durationSec < 0
  ) {
    return false;
  }
  return true;
}

export function getCallHistoryStorageKey(): string {
  return getScopedDate2Key(CALL_HISTORY_BASE_KEY);
}

export function readCallHistoryV2(): CallHistoryEntryV2[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(getCallHistoryStorageKey());
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter(isValidCallHistoryEntry)
      .sort(
        (a, b) =>
          new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
      )
      .slice(0, MAX_CALL_HISTORY_ENTRIES);
  } catch {
    return [];
  }
}

export function appendCallHistoryV2(
  entry: CallHistoryEntryV2
): CallHistoryEntryV2[] {
  const current = readCallHistoryV2();
  if (current.some((item) => item.id === entry.id)) {
    return current;
  }
  const normalized: CallHistoryEntryV2 = {
    ...entry,
    durationSec: Math.max(0, Math.round(entry.durationSec)),
  };
  const next = [normalized, ...current]
    .sort(
      (a, b) =>
        new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime()
    )
    .slice(0, MAX_CALL_HISTORY_ENTRIES);
  writeDate2Storage(getCallHistoryStorageKey(), next);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(CALL_HISTORY_EVENT));
  }
  return next;
}

export function subscribeCallHistoryV2(onUpdate: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const expectedKey = getCallHistoryStorageKey();
  const onStorage = (event: StorageEvent) => {
    if (!event.key || event.key === expectedKey) {
      onUpdate();
    }
  };
  window.addEventListener(CALL_HISTORY_EVENT, onUpdate);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(CALL_HISTORY_EVENT, onUpdate);
    window.removeEventListener("storage", onStorage);
  };
}

/* -------------------------------------------------------------------------- */
/* Unmatched Contacts (date2_v2_unmatched_ids, per-user, safe JSON parsing)   */
/* -------------------------------------------------------------------------- */

export interface UnmatchedRecordV2 {
  conversationId: string;
  partnerId: string;
  partnerName: string;
  unmatchedAt: string;
}

const UNMATCHED_BASE_KEY = "date2_v2_unmatched_ids";

function isValidUnmatchedRecord(raw: unknown): raw is UnmatchedRecordV2 {
  if (!raw || typeof raw !== "object") return false;
  const obj = raw as Record<string, unknown>;
  return (
    typeof obj.conversationId === "string" &&
    obj.conversationId.trim().length > 0 &&
    typeof obj.partnerId === "string" &&
    obj.partnerId.trim().length > 0 &&
    typeof obj.partnerName === "string" &&
    typeof obj.unmatchedAt === "string"
  );
}

export function getUnmatchedStorageKey(): string {
  return getScopedDate2Key(UNMATCHED_BASE_KEY);
}

export function readUnmatchedRecordsV2(): UnmatchedRecordV2[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(getUnmatchedStorageKey());
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidUnmatchedRecord);
  } catch {
    return [];
  }
}

export function addUnmatchedRecordV2(
  record: UnmatchedRecordV2
): UnmatchedRecordV2[] {
  const current = readUnmatchedRecordsV2();
  if (
    current.some(
      (item) =>
        item.conversationId === record.conversationId &&
        item.partnerId === record.partnerId
    )
  ) {
    return current;
  }
  const next = [record, ...current];
  writeDate2Storage(getUnmatchedStorageKey(), next);
  return next;
}

export function isConversationUnmatchedV2(
  conv: { id: string; participant?: { id?: string } },
  records?: UnmatchedRecordV2[]
): boolean {
  const list = records ?? readUnmatchedRecordsV2();
  return list.some(
    (item) =>
      item.conversationId === conv.id ||
      (conv.participant?.id && item.partnerId === conv.participant.id)
  );
}

/**
 * Shared eligibility filter for Video Call match selector & Call History "Call again".
 * Excludes blocked, expired, and unmatched contacts (only active conversations remain).
 */
export function getEligibleCallConversations(
  conversations: ChatConversation[],
  blockedUsers: BlockedUserV2[],
  expiredConversations: ExpiredConversationV2[],
  unmatchedRecords?: UnmatchedRecordV2[]
): ChatConversation[] {
  const blockedIds = new Set(blockedUsers.map((u) => u.id));
  const expiredConvIds = new Set(expiredConversations.map((e) => e.id));
  const expiredPartnerIds = new Set(
    expiredConversations.map((e) => e.partnerId)
  );
  const unmatched = unmatchedRecords ?? readUnmatchedRecordsV2();

  return conversations.filter((conv) => {
    if (!conv?.id || !conv.participant?.id || !conv.participant?.name) {
      return false;
    }
    if (conv.blocked || blockedIds.has(conv.participant.id)) return false;
    if (
      expiredConvIds.has(conv.id) ||
      expiredPartnerIds.has(conv.participant.id)
    ) {
      return false;
    }
    if (isConversationUnmatchedV2(conv, unmatched)) return false;
    return true;
  });
}

export function findEligibleConversationForCall(
  target: { conversationId?: string; partnerId?: string },
  eligibleConversations: ChatConversation[]
): ChatConversation | null {
  if (target.conversationId) {
    const byConv = eligibleConversations.find(
      (c) => c.id === target.conversationId
    );
    if (byConv) return byConv;
  }
  if (target.partnerId) {
    const byPartner = eligibleConversations.find(
      (c) => c.participant.id === target.partnerId
    );
    if (byPartner) return byPartner;
  }
  return null;
}

export type NotificationCategoryV2 =
  | "match"
  | "date_plan"
  | "voucher"
  | "safety"
  | "support"
  | "system";

export interface AppNotificationV2 {
  id: string;
  title: string;
  message: string;
  category: NotificationCategoryV2;
  createdAt: string;
  read: boolean;
  href?: string;
}

const NOTIFICATIONS_BASE_KEY = "date2_v2_notifications";
const NOTIFICATIONS_UPDATED_EVENT = "date2:notifications-updated";
const MAX_NOTIFICATIONS = 100;

function isValidNotificationV2(raw: unknown): raw is AppNotificationV2 {
  if (!raw || typeof raw !== "object") return false;
  const obj = raw as Record<string, unknown>;
  const validCategory =
    obj.category === "match" ||
    obj.category === "date_plan" ||
    obj.category === "voucher" ||
    obj.category === "safety" ||
    obj.category === "support" ||
    obj.category === "system";
  return (
    typeof obj.id === "string" &&
    obj.id.trim().length > 0 &&
    typeof obj.title === "string" &&
    typeof obj.message === "string" &&
    validCategory &&
    typeof obj.createdAt === "string" &&
    typeof obj.read === "boolean" &&
    (obj.href === undefined || typeof obj.href === "string")
  );
}

export function getNotificationsStorageKey(): string {
  return getScopedDate2Key(NOTIFICATIONS_BASE_KEY);
}

export function readNotificationsV2(): AppNotificationV2[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(getNotificationsStorageKey());
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidNotificationV2).slice(0, MAX_NOTIFICATIONS);
  } catch {
    return [];
  }
}

function writeNotificationsV2(items: AppNotificationV2[]): void {
  writeDate2Storage(getNotificationsStorageKey(), items);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(NOTIFICATIONS_UPDATED_EVENT));
  }
}

export function pushNotificationV2(
  input: Omit<AppNotificationV2, "id" | "createdAt" | "read"> & {
    id?: string;
    createdAt?: string;
    read?: boolean;
  }
): AppNotificationV2[] {
  const existing = readNotificationsV2();
  const nextItem: AppNotificationV2 = {
    id: input.id ?? `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: input.title,
    message: input.message,
    category: input.category,
    createdAt: input.createdAt ?? new Date().toISOString(),
    read: input.read ?? false,
    ...(input.href ? { href: input.href } : {}),
  };
  const deduped = existing.filter((item) => item.id !== nextItem.id);
  const next = [nextItem, ...deduped].slice(0, MAX_NOTIFICATIONS);
  writeNotificationsV2(next);
  return next;
}

export function markNotificationReadV2(id: string): AppNotificationV2[] {
  const next = readNotificationsV2().map((item) =>
    item.id === id ? { ...item, read: true } : item
  );
  writeNotificationsV2(next);
  return next;
}

export function markAllNotificationsReadV2(): AppNotificationV2[] {
  const next = readNotificationsV2().map((item) => ({ ...item, read: true }));
  writeNotificationsV2(next);
  return next;
}

export function subscribeNotificationsV2(
  onUpdate: () => void
): () => void {
  if (typeof window === "undefined") return () => {};
  const expectedKey = getNotificationsStorageKey();
  const onStorage = (e: StorageEvent) => {
    if (!e.key || e.key === expectedKey) {
      onUpdate();
    }
  };
  window.addEventListener(NOTIFICATIONS_UPDATED_EVENT, onUpdate);
  window.addEventListener("storage", onStorage);
  return () => {
    window.removeEventListener(NOTIFICATIONS_UPDATED_EVENT, onUpdate);
    window.removeEventListener("storage", onStorage);
  };
}

export interface HelpTicketV2 {
  id: string;
  subject: string;
  message: string;
  createdAt: string;
  status: "saved_local_not_sent";
}

const HELP_TICKETS_BASE_KEY = "date2_v2_help_tickets";

function isValidHelpTicketV2(raw: unknown): raw is HelpTicketV2 {
  if (!raw || typeof raw !== "object") return false;
  const obj = raw as Record<string, unknown>;
  return (
    typeof obj.id === "string" &&
    obj.id.trim().length > 0 &&
    typeof obj.subject === "string" &&
    typeof obj.message === "string" &&
    typeof obj.createdAt === "string" &&
    obj.status === "saved_local_not_sent"
  );
}

export function getHelpTicketsStorageKey(): string {
  return getScopedDate2Key(HELP_TICKETS_BASE_KEY);
}

export function readHelpTicketsV2(): HelpTicketV2[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(getHelpTicketsStorageKey());
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidHelpTicketV2);
  } catch {
    return [];
  }
}

export function addHelpTicketV2(input: {
  subject: string;
  message: string;
}): { tickets: HelpTicketV2[]; saved: boolean } {
  const cleanSubject = input.subject.trim();
  const cleanMessage = input.message.trim();
  const existing = readHelpTicketsV2();
  const record: HelpTicketV2 = {
    id: `ticket-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    subject: cleanSubject,
    message: cleanMessage,
    createdAt: new Date().toISOString(),
    status: "saved_local_not_sent",
  };
  const next = [record, ...existing].slice(0, 50);
  const saved = writeDate2Storage(getHelpTicketsStorageKey(), next);
  if (saved) {
    pushNotificationV2({
      id: `notif-${record.id}`,
      title: "Support note saved on device (not sent)",
      message: `${cleanSubject} was stored locally on this device.`,
      category: "support",
      href: "/help",
    });
  }
  return { tickets: saved ? next : existing, saved };
}

/* -------------------------------------------------------------------------- */
/* Batch A: Social Feed Posts, 24h Expiring Stories & Hidden/Reported Posts   */
/* -------------------------------------------------------------------------- */

export interface FeedStoryV2 {
  id: string;
  userId: string;
  username: string;
  avatarUrl?: string;
  caption: string;
  mediaUrl?: string;
  isCurrentUser?: boolean;
  isLive?: boolean;
  createdAt: string;
  expiresAt: string;
}

export interface FeedDemoPostV2 {
  id: string;
  userId: string;
  author: string;
  handle: string;
  avatarUrl?: string;
  subtitle: string;
  caption: string;
  hashtags: string[];
  mediaUrl?: string;
  tab: "for_you" | "following" | "clips";
  createdAt: string;
  baseLikes: number;
  baseShares: number;
}

// TODO(backend): GET /v1/feed/stories
export const SEEDED_FEED_STORIES_V2: readonly FeedStoryV2[] = [
  {
    id: "story_ananya",
    userId: "cand-1",
    username: "ananya_24",
    avatarUrl:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
    caption: "Filter coffee morning in Indiranagar before gallery setup.",
    isLive: true,
    createdAt: "2026-12-24T06:00:00.000Z",
    expiresAt: "2099-12-31T23:59:59.000Z",
  },
  {
    id: "story_rohan",
    userId: "cand-2",
    username: "rohan_arc",
    avatarUrl:
      "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80",
    caption: "Sunrise run along Bandra Bandstand.",
    createdAt: "2026-12-24T05:30:00.000Z",
    expiresAt: "2099-12-31T23:59:59.000Z",
  },
  {
    id: "story_maya",
    userId: "cand-3",
    username: "maya_creates",
    avatarUrl:
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=400&q=80",
    caption: "Indie film matinee at Koramangala tonight.",
    createdAt: "2026-12-24T04:00:00.000Z",
    expiresAt: "2099-12-31T23:59:59.000Z",
  },
];

// TODO(backend): GET /v1/feed/posts
export const SEEDED_FEED_POSTS_V2: readonly FeedDemoPostV2[] = [
  {
    id: "feed_post_1",
    userId: "cand-1",
    author: "Ananya",
    handle: "@ananya_24",
    avatarUrl:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
    subtitle: "Indiranagar, Bengaluru · 2h ago",
    caption:
      "Spent the afternoon sketching at a quiet corner table with freshly brewed Chikmagalur pour-over.",
    hashtags: ["#bengalurucafes", "#filtercoffee", "#artdate", "#date2"],
    mediaUrl:
      "https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=900&q=80",
    tab: "for_you",
    createdAt: "2026-12-24T08:00:00.000Z",
    baseLikes: 142,
    baseShares: 6,
  },
  {
    id: "feed_post_2",
    userId: "cand-3",
    author: "Maya",
    handle: "@maya_creates",
    avatarUrl:
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=400&q=80",
    subtitle: "Koramangala · Verified · 4h ago",
    caption:
      "Golden hour gelato and vinyl browsing after a sunny afternoon walk. Looking for someone who always stays for the movie credits.",
    hashtags: ["#dateplanner", "#vinyl", "#goldenhour", "#indiecinema"],
    mediaUrl:
      "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=900&q=80",
    tab: "following",
    createdAt: "2026-12-24T06:00:00.000Z",
    baseLikes: 98,
    baseShares: 4,
  },
  {
    id: "feed_post_3",
    userId: "cand-4",
    author: "Kabir",
    handle: "@kabir_bakes",
    avatarUrl:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80",
    subtitle: "Hauz Khas, New Delhi · 6h ago",
    caption:
      "Sunday heritage walk clip + sourdough loaf fresh out of the oven. Next week: trivia night?",
    hashtags: ["#delhiwalks", "#sourdough", "#weekendvibes"],
    mediaUrl:
      "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=900&q=80",
    tab: "clips",
    createdAt: "2026-12-24T04:00:00.000Z",
    baseLikes: 76,
    baseShares: 3,
  },
];

const USER_STORIES_BASE_KEY = "date2_v2_user_stories";
const HIDDEN_POSTS_BASE_KEY = "date2_v2_hidden_feed_posts";

function isValidFeedStoryV2(raw: unknown): raw is FeedStoryV2 {
  if (!raw || typeof raw !== "object") return false;
  const obj = raw as Record<string, unknown>;
  return (
    typeof obj.id === "string" &&
    typeof obj.userId === "string" &&
    typeof obj.username === "string" &&
    typeof obj.caption === "string" &&
    typeof obj.createdAt === "string" &&
    typeof obj.expiresAt === "string"
  );
}

// TODO(backend): GET /v1/feed/stories
export function readUserStoriesV2(nowMs: number = Date.now()): FeedStoryV2[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(
      getScopedDate2Key(USER_STORIES_BASE_KEY)
    );
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const active = parsed
      .filter(isValidFeedStoryV2)
      .filter((s) => {
        const exp = new Date(s.expiresAt).getTime();
        return Number.isFinite(exp) && exp > nowMs;
      });
    if (active.length !== parsed.length) {
      writeDate2Storage(getScopedDate2Key(USER_STORIES_BASE_KEY), active);
    }
    return active;
  } catch {
    return [];
  }
}

// TODO(backend): POST /v1/feed/stories
export function addUserStoryV2(input: {
  userId: string;
  username: string;
  avatarUrl?: string;
  caption: string;
  mediaUrl?: string;
}): FeedStoryV2[] {
  const now = Date.now();
  const story: FeedStoryV2 = {
    id: `story-self-${now}`,
    userId: input.userId,
    username: input.username,
    avatarUrl: input.avatarUrl,
    caption: input.caption.trim(),
    ...(input.mediaUrl ? { mediaUrl: input.mediaUrl } : {}),
    isCurrentUser: true,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + 24 * 60 * 60 * 1000).toISOString(),
  };
  const next = [story, ...readUserStoriesV2(now)].slice(0, 20);
  writeDate2Storage(getScopedDate2Key(USER_STORIES_BASE_KEY), next);
  return next;
}

// TODO(backend): DELETE /v1/feed/stories/:id
export function deleteUserStoryV2(storyId: string): FeedStoryV2[] {
  const next = readUserStoriesV2().filter((s) => s.id !== storyId);
  writeDate2Storage(getScopedDate2Key(USER_STORIES_BASE_KEY), next);
  return next;
}

export function readHiddenFeedPostIdsV2(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(
      getScopedDate2Key(HIDDEN_POSTS_BASE_KEY)
    );
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}

// TODO(backend): POST /v1/feed/posts/:id/hide
export function hideFeedPostV2(postId: string): string[] {
  const current = readHiddenFeedPostIdsV2();
  if (current.includes(postId)) return current;
  const next = [postId, ...current].slice(0, 200);
  writeDate2Storage(getScopedDate2Key(HIDDEN_POSTS_BASE_KEY), next);
  return next;
}

/* -------------------------------------------------------------------------- */
/* Batch C: Chat Per-Message Delete-for-Me Persistence                        */
/* -------------------------------------------------------------------------- */

const DELETED_FOR_ME_MSG_BASE_KEY = "date2_v2_deleted_messages";

export function readDeletedForMeMessageIdsV2(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(
      getScopedDate2Key(DELETED_FOR_ME_MSG_BASE_KEY)
    );
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((id): id is string => typeof id === "string")
      : [];
  } catch {
    return [];
  }
}

// TODO(backend): DELETE /v1/chat/messages
export function addDeletedForMeMessageIdsV2(messageIds: string[]): string[] {
  if (messageIds.length === 0) return readDeletedForMeMessageIdsV2();
  const current = readDeletedForMeMessageIdsV2();
  const merged = Array.from(new Set([...messageIds, ...current])).slice(0, 500);
  writeDate2Storage(getScopedDate2Key(DELETED_FOR_ME_MSG_BASE_KEY), merged);
  return merged;
}

/* -------------------------------------------------------------------------- */
/* Batch F: Companions Bookings (Demo Escrow) & Companion KYC Status Only     */
/* -------------------------------------------------------------------------- */

export type CompanionEscrowStatusV2 =
  | "held_in_escrow"
  | "released_to_companion"
  | "refunded";

export type CompanionBookingStateV2 =
  | "confirmed"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "sos_triggered";

export interface CompanionBookingV2 {
  id: string;
  companionId: string;
  companionName: string;
  companionAvatar: string;
  scheduledDateTime: string;
  durationHours: number;
  eventCategory: string;
  publicVenueName: string;
  publicVenueAddress: string;
  hourlyRate: number;
  baseFare: number;
  safetyFee: number;
  platformFee: number;
  totalAmount: number;
  escrowStatus: CompanionEscrowStatusV2;
  bookingState: CompanionBookingStateV2;
  checkInOtp: string;
  qrCodeToken: string;
  checkInTime?: string;
  createdAt: string;
}

export interface CompanionKycStatusV2 {
  status: "not_started" | "demo_review" | "verified_demo";
  referenceId?: string;
  country?: string;
  idType?: string;
  submittedAt?: string;
}

const COMPANION_BOOKINGS_BASE_KEY = "date2_v2_companion_bookings";
const COMPANION_KYC_STATUS_BASE_KEY = "date2_v2_companion_kyc_status";
export const COMPANION_BOOKING_EVENT = "date2:companion-booking-updated";

function notifyCompanionBookingChange() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(COMPANION_BOOKING_EVENT));
  }
}

export function readCompanionBookingsV2(): CompanionBookingV2[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(
      getScopedDate2Key(COMPANION_BOOKINGS_BASE_KEY)
    );
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (b): b is CompanionBookingV2 =>
        Boolean(b) &&
        typeof b === "object" &&
        typeof (b as CompanionBookingV2).id === "string" &&
        typeof (b as CompanionBookingV2).companionId === "string" &&
        typeof (b as CompanionBookingV2).companionName === "string"
    );
  } catch {
    return [];
  }
}

export function writeCompanionBookingsV2(bookings: CompanionBookingV2[]): boolean {
  const saved = writeDate2Storage(
    getScopedDate2Key(COMPANION_BOOKINGS_BASE_KEY),
    bookings.slice(0, 50)
  );
  if (saved) notifyCompanionBookingChange();
  return saved;
}

export function readActiveCompanionBookingV2(): CompanionBookingV2 | null {
  const list = readCompanionBookingsV2();
  return (
    list.find(
      (b) =>
        b.bookingState === "sos_triggered" ||
        b.bookingState === "in_progress" ||
        b.bookingState === "confirmed"
    ) ?? null
  );
}

export function readCompanionKycStatusV2(): CompanionKycStatusV2 {
  if (typeof window === "undefined") return { status: "not_started" };
  try {
    const raw = window.localStorage.getItem(
      getScopedDate2Key(COMPANION_KYC_STATUS_BASE_KEY)
    );
    if (!raw) return { status: "not_started" };
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return { status: "not_started" };
    const obj = parsed as Partial<CompanionKycStatusV2>;
    if (
      obj.status === "not_started" ||
      obj.status === "demo_review" ||
      obj.status === "verified_demo"
    ) {
      return {
        status: obj.status,
        referenceId:
          typeof obj.referenceId === "string" ? obj.referenceId : undefined,
        country: typeof obj.country === "string" ? obj.country : undefined,
        idType: typeof obj.idType === "string" ? obj.idType : undefined,
        submittedAt:
          typeof obj.submittedAt === "string" ? obj.submittedAt : undefined,
      };
    }
    return { status: "not_started" };
  } catch {
    return { status: "not_started" };
  }
}

/**
 * Stores Companion KYC workflow status metadata ONLY.
 * Never persists government ID numbers, document photos, or biometric selfies.
 */
// TODO(backend): POST /v1/companions/kyc
export function writeCompanionKycStatusV2(next: CompanionKycStatusV2): boolean {
  const clean: CompanionKycStatusV2 = {
    status: next.status,
    ...(next.referenceId ? { referenceId: next.referenceId } : {}),
    ...(next.country ? { country: next.country } : {}),
    ...(next.idType ? { idType: next.idType } : {}),
    ...(next.submittedAt ? { submittedAt: next.submittedAt } : {}),
  };
  return writeDate2Storage(
    getScopedDate2Key(COMPANION_KYC_STATUS_BASE_KEY),
    clean
  );
}

/* -------------------------------------------------------------------------- */
/* Batch G: Partner Date Vouchers (10% Demo Discount per Confirmed Plan)      */
/* -------------------------------------------------------------------------- */

export interface DateVoucherV2 {
  id: string;
  planId: string;
  conversationId: string;
  partnerName: string;
  planTitle: string;
  neighborhood: string;
  dateTimeLabel: string;
  code: string;
  discountPercent: number;
  estimatedSavingsInr: number;
  qrToken: string;
  isRedeemed: boolean;
  createdAt: string;
  redeemedAt?: string;
}

const DATE_VOUCHERS_BASE_KEY = "date2_v2_vouchers";

export function readVouchersV2(): DateVoucherV2[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(
      getScopedDate2Key(DATE_VOUCHERS_BASE_KEY)
    );
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (v): v is DateVoucherV2 =>
        Boolean(v) &&
        typeof v === "object" &&
        typeof (v as DateVoucherV2).id === "string" &&
        typeof (v as DateVoucherV2).planId === "string" &&
        typeof (v as DateVoucherV2).code === "string"
    );
  } catch {
    return [];
  }
}

// TODO(backend): POST /v1/date-planner/vouchers
export function ensureVoucherForConfirmedPlanV2(
  plan: DatePlanRecordV2
): DateVoucherV2 {
  const existing = readVouchersV2();
  const match = existing.find((v) => v.planId === plan.id);
  if (match) return match;

  const shortSuffix = plan.id
    .replace(/[^a-zA-Z0-9]/g, "")
    .slice(-6)
    .toUpperCase()
    .padStart(6, "0");
  const savings = Math.max(
    50,
    Math.round((plan.estimatedTotalEach * 2 * 10) / 100)
  );
  const created: DateVoucherV2 = {
    id: `voucher-${plan.id}`,
    planId: plan.id,
    conversationId: plan.conversationId,
    partnerName: plan.partnerName,
    planTitle: plan.title,
    neighborhood: plan.neighborhood,
    dateTimeLabel: plan.dateTimeLabel,
    code: `DATE2-PARTNER-${shortSuffix}`,
    discountPercent: 10,
    estimatedSavingsInr: savings,
    qrToken: `DATE2-PARTNER-10PCT-${plan.id}`,
    isRedeemed: false,
    createdAt: new Date().toISOString(),
  };
  writeDate2Storage(
    getScopedDate2Key(DATE_VOUCHERS_BASE_KEY),
    [created, ...existing].slice(0, 50)
  );
  return created;
}

// TODO(backend): POST /v1/vouchers/redeem
export function markVoucherRedeemedDemoV2(voucherId: string): DateVoucherV2[] {
  const existing = readVouchersV2();
  const next = existing.map((v) =>
    v.id === voucherId && !v.isRedeemed
      ? { ...v, isRedeemed: true, redeemedAt: new Date().toISOString() }
      : v
  );
  writeDate2Storage(getScopedDate2Key(DATE_VOUCHERS_BASE_KEY), next);
  return next;
}
