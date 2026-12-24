import {
  getScopedDate2Key,
  readDate2Storage,
  writeDate2Storage,
} from "@/lib/storage/date2Storage";

export interface FeedStoryV2 {
  id: string;
  authorId: string;
  handle: string;
  displayName: string;
  avatarUrl?: string;
  mediaUrl?: string;
  caption: string;
  isLive?: boolean;
  isOwn?: boolean;
  createdAt: string;
  expiresAt: string;
}

export interface CommunityFeedPostV2 {
  id: string;
  authorId: string;
  handle: string;
  displayName: string;
  subtitle: string;
  avatarUrl?: string;
  caption: string;
  hashtags: string[];
  mediaUrl?: string;
  createdAt: string;
  isOwn?: boolean;
  baseLikesCount: number;
  baseCommentsCount: number;
}

const STORIES_STORAGE_BASE = "date2_v2_stories";

const DEFAULT_SEEDED_STORIES: FeedStoryV2[] = [
  {
    id: "story-ananya",
    authorId: "cand-1",
    handle: "@ananya_24",
    displayName: "Ananya",
    avatarUrl:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
    mediaUrl:
      "https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=900&q=80",
    caption: "Golden hour gallery preview in Indiranagar.",
    isLive: true,
    createdAt: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
    expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 20).toISOString(),
  },
  {
    id: "story-maya",
    authorId: "cand-3",
    handle: "@maya_creates",
    displayName: "Maya",
    avatarUrl:
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=400&q=80",
    mediaUrl:
      "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=900&q=80",
    caption: "Pour-over & vinyl afternoon set.",
    createdAt: new Date(Date.now() - 1000 * 60 * 110).toISOString(),
    expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 18).toISOString(),
  },
  {
    id: "story-kabir",
    authorId: "cand-4",
    handle: "@kabir_trails",
    displayName: "Kabir",
    avatarUrl:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80",
    mediaUrl:
      "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=900&q=80",
    caption: "Weekend trail playlist & thermos coffee.",
    createdAt: new Date(Date.now() - 1000 * 60 * 240).toISOString(),
    expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 16).toISOString(),
  },
];

export const DEFAULT_COMMUNITY_POSTS_V2: CommunityFeedPostV2[] = [
  {
    id: "feed-post-1",
    authorId: "cand-1",
    handle: "@ananya_24",
    displayName: "Ananya",
    subtitle: "Suggested for you · Indiranagar",
    avatarUrl:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80",
    caption:
      "Slow Sunday studio open house with sketchbooks, cold brew, and acoustic sets on the terrace.",
    hashtags: ["#indieart", "#coffee", "#sundayvibes", "#date2"],
    mediaUrl:
      "https://images.unsplash.com/photo-1511632765486-a01980e01a18?auto=format&fit=crop&w=900&q=80",
    createdAt: new Date(Date.now() - 1000 * 60 * 90).toISOString(),
    baseLikesCount: 142,
    baseCommentsCount: 18,
  },
  {
    id: "feed-post-2",
    authorId: "cand-3",
    handle: "@maya_creates",
    displayName: "Maya",
    subtitle: "Active match · Koramangala",
    avatarUrl:
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=400&q=80",
    caption:
      "Found a cozy neighborhood spot with board games and artisanal gelato — who’s up for round two?",
    hashtags: ["#dateplanner", "#boardgames", "#gelato"],
    mediaUrl:
      "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=900&q=80",
    createdAt: new Date(Date.now() - 1000 * 60 * 210).toISOString(),
    baseLikesCount: 98,
    baseCommentsCount: 11,
  },
  {
    id: "feed-post-3",
    authorId: "cand-4",
    handle: "@kabir_trails",
    displayName: "Kabir",
    subtitle: "Verified · Hauz Khas",
    avatarUrl:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80",
    caption:
      "Sunrise ridge hike + sourdough loaves fresh out of the oven. Drop your favorite weekend route below.",
    hashtags: ["#outdoors", "#hiking", "#sourdough"],
    mediaUrl:
      "https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=900&q=80",
    createdAt: new Date(Date.now() - 1000 * 60 * 420).toISOString(),
    baseLikesCount: 215,
    baseCommentsCount: 24,
  },
];

function getStoriesStorageKey(): string {
  return getScopedDate2Key(STORIES_STORAGE_BASE);
}

/**
 * Filter out stories whose 24-hour TTL has elapsed.
 */
export function filterActiveStoriesV2(stories: FeedStoryV2[]): FeedStoryV2[] {
  const now = Date.now();
  return stories.filter((s) => {
    const exp = new Date(s.expiresAt).getTime();
    return Number.isNaN(exp) || exp > now;
  });
}

// TODO(backend): GET /v1/feed/stories
export function readFeedStoriesV2(): FeedStoryV2[] {
  const stored = readDate2Storage<FeedStoryV2[] | null>(
    getStoriesStorageKey(),
    null
  );
  if (!stored) {
    return filterActiveStoriesV2(DEFAULT_SEEDED_STORIES);
  }
  const active = filterActiveStoriesV2(stored);
  if (active.length !== stored.length) {
    writeDate2Storage(getStoriesStorageKey(), active);
  }
  return active;
}

// TODO(backend): POST /v1/feed/stories
export function addFeedStoryV2(
  input: Omit<FeedStoryV2, "id" | "createdAt" | "expiresAt">
): FeedStoryV2[] {
  const current = readFeedStoriesV2();
  const now = Date.now();
  const nextStory: FeedStoryV2 = {
    ...input,
    id: `story-${now}`,
    createdAt: new Date(now).toISOString(),
    expiresAt: new Date(now + 24 * 60 * 60 * 1000).toISOString(),
  };
  const next = [nextStory, ...current].slice(0, 20);
  writeDate2Storage(getStoriesStorageKey(), next);
  return next;
}

export function deleteFeedStoryV2(storyId: string): FeedStoryV2[] {
  const next = readFeedStoriesV2().filter((s) => s.id !== storyId);
  writeDate2Storage(getStoriesStorageKey(), next);
  return next;
}
