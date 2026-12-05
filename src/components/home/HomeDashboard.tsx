"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  ChevronRight,
  CreditCard,
  Film,
  Heart,
  ImagePlus,
  LayoutGrid,
  MapPin,
  MessageCircle,
  PauseCircle,
  Play,
  Search,
  Send,
  Share2,
  SlidersHorizontal,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from "lucide-react";
import { AppShellV2 } from "@/components/v2/AppShellV2";
<<<<<<< HEAD
=======
import { useBillingStatus } from "@/components/v2/SubscriptionLinkPill";
import { ActiveFriendsRail } from "@/components/home/ActiveFriendsRail";
>>>>>>> 7a441d45edf374380577ab6c3b0d56dea0f552a1
import {
  PostComposerModal,
  formatPostTimestamp,
} from "@/components/social/PostComposerModal";
import {
  deleteUserPostV2,
  readDiscoveryPausedV2,
  readDiscoveryPreferencesV2,
  readFeedBookmarksV2,
  readFeedLikesV2,
  readFeedRepliesV2,
  readFollowedHandlesV2,
  readProfilePromptV2,
  readUserPostsV2,
  subscribeUserPostsV2,
  toggleFollowedHandleV2,
  writeFeedBookmarksV2,
  writeFeedLikesV2,
  writeFeedRepliesV2,
  type UserUploadedPostV2,
} from "@/lib/v2/date2V2State";
import type { AuthUser } from "@/services/auth/types";

type FeedTabKey = "for_you" | "following" | "clips";

interface FeedPost {
  id: string;
  author: string;
  handle: string;
  avatarUrl?: string;
  subtitle: string;
  neighborhood: string;
  timeAgo: string;
  tab: FeedTabKey;
  badge: string;
  badgeTone: string;
  caption: string;
  hashtags: string[];
  mediaUrl?: string;
  isClip?: boolean;
  isOwnPost?: boolean;
  likes: number;
  shares: number;
  replies: { id: string; author: string; text: string }[];
  conversationId?: string;
}

function mapUploadedPostToFeed(
  up: UserUploadedPostV2,
  repliesMap: Record<string, { id: string; author: string; text: string }[]>
): FeedPost {
  return {
    id: up.id,
    author: up.author,
    handle: up.handle,
    avatarUrl: up.avatarUrl,
    subtitle: "Posted by you",
    neighborhood: up.neighborhood || "Nearby",
    timeAgo: formatPostTimestamp(up.createdAt),
    tab: "for_you",
    badge: "Your Post",
    badgeTone: "bg-[var(--lime-soft)] text-[var(--ink)]",
    caption: up.caption,
    hashtags: up.hashtags,
    mediaUrl: up.mediaUrl,
    isOwnPost: true,
    likes: 0,
    shares: 0,
    replies: repliesMap[up.id] ?? [],
  };
}

const INITIAL_FEED_POSTS: FeedPost[] = [
  {
    id: "post-1",
    author: "Ananya",
    handle: "@ananya_24",
    avatarUrl:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=240&q=80",
    subtitle: "Suggested for you",
    neighborhood: "Indiranagar",
    timeAgo: "12m ago",
    tab: "for_you",
    badge: "Coffee Walk",
    badgeTone: "bg-[var(--lime-soft)] text-[var(--ink)]",
    caption:
      "Found a quiet pour-over spot with vinyl records and zero loud music. Who’s up for a Sunday afternoon book swap?",
    hashtags: ["#coffee", "#vinyl", "#sundayvibes", "#date2"],
    mediaUrl:
      "https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=900&q=80",
    likes: 24,
    shares: 3,
    replies: [
      { id: "r-1", author: "Kabir", text: "Save a seat by the window!" },
    ],
    conversationId: "conv-1",
  },
  {
    id: "post-2",
    author: "Maya",
    handle: "@maya_creates",
    avatarUrl:
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=240&q=80",
    subtitle: "Suggested for you",
    neighborhood: "Bandra West",
    timeAgo: "42m ago",
    tab: "following",
    badge: "Golden Hour",
    badgeTone: "bg-[var(--warning-soft)] text-[var(--ink)]",
    caption:
      "Sketching along Carter Road before sunset. Drop your favorite street chai spot for after-work walks.",
    hashtags: ["#goldenhour", "#sketching", "#bandra", "#date2"],
    mediaUrl:
      "https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=900&q=80",
    likes: 31,
    shares: 5,
    replies: [],
    conversationId: "conv-2",
  },
  {
    id: "post-3",
    author: "Kabir",
    handle: "@kabir_runs",
    avatarUrl:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=240&q=80",
    subtitle: "Suggested for you",
    neighborhood: "Koramangala",
    timeAgo: "1h ago",
    tab: "clips",
    badge: "15s Clip · Live",
    badgeTone: "bg-[var(--magenta-soft)] text-[var(--ink)]",
    caption:
      "Quick 15-second reel from tonight’s acoustic open mic — acoustic covers + board games every Thursday.",
    hashtags: ["#openmic", "#acoustic", "#livemusic", "#date2"],
    mediaUrl:
      "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=900&q=80",
    isClip: true,
    likes: 19,
    shares: 2,
    replies: [],
    conversationId: "conv-3",
  },
];

interface HomeDashboardProps {
  user?: AuthUser;
}

export function HomeDashboard({ user }: HomeDashboardProps) {
<<<<<<< HEAD
=======
  const router = useRouter();
  const { summaryLabel } = useBillingStatus();
>>>>>>> 7a441d45edf374380577ab6c3b0d56dea0f552a1
  const [paused, setPaused] = useState(false);
  const [distanceKm, setDistanceKm] = useState(15);
  const [ageRange, setAgeRange] = useState("23–31");
  const [promptQuestion, setPromptQuestion] = useState<string>(
    "My perfect free Sunday"
  );
  const [feedTab, setFeedTab] = useState<FeedTabKey>("for_you");
  const [posts, setPosts] = useState<FeedPost[]>(INITIAL_FEED_POSTS);
  const [likedPostIds, setLikedPostIds] = useState<Record<string, boolean>>({});
  const [savedPostIds, setSavedPostIds] = useState<Record<string, boolean>>({});
  const [followedHandles, setFollowedHandles] = useState<string[]>([]);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [openReplyPostId, setOpenReplyPostId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [galleryMode, setGalleryMode] = useState(false);
  const [playingClipId, setPlayingClipId] = useState<string | null>(null);
  const [shareToast, setShareToast] = useState<string | null>(null);
  const [postComposerOpen, setPostComposerOpen] = useState(false);

  useEffect(() => {
    setPaused(readDiscoveryPausedV2());
    const prefs = readDiscoveryPreferencesV2();
    setDistanceKm(prefs.distanceKm);
    setAgeRange(`${prefs.ageMin}–${prefs.ageMax}`);

    const prompt = readProfilePromptV2();
    setPromptQuestion(prompt.question);

    setFollowedHandles(readFollowedHandlesV2());
    setLikedPostIds(readFeedLikesV2());
    setSavedPostIds(readFeedBookmarksV2());

    const syncFeedPosts = () => {
      const savedReplies = readFeedRepliesV2();
      const uploaded = readUserPostsV2().map((up) =>
        mapUploadedPostToFeed(up, savedReplies)
      );
      const seeded = INITIAL_FEED_POSTS.map((p) =>
        savedReplies[p.id]
          ? { ...p, replies: [...p.replies, ...savedReplies[p.id]] }
          : p
      );
      setPosts([...uploaded, ...seeded]);
    };

    syncFeedPosts();
    return subscribeUserPostsV2(syncFeedPosts);
  }, []);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visiblePosts = posts
    .filter((post) => {
      if (feedTab === "following") {
        return followedHandles.includes(post.handle);
      }
      if (feedTab === "clips") {
        return post.tab === "clips" || !!post.isClip;
      }
      return true;
    })
    .filter((post) => {
      if (!normalizedQuery) return true;
      return (
        post.author.toLowerCase().includes(normalizedQuery) ||
        post.handle.toLowerCase().includes(normalizedQuery) ||
        post.neighborhood.toLowerCase().includes(normalizedQuery) ||
        post.badge.toLowerCase().includes(normalizedQuery) ||
        post.caption.toLowerCase().includes(normalizedQuery)
      );
    });

  const toggleLike = (postId: string) => {
    setLikedPostIds((prev) => {
      const next = { ...prev, [postId]: !prev[postId] };
      writeFeedLikesV2(next);
      return next;
    });
  };

  const toggleSave = (postId: string) => {
    setSavedPostIds((prev) => {
      const next = { ...prev, [postId]: !prev[postId] };
      writeFeedBookmarksV2(next);
      return next;
    });
  };

  const handleToggleFollow = (handle: string) => {
    setFollowedHandles(toggleFollowedHandleV2(handle));
  };

  const handleSharePost = (post: FeedPost) => {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(
        `${post.author} (${post.handle}): ${post.caption}`
      );
    }
    setShareToast(`Copied ${post.author}’s post to share.`);
    setTimeout(() => setShareToast(null), 2600);
  };

  const submitReply = (postId: string) => {
    const text = (replyDrafts[postId] ?? "").trim();
    if (!text) return;
    const newReply = {
      id: `r-${Date.now()}`,
      author: user?.username ? `@${user.username}` : "You",
      text,
    };
    setPosts((prev) =>
      prev.map((post) =>
        post.id === postId
          ? {
              ...post,
              replies: [...post.replies, newReply],
            }
          : post
      )
    );
    const currentReplies = readFeedRepliesV2();
    writeFeedRepliesV2({
      ...currentReplies,
      [postId]: [...(currentReplies[postId] ?? []), newReply],
    });
    setReplyDrafts((prev) => ({ ...prev, [postId]: "" }));
  };

  return (
    <AppShellV2
      activeNav="home"
      eyebrow="HOME"
      title="Find your next plan"
      subtitle="Meet someone, pick up a chat, or share moments nearby."
      rightSlot={
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSearchOpen((o) => !o)}
            aria-label="Search feed"
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors sm:h-11 sm:w-11 ${
              searchOpen
                ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                : "border-[var(--line)] bg-white text-[var(--ink)] hover:bg-[var(--sage)]"
            }`}
          >
            <Search className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setGalleryMode((g) => !g)}
            aria-label="Toggle gallery media view"
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors sm:h-11 sm:w-11 ${
              galleryMode
                ? "border-[var(--ink)] bg-[var(--lime-soft)] text-[var(--ink)]"
                : "border-[var(--line)] bg-white text-[var(--ink)] hover:bg-[var(--sage)]"
            }`}
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {paused && (
          <div className="flex flex-col gap-3 rounded-[16px] border border-[var(--ink)] bg-[var(--lime-soft)] p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <PauseCircle className="mt-0.5 h-5 w-5 shrink-0 text-[var(--ink)]" />
              <div>
                <p className="text-sm font-semibold text-[var(--ink)]">
                  Discovery is paused
                </p>
                <p className="text-xs text-[var(--muted)]">
                  New people won’t see your profile. You can still chat with
                  existing matches.
                </p>
              </div>
            </div>
            <Link href="/privacy" className="v2-btn-secondary shrink-0">
              Manage privacy
            </Link>
          </div>
        )}

        {searchOpen && (
          <div className="flex items-center gap-2 rounded-[16px] border border-[var(--line)] bg-white px-4 py-2 shadow-sm">
            <Search className="h-4 w-4 shrink-0 text-[var(--muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search posts, neighborhoods, or vibes..."
              className="min-h-[44px] flex-1 bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--muted)] hover:bg-[var(--sage)]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        )}

        {shareToast && (
          <div className="rounded-[14px] border border-[var(--line)] bg-[var(--lime-soft)] px-4 py-2.5 text-xs font-semibold text-[var(--ink)]">
            {shareToast}
          </div>
        )}

        {/* Feed Hub: Underlined For you / Following / Clips tabs + Create Post CTA */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] px-1 pb-1">
            <div
              role="tablist"
              aria-label="Feed categories"
              className="flex min-w-0 items-center gap-5 sm:gap-6"
            >
              {(
                [
                  { key: "for_you", label: "For you" },
                  { key: "following", label: "Following" },
                  { key: "clips", label: "Clips" },
                ] as const
              ).map((tab) => {
                const active = feedTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setFeedTab(tab.key)}
                    className={`relative min-h-[44px] shrink-0 px-1 text-sm font-semibold transition-colors ${
                      active
                        ? "text-[var(--ink)]"
                        : "text-[var(--muted)] hover:text-[var(--ink)]"
                    }`}
                  >
                    {tab.key === "clips" && (
                      <Film className="mr-1.5 inline h-3.5 w-3.5" />
                    )}
                    {tab.label}
                    {active && (
                      <span className="absolute inset-x-0 bottom-0 h-[3px] rounded-full bg-[var(--ink)]" />
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setPostComposerOpen(true)}
              className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full bg-[var(--lime)] px-3.5 py-1.5 text-xs font-bold text-[var(--ink)] transition-colors hover:bg-[var(--lime-hover)]"
            >
              <ImagePlus className="h-3.5 w-3.5 shrink-0" />
              <span>Upload Post</span>
            </button>
          </div>

          <div
            className={
              galleryMode
                ? "grid grid-cols-1 gap-4 sm:grid-cols-2"
                : "space-y-3.5"
            }
          >
            {visiblePosts.length === 0 && (
              <div className="rounded-[16px] border border-[var(--sage)] bg-[var(--white)] p-6 text-center text-sm text-[var(--muted)]">
                No posts match your current tab or search filter.
              </div>
            )}
            {visiblePosts.map((post) => {
              const isLiked = !!likedPostIds[post.id];
              const isSaved = !!savedPostIds[post.id];
              const isFollowed = followedHandles.includes(post.handle);
              const likeCount = post.likes + (isLiked ? 1 : 0);
              const replyOpen = openReplyPostId === post.id;
              const isClipPlaying = playingClipId === post.id;

              return (
                <article
                  key={post.id}
                  className="rounded-[24px] border border-[var(--line)] bg-white p-5 shadow-sm transition-colors hover:border-[var(--line)]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      {post.avatarUrl ? (
                        /* eslint-disable-next-line @next/next/no-img-element */
                        <img
                          src={post.avatarUrl}
                          alt={post.author}
                          className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-[var(--sage)]"
                        />
                      ) : (
                        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--lime)] text-sm font-bold text-[var(--ink)] ring-2 ring-[var(--sage)]">
                          {post.author.slice(0, 1).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-[var(--ink)]">
                            {post.author}
                          </span>
                          <span className="text-xs text-[var(--muted)]">
                            {post.handle}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${post.badgeTone}`}
                          >
                            {post.badge}
                          </span>
                        </div>
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[var(--muted)]">
                          <span>{post.subtitle}</span>
                          <span>·</span>
                          <MapPin className="h-3 w-3 shrink-0 text-[var(--blue)]" />
                          <span>{post.neighborhood}</span>
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {post.isOwnPost ? (
                        <button
                          type="button"
                          onClick={() => deleteUserPostV2(post.id)}
                          aria-label="Delete uploaded post"
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--white)] px-3 text-xs font-semibold text-[var(--danger)] transition-colors hover:bg-[var(--danger-soft)]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleToggleFollow(post.handle)}
                          className={`inline-flex min-h-[48px] items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-colors ${
                            isFollowed
                              ? "border border-[var(--line)] bg-[var(--sage)] text-[var(--ink)]"
                              : "bg-[var(--ink)] text-white hover:bg-[var(--ink-hover)]"
                          }`}
                        >
                          {isFollowed ? (
                            <>
                              <UserCheck className="h-3.5 w-3.5 text-[var(--blue)]" />
                              <span>Following</span>
                            </>
                          ) : (
                            <>
                              <UserPlus className="h-3.5 w-3.5" />
                              <span>Follow</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  <p className="mt-3.5 text-sm leading-relaxed text-[var(--ink)]">
                    {post.caption}
                  </p>

                  {post.hashtags.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {post.hashtags.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => {
                            setSearchOpen(true);
                            setSearchQuery(tag.replace("#", ""));
                          }}
                          className="text-xs font-semibold text-[var(--muted)] hover:text-[var(--ink)] hover:underline"
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                  )}

                  <p className="mt-1.5 text-[11px] text-[var(--muted)]">
                    {post.timeAgo}
                  </p>

                  {post.mediaUrl && (
                    <div className="relative mt-3 overflow-hidden rounded-[16px] border border-[var(--sage)] bg-[var(--ink)]">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={post.mediaUrl}
                        alt={`${post.author}’s moment`}
                        className={`w-full object-cover transition-transform duration-300 ${
                          galleryMode ? "h-44" : "h-64"
                        } ${isClipPlaying ? "scale-105" : ""}`}
                      />
                      {post.isClip && (
                        <button
                          type="button"
                          onClick={() =>
                            setPlayingClipId(isClipPlaying ? null : post.id)
                          }
                          className="absolute bottom-3 left-3 inline-flex min-h-[48px] items-center gap-1.5 rounded-full bg-[var(--ink)] px-4 text-xs font-semibold text-white backdrop-blur-sm"
                        >
                          <Play className="h-3.5 w-3.5 text-[var(--blue)]" />
                          <span>
                            {isClipPlaying ? "Playing 15s Clip…" : "Preview Clip"}
                          </span>
                        </button>
                      )}
                    </div>
                  )}

                  {post.replies.length > 0 && (
                    <div className="mt-3 space-y-1.5 border-l-2 border-[var(--line)] pl-3">
                      {post.replies.map((reply) => (
                        <p key={reply.id} className="text-xs text-[var(--muted)]">
                          <span className="font-semibold text-[var(--ink)]">
                            {reply.author}:
                          </span>{" "}
                          {reply.text}
                        </p>
                      ))}
                    </div>
                  )}

                  <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--sage)] pt-3">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleLike(post.id)}
                        className={`inline-flex min-h-[48px] items-center gap-1.5 rounded-[12px] px-3 text-xs font-semibold transition-colors ${
                          isLiked
                            ? "bg-[var(--magenta-soft)] text-[var(--ink)]"
                            : "bg-[var(--sage)] text-[var(--muted)] hover:bg-[var(--sage)]"
                        }`}
                      >
                        <Heart
                          className={`h-4 w-4 ${
                            isLiked ? "fill-[var(--magenta)] text-[var(--magenta)]" : ""
                          }`}
                        />
                        <span>{likeCount}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setOpenReplyPostId(replyOpen ? null : post.id)
                        }
                        className="inline-flex min-h-[48px] items-center gap-1.5 rounded-[12px] bg-[var(--sage)] px-3 text-xs font-semibold text-[var(--muted)] transition-colors hover:bg-[var(--sage)] hover:text-[var(--ink)]"
                      >
                        <MessageCircle className="h-4 w-4" />
                        <span>{post.replies.length}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSharePost(post)}
                        aria-label="Share post"
                        className="inline-flex min-h-[48px] items-center gap-1.5 rounded-[12px] bg-[var(--sage)] px-3 text-xs font-semibold text-[var(--muted)] transition-colors hover:bg-[var(--sage)] hover:text-[var(--ink)]"
                      >
                        <Share2 className="h-4 w-4" />
                        <span>{post.shares}</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleSave(post.id)}
                        aria-label={isSaved ? "Remove bookmark" : "Bookmark post"}
                        className={`inline-flex min-h-[48px] min-w-[48px] items-center justify-center rounded-[12px] transition-colors ${
                          isSaved
                            ? "bg-[var(--lime-soft)] text-[var(--ink)]"
                            : "bg-[var(--sage)] text-[var(--muted)] hover:bg-[var(--sage)]"
                        }`}
                      >
                        <Bookmark
                          className={`h-4 w-4 ${isSaved ? "fill-[var(--ink)]" : ""}`}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setOpenReplyPostId(replyOpen ? null : post.id)
                        }
                        className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--sage)] px-4 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--lime-soft)]"
                      >
                        <span>{post.replies.length} Reply</span>
                      </button>
                      {post.conversationId && (
                        <Link
                          href={`/chats?id=${encodeURIComponent(post.conversationId)}`}
                          className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full bg-[var(--ink)] px-4 text-xs font-semibold text-white transition-colors hover:bg-[var(--ink-hover)]"
                        >
                          <Send className="h-3.5 w-3.5 text-[var(--lime)]" />
                          <span>Message</span>
                        </Link>
                      )}
                    </div>
                  </div>

                  {replyOpen && (
                    <div className="mt-3 flex gap-2">
                      <input
                        type="text"
                        value={replyDrafts[post.id] ?? ""}
                        onChange={(e) =>
                          setReplyDrafts((prev) => ({
                            ...prev,
                            [post.id]: e.target.value,
                          }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            submitReply(post.id);
                          }
                        }}
                        placeholder={`Reply to ${post.author}...`}
                        className="date2-input-base flex-1"
                      />
                      <button
                        type="button"
                        onClick={() => submitReply(post.id)}
                        className="inline-flex min-h-[48px] items-center justify-center rounded-[12px] bg-[var(--ink)] px-4 text-xs font-semibold text-white hover:bg-[var(--ink-hover)]"
                      >
                        Send
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        </section>

        {/* Connected Quick-Access Grid for Discovery Filters, Prompts & Subscription */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <Link
            href="/discovery-preferences"
            className="flex min-h-[96px] items-center justify-between rounded-[18px] border border-[var(--line)] bg-white p-5 transition-all hover:border-[var(--ink)]"
          >
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
                DISCOVERY FILTERS
              </p>
              <p className="mt-1 text-sm font-semibold text-[var(--ink)]">
                Within {distanceKm} km · Ages {ageRange}
              </p>
            </div>
            <SlidersHorizontal className="h-5 w-5 text-[var(--muted)]" />
          </Link>

          <Link
            href="/profile/prompts"
            className="flex min-h-[96px] items-center justify-between rounded-[18px] border border-[var(--line)] bg-white p-5 transition-all hover:border-[var(--ink)]"
          >
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
                PROFILE PROMPT{user?.username ? ` · @${user.username}` : ""}
              </p>
              <p className="mt-1 text-sm font-semibold text-[var(--ink)]">
                {promptQuestion}
              </p>
            </div>
            <ChevronRight className="h-5 w-5 text-[var(--muted)]" />
          </Link>

          <Link
            href="/plans"
            className="flex min-h-[96px] items-center justify-between rounded-[18px] border border-[#B8DDF0] bg-[#E8F4F8] p-5 transition-all hover:border-[#1C2134]"
          >
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#4F39CE]">
                SUBSCRIPTION &amp; BILLING
              </p>
              <p className="mt-1 text-sm font-semibold text-[#1C2134]">
                {summaryLabel}
              </p>
            </div>
            <CreditCard className="h-5 w-5 shrink-0 text-[#4F39CE]" />
          </Link>
        </div>
        {/* Post Upload / Composer Modal */}
        <PostComposerModal
          open={postComposerOpen}
          authorName={user?.username || "You"}
          authorHandle={
            user?.username ? `@${user.username.toLowerCase()}` : "@you"
          }
          onClose={() => setPostComposerOpen(false)}
        />
      </div>
    </AppShellV2>
  );
}
