"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Bookmark,
  CalendarHeart,
  ChevronRight,
  Film,
  Gamepad2,
  Heart,
  LayoutGrid,
  MapPin,
  MessageCircle,
  PauseCircle,
  Play,
  Search,
  Send,
  Share2,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
  UserPlus,
  X,
} from "lucide-react";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import { ActiveFriendsRail } from "@/components/home/ActiveFriendsRail";
import {
  addUserStoryV2,
  readDatePlansV2,
  readDiscoveryPausedV2,
  readDiscoveryPreferencesV2,
  readFeedBookmarksV2,
  readFeedLikesV2,
  readFeedRepliesV2,
  readFollowedHandlesV2,
  readGameSummariesV2,
  readProfilePromptV2,
  readUserStoriesV2,
  toggleFollowedHandleV2,
  writeFeedBookmarksV2,
  writeFeedLikesV2,
  writeFeedRepliesV2,
  type UserStoryV2,
} from "@/lib/v2/date2V2State";
import type { AuthUser } from "@/services/auth/types";
import { chatService, type ChatConversation } from "@/services/chat/chatService";

type FeedTabKey = "for_you" | "following" | "clips";

interface FeedPost {
  id: string;
  author: string;
  handle: string;
  avatarUrl: string;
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
  likes: number;
  shares: number;
  replies: { id: string; author: string; text: string }[];
  conversationId?: string;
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
    badgeTone: "bg-[#D6EEF8] text-[#1C2134]",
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
    badgeTone: "bg-[#F8A46A]/30 text-[#1C2134]",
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
    badgeTone: "bg-[#EE78A4]/25 text-[#1C2134]",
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
  const router = useRouter();
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [paused, setPaused] = useState(false);
  const [distanceKm, setDistanceKm] = useState(15);
  const [ageRange, setAgeRange] = useState("23–31");
  const [latestGameText, setLatestGameText] = useState(
    "Play a quick icebreaker with a match."
  );
  const [activePlanTitle, setActivePlanTitle] = useState<string | null>(null);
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
  const [userStories, setUserStories] = useState<UserStoryV2[]>([]);
  const [storyComposerOpen, setStoryComposerOpen] = useState(false);
  const [storyCaptionDraft, setStoryCaptionDraft] = useState("");
  const [storyImageDraft, setStoryImageDraft] = useState<string | undefined>(
    undefined
  );

  useEffect(() => {
    const controller = new AbortController();
    chatService
      .getConversations(controller.signal)
      .then((res) => {
        setConversations(res.conversations ?? []);
      })
      .catch(() => {
        // Non-blocking
      });

    setPaused(readDiscoveryPausedV2());
    const prefs = readDiscoveryPreferencesV2();
    setDistanceKm(prefs.distanceKm);
    setAgeRange(`${prefs.ageMin}–${prefs.ageMax}`);

    const games = readGameSummariesV2();
    if (games[0]) {
      setLatestGameText(
        `Last played with ${games[0].partnerName} · ${games[0].score} of ${games[0].total}`
      );
    }

    const plans = Object.values(readDatePlansV2());
    if (plans[0]) {
      setActivePlanTitle(`${plans[0].title} · ${plans[0].dateTimeLabel}`);
    }

    const prompt = readProfilePromptV2();
    setPromptQuestion(prompt.question);

    setUserStories(readUserStoriesV2());
    setFollowedHandles(readFollowedHandlesV2());
    setLikedPostIds(readFeedLikesV2());
    setSavedPostIds(readFeedBookmarksV2());
    const savedReplies = readFeedRepliesV2();
    if (Object.keys(savedReplies).length > 0) {
      setPosts((prev) =>
        prev.map((p) =>
          savedReplies[p.id]
            ? { ...p, replies: [...p.replies, ...savedReplies[p.id]] }
            : p
        )
      );
    }

    return () => controller.abort();
  }, []);

  const primaryChat =
    conversations.find((c) => c.unreadCount > 0) ?? conversations[0] ?? null;

  const chatSubtitle = primaryChat
    ? primaryChat.unreadCount > 0
      ? `You have a new message from ${primaryChat.participant.name}.`
      : `${primaryChat.participant.name}: ${primaryChat.lastMessage ?? "Open conversation"}`
    : "Start a conversation with a match.";

  const totalUnreadCount = conversations.reduce(
    (sum, c) => sum + (c.unreadCount || 0),
    0
  );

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

  const handlePublishStory = () => {
    const trimmed = storyCaptionDraft.trim();
    if (!trimmed && !storyImageDraft) return;
    const next = addUserStoryV2({
      id: `story-${Date.now()}`,
      author: user?.username ? `@${user.username}` : "You",
      caption: trimmed || "Out & about right now ✨",
      moodColor: "#D6EEF8",
      imageUrl: storyImageDraft,
      createdAt: new Date().toISOString(),
    });
    setUserStories(next);
    setStoryCaptionDraft("");
    setStoryImageDraft(undefined);
    setStoryComposerOpen(false);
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
      subtitle="Meet someone, pick up a chat, or browse lifestyle stories."
      rightSlot={
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSearchOpen((o) => !o)}
            aria-label="Search feed"
            className={`inline-flex h-12 w-12 items-center justify-center rounded-full border transition-colors ${
              searchOpen
                ? "border-[#1C2134] bg-[#1C2134] text-white"
                : "border-[#B8DDF0] bg-white text-[#1C2134] hover:bg-[#E8F4F8]"
            }`}
          >
            <Search className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => setGalleryMode((g) => !g)}
            aria-label="Toggle gallery media view"
            className={`inline-flex h-12 w-12 items-center justify-center rounded-full border transition-colors ${
              galleryMode
                ? "border-[#1C2134] bg-[#D6EEF8] text-[#1C2134]"
                : "border-[#B8DDF0] bg-white text-[#1C2134] hover:bg-[#E8F4F8]"
            }`}
          >
            <LayoutGrid className="h-4 w-4" />
          </button>
          <Link
            href="/chats"
            aria-label="Open chats"
            className="relative inline-flex h-12 w-12 items-center justify-center rounded-full border border-[#B8DDF0] bg-white text-[#1C2134] hover:bg-[#E8F4F8]"
          >
            <MessageCircle className="h-4 w-4" />
            {totalUnreadCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#EE78A4] px-1 text-[10px] font-bold text-[#1C2134]">
                {totalUnreadCount}
              </span>
            )}
          </Link>
        </div>
      }
    >
      <div className="space-y-6">
        {paused && (
          <div className="flex flex-col gap-3 rounded-[16px] border border-[#C6A0FF] bg-[#C6A0FF]/15 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <PauseCircle className="mt-0.5 h-5 w-5 shrink-0 text-[#1C2134]" />
              <div>
                <p className="text-sm font-semibold text-[#1C2134]">
                  Discovery is paused
                </p>
                <p className="text-xs text-[#505A78]">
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
          <div className="flex items-center gap-2 rounded-[16px] border border-[#B8DDF0] bg-white px-4 py-2 shadow-sm">
            <Search className="h-4 w-4 shrink-0 text-[#505A78]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search stories, neighborhoods, or vibes..."
              className="min-h-[44px] flex-1 bg-transparent text-sm text-[#1C2134] placeholder:text-[#6B6D80] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#505A78] hover:bg-[#E8F4F8]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        )}

        {shareToast && (
          <div className="rounded-[14px] border border-[#B8DDF0] bg-[#D6EEF8] px-4 py-2.5 text-xs font-semibold text-[#1C2134]">
            {shareToast}
          </div>
        )}

        {/* Stories / Active Friends Rail */}
        <ActiveFriendsRail
          userStories={userStories}
          onOpenStoryComposer={() => setStoryComposerOpen(true)}
          onQuickChat={(friend) => {
            const target = friend.conversationId
              ? `/chats?id=${encodeURIComponent(friend.conversationId)}`
              : "/chats";
            router.push(target);
          }}
          onInviteToDatePlanner={() => {
            router.push("/date-planner");
          }}
        />

        {/* Feed Hub: Underlined For you / Following / Clips tabs + Social Cards */}
        <section className="space-y-4">
          <div
            role="tablist"
            aria-label="Feed categories"
            className="flex items-center gap-6 border-b border-[#B8DDF0]/70 px-1"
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
                  className={`relative min-h-[48px] px-1 text-sm font-semibold transition-colors ${
                    active
                      ? "text-[#1C2134]"
                      : "text-[#6B6D80] hover:text-[#1C2134]"
                  }`}
                >
                  {tab.key === "clips" && (
                    <Film className="mr-1.5 inline h-3.5 w-3.5" />
                  )}
                  {tab.label}
                  {active && (
                    <span className="absolute inset-x-0 bottom-0 h-[3px] rounded-full bg-[#1C2134]" />
                  )}
                </button>
              );
            })}
          </div>

          <div
            className={
              galleryMode
                ? "grid grid-cols-1 gap-4 sm:grid-cols-2"
                : "space-y-3.5"
            }
          >
            {visiblePosts.length === 0 && (
              <div className="rounded-[16px] border border-[#E8F4F8] bg-[#FBFBFB] p-6 text-center text-sm text-[#505A78]">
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
                  className="rounded-[24px] border border-[#B8DDF0]/70 bg-white p-5 shadow-sm transition-colors hover:border-[#B8DDF0]"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={post.avatarUrl}
                        alt={post.author}
                        className="h-11 w-11 rounded-full object-cover ring-2 ring-[#E8F4F8]"
                      />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-[#1C2134]">
                            {post.author}
                          </span>
                          <span className="text-xs text-[#6B6D80]">
                            {post.handle}
                          </span>
                        </div>
                        <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[#6B6D80]">
                          <span>{post.subtitle}</span>
                          <span>·</span>
                          <MapPin className="h-3 w-3 text-[#2ED8C8]" />
                          <span>{post.neighborhood}</span>
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleFollow(post.handle)}
                        className={`inline-flex min-h-[48px] items-center gap-1.5 rounded-full px-4 text-xs font-semibold transition-colors ${
                          isFollowed
                            ? "border border-[#B8DDF0] bg-[#E8F4F8] text-[#1C2134]"
                            : "bg-[#1C2134] text-white hover:bg-[#2A304A]"
                        }`}
                      >
                        {isFollowed ? (
                          <>
                            <UserCheck className="h-3.5 w-3.5 text-[#2ED8C8]" />
                            <span>Following</span>
                          </>
                        ) : (
                          <>
                            <UserPlus className="h-3.5 w-3.5" />
                            <span>Follow</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>

                  <p className="mt-3.5 text-sm leading-relaxed text-[#1C2134]">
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
                          className="text-xs font-semibold text-[#505A78] hover:text-[#1C2134] hover:underline"
                        >
                          {tag}
                        </button>
                      ))}
                    </div>
                  )}

                  <p className="mt-1.5 text-[11px] text-[#6B6D80]">
                    {post.timeAgo}
                  </p>

                  {post.mediaUrl && (
                    <div className="relative mt-3 overflow-hidden rounded-[16px] border border-[#E8F4F8] bg-[#1C2134]">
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
                          className="absolute bottom-3 left-3 inline-flex min-h-[48px] items-center gap-1.5 rounded-full bg-[#1C2134]/90 px-4 text-xs font-semibold text-white backdrop-blur-sm"
                        >
                          <Play className="h-3.5 w-3.5 text-[#2ED8C8]" />
                          <span>
                            {isClipPlaying ? "Playing 15s Clip…" : "Preview Clip"}
                          </span>
                        </button>
                      )}
                    </div>
                  )}

                  {post.replies.length > 0 && (
                    <div className="mt-3 space-y-1.5 border-l-2 border-[#B8DDF0] pl-3">
                      {post.replies.map((reply) => (
                        <p key={reply.id} className="text-xs text-[#505A78]">
                          <span className="font-semibold text-[#1C2134]">
                            {reply.author}:
                          </span>{" "}
                          {reply.text}
                        </p>
                      ))}
                    </div>
                  )}

                  <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-[#E8F4F8] pt-3">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => toggleLike(post.id)}
                        className={`inline-flex min-h-[48px] items-center gap-1.5 rounded-[12px] px-3 text-xs font-semibold transition-colors ${
                          isLiked
                            ? "bg-[#EE78A4]/20 text-[#1C2134]"
                            : "bg-[#F6F6F3] text-[#505A78] hover:bg-[#E8F4F8]"
                        }`}
                      >
                        <Heart
                          className={`h-4 w-4 ${
                            isLiked ? "fill-[#EE78A4] text-[#EE78A4]" : ""
                          }`}
                        />
                        <span>{likeCount}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          setOpenReplyPostId(replyOpen ? null : post.id)
                        }
                        className="inline-flex min-h-[48px] items-center gap-1.5 rounded-[12px] bg-[#F6F6F3] px-3 text-xs font-semibold text-[#505A78] transition-colors hover:bg-[#E8F4F8] hover:text-[#1C2134]"
                      >
                        <MessageCircle className="h-4 w-4" />
                        <span>{post.replies.length}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleSharePost(post)}
                        aria-label="Share post"
                        className="inline-flex min-h-[48px] items-center gap-1.5 rounded-[12px] bg-[#F6F6F3] px-3 text-xs font-semibold text-[#505A78] transition-colors hover:bg-[#E8F4F8] hover:text-[#1C2134]"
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
                            ? "bg-[#D6EEF8] text-[#1C2134]"
                            : "bg-[#F6F6F3] text-[#505A78] hover:bg-[#E8F4F8]"
                        }`}
                      >
                        <Bookmark
                          className={`h-4 w-4 ${isSaved ? "fill-[#1C2134]" : ""}`}
                        />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setOpenReplyPostId(replyOpen ? null : post.id)
                        }
                        className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-[#B8DDF0] bg-[#E8F4F8] px-4 text-xs font-semibold text-[#1C2134] hover:bg-[#D6EEF8]"
                      >
                        <span>{post.replies.length} Reply</span>
                      </button>
                      {post.conversationId && (
                        <Link
                          href={`/chats?id=${encodeURIComponent(post.conversationId)}`}
                          className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full bg-[#1C2134] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#2A304A]"
                        >
                          <Send className="h-3.5 w-3.5 text-[#7DE8E8]" />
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
                        className="inline-flex min-h-[48px] items-center justify-center rounded-[12px] bg-[#1C2134] px-4 text-xs font-semibold text-white hover:bg-[#2A304A]"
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

        {/* Connected Quick-Access Grid for Date Planner, Subscription Plans, Filters & Prompts */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Link
            href="/date-planner"
            className="flex min-h-[104px] flex-col justify-between rounded-[16px] border border-[#F8A46A]/60 bg-[#F8A46A]/15 p-5 transition-all hover:border-[#1C2134]"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#505A78]">
                DATE PLANNER
              </span>
              <CalendarHeart className="h-5 w-5 text-[#1C2134]" />
            </div>
            <div className="mt-3">
              <p className="text-base font-semibold text-[#1C2134]">
                {activePlanTitle ?? "Make it a date."}
              </p>
              <p className="mt-0.5 text-xs text-[#505A78]">
                Build a plan with neighborhood, budget, and vibe.
              </p>
            </div>
          </Link>

          <Link
            href="/plans"
            className="flex min-h-[104px] flex-col justify-between rounded-[16px] border border-[#B8DDF0] bg-[#E8F4F8] p-5 transition-all hover:border-[#1C2134]"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#505A78]">
                SUBSCRIPTION PLANS
              </span>
              <Sparkles className="h-5 w-5 text-[#1C2134]" />
            </div>
            <div className="mt-3">
              <p className="text-base font-semibold text-[#1C2134]">
                ₹50 / ₹100 Micro-Plans
              </p>
              <p className="mt-0.5 text-xs text-[#505A78]">
                UPI AutoPay &amp; ₹29–₹49 pay-per-plan boosts.
              </p>
            </div>
          </Link>

          <Link
            href="/discovery-preferences"
            className="flex min-h-[96px] items-center justify-between rounded-[18px] border border-[#EAE7DF] bg-white p-5 transition-all hover:border-[#1C2134]"
          >
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#505A78]">
                DISCOVERY FILTERS
              </p>
              <p className="mt-1 text-sm font-semibold text-[#1C2134]">
                Within {distanceKm} km · Ages {ageRange}
              </p>
            </div>
            <SlidersHorizontal className="h-5 w-5 text-[#505A78]" />
          </Link>

          <Link
            href="/profile/prompts"
            className="flex min-h-[96px] items-center justify-between rounded-[18px] border border-[#EAE7DF] bg-white p-5 transition-all hover:border-[#1C2134]"
          >
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#505A78]">
                PROFILE PROMPT{user?.username ? ` · @${user.username}` : ""}
              </p>
              <p className="mt-1 text-sm font-semibold text-[#1C2134]">
                {promptQuestion}
              </p>
            </div>
            <ChevronRight className="h-5 w-5 text-[#505A78]" />
          </Link>
        </div>
        {/* Story Composer Modal */}
        {storyComposerOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Create your story"
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1018]/60 p-4 backdrop-blur-sm"
          >
            <div className="w-full max-w-md rounded-[24px] border border-[#B8DDF0] bg-white p-6 shadow-2xl">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-semibold text-[#1C2134]">
                  Share Your Story
                </h2>
                <button
                  type="button"
                  onClick={() => setStoryComposerOpen(false)}
                  aria-label="Close story composer"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#E8F4F8] text-[#1C2134]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
              <p className="mt-1 text-xs text-[#505A78]">
                Visible for 24 hours to your active connections.
              </p>

              <div className="mt-4 space-y-3">
                <textarea
                  rows={3}
                  value={storyCaptionDraft}
                  onChange={(e) => setStoryCaptionDraft(e.target.value)}
                  placeholder="What are you up to right now? (e.g. Grabbing iced coffee in Indiranagar)"
                  className="date2-input-base"
                />
                <label className="flex min-h-[48px] cursor-pointer items-center justify-center rounded-[14px] border border-dashed border-[#B8DDF0] bg-[#E8F4F8]/60 px-4 text-xs font-semibold text-[#1C2134] hover:bg-[#D6EEF8]">
                  <span>
                    {storyImageDraft ? "Photo attached ✓ (Tap to change)" : "Attach a photo (optional)"}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      const reader = new FileReader();
                      reader.onload = () => {
                        if (typeof reader.result === "string") {
                          setStoryImageDraft(reader.result);
                        }
                      };
                      reader.readAsDataURL(file);
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={handlePublishStory}
                  className="v2-btn-primary w-full"
                >
                  Post to Your Story
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShellV2>
  );
}
