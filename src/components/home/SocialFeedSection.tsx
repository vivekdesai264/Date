"use client";

import React, { useState } from "react";
import {
  Bookmark,
  Heart,
  ImagePlus,
  MessageCircle,
  MoreHorizontal,
  Plus,
  Reply,
  Search,
  Send,
  X,
} from "lucide-react";

interface StoryItem {
  id: string;
  username: string;
  avatarUrl: string;
  isSelf?: boolean;
  isLive?: boolean;
  ringColor: string;
}

interface FeedPost {
  id: string;
  username: string;
  subtitle: string;
  avatarUrl: string;
  caption: string;
  hashtags: string[];
  timeAgo: string;
  imageUrl: string;
  likesCount: number;
  likesLabel: string;
  commentsCount: number;
  sharesCount: number;
  repliesCount: number;
  category: "for-you" | "following" | "clips";
}

const STORIES: StoryItem[] = [
  {
    id: "story-self",
    username: "Your Story",
    avatarUrl:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=240&q=80",
    isSelf: true,
    ringColor: "border-[#E5E0E5]",
  },
  {
    id: "story-1",
    username: "alexinspo",
    avatarUrl:
      "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=240&q=80",
    isLive: true,
    ringColor: "border-[#E11D48]",
  },
  {
    id: "story-2",
    username: "soflacreates",
    avatarUrl:
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=240&q=80",
    ringColor: "border-[#16A34A]",
  },
  {
    id: "story-3",
    username: "nicoletriller",
    avatarUrl:
      "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=240&q=80",
    ringColor: "border-[#2ED8C8]",
  },
  {
    id: "story-4",
    username: "aarya",
    avatarUrl:
      "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=crop&w=240&q=80",
    ringColor: "border-[#F59E0B]",
  },
  {
    id: "story-5",
    username: "zayan",
    avatarUrl:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=240&q=80",
    ringColor: "border-[#1A5FD9]",
  },
];

const INITIAL_POSTS: FeedPost[] = [
  {
    id: "post-1",
    username: "alexinspo",
    subtitle: "Suggested for you",
    avatarUrl:
      "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=240&q=80",
    caption:
      "In 2026, there will be a variety of new fashion trends coming your way and golden hour walks with the crew...",
    hashtags: [
      "#napoleonhill",
      "#goals",
      "#inspiration",
      "#motivation",
      "#date2",
    ],
    timeAgo: "1 days ago",
    imageUrl:
      "https://images.unsplash.com/photo-1529156069898-49953e39b3ac?auto=format&fit=crop&w=900&q=80",
    likesCount: 30200,
    likesLabel: "30.2k",
    commentsCount: 220,
    sharesCount: 3,
    repliesCount: 17,
    category: "for-you",
  },
  {
    id: "post-2",
    username: "sofiacreates",
    subtitle: "2 km away • Verified",
    avatarUrl:
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=240&q=80",
    caption:
      "Who loves artisanal gelato and vinyl records as much as I do? Looking for a weekend coffee & crate-digging buddy.",
    hashtags: ["#vinyl", "#gelato", "#indie", "#date2"],
    timeAgo: "3 hours ago",
    imageUrl:
      "https://images.unsplash.com/photo-1511671782779-c97d3d27a1d4?auto=format&fit=crop&w=900&q=80",
    likesCount: 1420,
    likesLabel: "1.4k",
    commentsCount: 48,
    sharesCount: 9,
    repliesCount: 12,
    category: "following",
  },
  {
    id: "post-3",
    username: "nicoletriller",
    subtitle: "Clips • Trending",
    avatarUrl:
      "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=240&q=80",
    caption:
      "Sunday morning matcha & ceramics studio session. Nothing beats slow mornings and handmade mugs.",
    hashtags: ["#ceramics", "#matcha", "#slowliving", "#date2"],
    timeAgo: "5 hours ago",
    imageUrl:
      "https://images.unsplash.com/photo-1565193566173-7a0ee3dbe261?auto=format&fit=crop&w=900&q=80",
    likesCount: 4810,
    likesLabel: "4.8k",
    commentsCount: 95,
    sharesCount: 14,
    repliesCount: 21,
    category: "clips",
  },
];

interface SocialFeedSectionProps {
  isDark?: boolean;
  onOpenChat?: () => void;
  onOpenMatch?: () => void;
}

export function SocialFeedSection({
  isDark = false,
  onOpenChat,
}: SocialFeedSectionProps) {
  const [feedTab, setFeedTab] = useState<"for-you" | "following" | "clips">(
    "for-you"
  );
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [followedUsers, setFollowedUsers] = useState<string[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [showSearch, setShowSearch] = useState(false);
  const [activeStory, setActiveStory] = useState<StoryItem | null>(null);

  const visiblePosts = INITIAL_POSTS.filter((post) => {
    const matchesTab =
      feedTab === "for-you" ? true : post.category === feedTab;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      post.username.toLowerCase().includes(q) ||
      post.caption.toLowerCase().includes(q) ||
      post.hashtags.some((tag) => tag.toLowerCase().includes(q));
    return matchesTab && matchesQuery;
  });

  const toggleLike = (postId: string) => {
    setLikedIds((prev) =>
      prev.includes(postId)
        ? prev.filter((id) => id !== postId)
        : [...prev, postId]
    );
  };

  const toggleFollow = (username: string) => {
    setFollowedUsers((prev) =>
      prev.includes(username)
        ? prev.filter((u) => u !== username)
        : [...prev, username]
    );
  };

  return (
    <div className="mx-auto w-full max-w-2xl space-y-4 font-sans">
      {/* Top Feed Actions */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h1
            className={`text-[20px] font-extrabold tracking-tight ${
              isDark ? "text-white" : "text-[#2A2230]"
            }`}
          >
            Feed
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowSearch((prev) => !prev)}
            aria-label="Search feed"
            className={`inline-flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${
              isDark
                ? "border-[#2A304A] bg-[#16182A] text-white hover:bg-[#22283F]"
                : "border-[#E5E0E5] bg-white text-[#2A2230] hover:bg-[#EFEAF0]"
            }`}
          >
            <Search className="h-4 w-4" />
          </button>

          <button
            type="button"
            aria-label="Create post"
            className={`relative inline-flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${
              isDark
                ? "border-[#2A304A] bg-[#16182A] text-white hover:bg-[#22283F]"
                : "border-[#E5E0E5] bg-white text-[#2A2230] hover:bg-[#EFEAF0]"
            }`}
          >
            <ImagePlus className="h-4 w-4" />
            <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#E11D48]" />
          </button>

          {onOpenChat && (
            <button
              type="button"
              onClick={onOpenChat}
              aria-label="Open messages"
              className={`relative inline-flex h-10 w-10 items-center justify-center rounded-full border transition-colors ${
                isDark
                  ? "border-[#2A304A] bg-[#16182A] text-white hover:bg-[#22283F]"
                  : "border-[#E5E0E5] bg-white text-[#2A2230] hover:bg-[#EFEAF0]"
              }`}
            >
              <MessageCircle className="h-4 w-4" />
              <span className="absolute -right-1 -top-1 rounded-full bg-[#E11D48] px-1.5 py-0.5 text-[10px] font-bold leading-none text-white">
                9+
              </span>
            </button>
          )}
        </div>
      </div>

      {showSearch && (
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search creators, hashtags, or posts..."
          className={`h-11 w-full rounded-full border px-4 text-[14px] focus:outline-none ${
            isDark
              ? "border-[#2A304A] bg-[#16182A] text-white placeholder:text-white/50"
              : "border-[#E5E0E5] bg-white text-[#2A2230] placeholder:text-[#6E6570]"
          }`}
        />
      )}

      {/* Stories Rail */}
      <div className="flex items-start gap-4 overflow-x-auto pb-1">
        {STORIES.map((story) => (
          <button
            key={story.id}
            type="button"
            onClick={() => setActiveStory(story)}
            className="flex w-[68px] shrink-0 flex-col items-center gap-1.5 text-center"
          >
            <div className="relative">
              <div
                className={`h-16 w-16 overflow-hidden rounded-full border-2 p-0.5 ${story.ringColor}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={story.avatarUrl}
                  alt={story.username}
                  className="h-full w-full rounded-full object-cover"
                />
              </div>

              {story.isSelf && (
                <span className="absolute bottom-0 right-0 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white bg-[#E11D48] text-white">
                  <Plus className="h-3 w-3" strokeWidth={3} />
                </span>
              )}

              {story.isLive && (
                <span className="absolute -top-1 left-1/2 -translate-x-1/2 rounded-full bg-[#E11D48] px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                  LIVE
                </span>
              )}
            </div>

            <span
              className={`w-full truncate text-[12px] font-medium ${
                isDark ? "text-white/80" : "text-[#2A2230]"
              }`}
            >
              {story.username}
            </span>
          </button>
        ))}
      </div>

      {/* Feed Tabs */}
      <div
        className={`flex items-center gap-6 border-b ${
          isDark ? "border-[#2A304A]" : "border-[#E5E0E5]"
        }`}
      >
        {(
          [
            { id: "for-you", label: "For you" },
            { id: "following", label: "Following" },
            { id: "clips", label: "Clips" },
          ] as const
        ).map((tab) => {
          const active = feedTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFeedTab(tab.id)}
              className={`relative pb-2.5 text-[15px] font-bold transition-colors ${
                active
                  ? isDark
                    ? "text-white"
                    : "text-[#2A2230]"
                  : isDark
                    ? "text-white/50 hover:text-white/80"
                    : "text-[#6E6570] hover:text-[#2A2230]"
              }`}
            >
              {tab.label}
              {active && (
                <span
                  className={`absolute bottom-0 left-0 right-0 h-0.5 rounded-full ${
                    isDark ? "bg-white" : "bg-[#2A2230]"
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Posts List */}
      <div className="space-y-6">
        {visiblePosts.map((post) => {
          const isLiked = likedIds.includes(post.id);
          const isFollowing = followedUsers.includes(post.username);
          return (
            <article
              key={post.id}
              className={`overflow-hidden rounded-[22px] border p-4 shadow-sm ${
                isDark
                  ? "border-[#2A304A] bg-[#16182A]"
                  : "border-[#E5E0E5] bg-white"
              }`}
            >
              {/* Post Header */}
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="h-11 w-11 overflow-hidden rounded-full border border-[#E5E0E5]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={post.avatarUrl}
                      alt={post.username}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div>
                    <p
                      className={`text-[14px] font-bold ${
                        isDark ? "text-white" : "text-[#2A2230]"
                      }`}
                    >
                      {post.username}
                    </p>
                    <p
                      className={`text-[12px] ${
                        isDark ? "text-white/60" : "text-[#6E6570]"
                      }`}
                    >
                      {post.subtitle}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleFollow(post.username)}
                    className={`rounded-full px-4 py-1.5 text-[13px] font-bold transition-colors ${
                      isFollowing
                        ? "border border-[#E5E0E5] bg-[#EFEAF0] text-[#2A2230]"
                        : "bg-[#2A2230] text-white hover:opacity-90"
                    }`}
                  >
                    {isFollowing ? "Following" : "Follow"}
                  </button>
                  <button
                    type="button"
                    aria-label="Post options"
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-full ${
                      isDark
                        ? "text-white/60 hover:bg-white/10"
                        : "text-[#6E6570] hover:bg-[#EFEAF0]"
                    }`}
                  >
                    <MoreHorizontal className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* Caption & Hashtags */}
              <div className="mt-3 space-y-1.5">
                <p
                  className={`text-[14px] leading-relaxed ${
                    isDark ? "text-white/90" : "text-[#2A2230]"
                  }`}
                >
                  {post.caption}
                </p>
                <p className="flex flex-wrap gap-1.5 text-[13px] font-medium text-[#1A5FD9]">
                  {post.hashtags.map((tag) => (
                    <span key={tag}>{tag}</span>
                  ))}
                </p>
                <p
                  className={`text-[11px] ${
                    isDark ? "text-white/50" : "text-[#6E6570]"
                  }`}
                >
                  {post.timeAgo}
                </p>
              </div>

              {/* Post Image */}
              <div className="mt-3 overflow-hidden rounded-[18px] bg-[#EFEAF0]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={post.imageUrl}
                  alt={post.caption}
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>

              {/* Engagement Row */}
              <div className="mt-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => toggleLike(post.id)}
                    className={`inline-flex items-center gap-1.5 text-[13px] font-semibold ${
                      isLiked
                        ? "text-[#E11D48]"
                        : isDark
                          ? "text-white/80"
                          : "text-[#2A2230]"
                    }`}
                  >
                    <Heart
                      className={`h-4 w-4 ${isLiked ? "fill-current" : ""}`}
                    />
                    <span>{post.likesLabel}</span>
                  </button>

                  <button
                    type="button"
                    className={`inline-flex items-center gap-1.5 text-[13px] font-semibold ${
                      isDark ? "text-white/80" : "text-[#2A2230]"
                    }`}
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>{post.commentsCount}</span>
                  </button>

                  <button
                    type="button"
                    className={`inline-flex items-center gap-1.5 text-[13px] font-semibold ${
                      isDark ? "text-white/80" : "text-[#2A2230]"
                    }`}
                  >
                    <Send className="h-4 w-4" />
                    <span>{post.sharesCount}</span>
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#EFECE3] px-3.5 py-1.5 text-[12px] font-bold text-[#2A2230] hover:bg-[#E5E0E5]"
                  >
                    <Reply className="h-3.5 w-3.5" />
                    <span>{post.repliesCount} Reply</span>
                  </button>
                  <button
                    type="button"
                    aria-label="Save post"
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-full ${
                      isDark
                        ? "text-white/70 hover:bg-white/10"
                        : "text-[#6E6570] hover:bg-[#EFEAF0]"
                    }`}
                  >
                    <Bookmark className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      {/* Story Modal Preview */}
      {activeStory && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="relative w-full max-w-sm overflow-hidden rounded-[24px] bg-[#16182A] text-white shadow-2xl">
            <div className="flex items-center justify-between p-4">
              <div className="flex items-center gap-2.5">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={activeStory.avatarUrl}
                  alt={activeStory.username}
                  className="h-9 w-9 rounded-full object-cover"
                />
                <span className="text-[14px] font-bold">
                  {activeStory.username}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setActiveStory(null)}
                aria-label="Close story"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={activeStory.avatarUrl}
              alt={activeStory.username}
              className="aspect-[3/4] w-full object-cover"
            />
          </div>
        </div>
      )}
    </div>
  );
}
