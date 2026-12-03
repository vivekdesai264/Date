"use client";

import React, { useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Hand,
  MapPin,
  MessageCircle,
  Pause,
  Play,
  Plus,
  X,
} from "lucide-react";
import type { UserStoryV2 } from "@/lib/v2/date2V2State";

export interface ActiveFriend {
  id: string;
  name: string;
  status: "Online" | "In a Date" | "At Cafe";
  nearbyLabel?: string;
  storyCaption?: string;
  avatarUrl: string;
  conversationId?: string;
}

export const DEFAULT_ACTIVE_FRIENDS: ActiveFriend[] = [
  {
    id: "friend-1",
    name: "Ananya",
    status: "Online",
    nearbyLabel: "1.2 km · Indiranagar",
    storyCaption: "Pour-over coffee & vinyl browsing this afternoon ☕",
    avatarUrl:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=240&q=80",
    conversationId: "conv-1",
  },
  {
    id: "friend-2",
    name: "Maya",
    status: "At Cafe",
    nearbyLabel: "2.4 km · Bandra West",
    storyCaption: "Sketching by the sea before golden hour 🎨",
    avatarUrl:
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=240&q=80",
    conversationId: "conv-2",
  },
  {
    id: "friend-3",
    name: "Kabir",
    status: "Online",
    nearbyLabel: "3.1 km · Koramangala",
    storyCaption: "Acoustic open mic tonight at 7:30 PM 🎸",
    avatarUrl:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=240&q=80",
    conversationId: "conv-3",
  },
  {
    id: "friend-4",
    name: "Priya",
    status: "In a Date",
    nearbyLabel: "4.0 km · Church St",
    storyCaption: "Checking out the weekend pottery studio ✨",
    avatarUrl:
      "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=240&q=80",
  },
  {
    id: "friend-5",
    name: "Zoe",
    status: "Online",
    nearbyLabel: "1.8 km · Nearby",
    storyCaption: "Looking for a board-game café buddy tonight 🎲",
    avatarUrl:
      "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=crop&w=240&q=80",
  },
];

interface ActiveFriendsRailProps {
  isDark?: boolean;
  userStories?: UserStoryV2[];
  onOpenStoryComposer?: () => void;
  onQuickChat: (friend: ActiveFriend) => void;
}

export function ActiveFriendsRail({
  isDark = false,
  userStories = [],
  onOpenStoryComposer,
  onQuickChat,
}: ActiveFriendsRailProps) {
  const [selectedFriend, setSelectedFriend] = useState<ActiveFriend | null>(
    null
  );
  const [storyFriendIndex, setStoryFriendIndex] = useState<number | null>(null);
  const [storyPaused, setStoryPaused] = useState(false);
  const [storyProgress, setStoryProgress] = useState(0);
  const [viewingOwnStory, setViewingOwnStory] = useState(false);
  const [waveFeedback, setWaveFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (storyFriendIndex === null && !viewingOwnStory) return;
    if (storyPaused) return;

    const interval = setInterval(() => {
      setStoryProgress((prev) => {
        if (prev >= 100) {
          if (viewingOwnStory) {
            setViewingOwnStory(false);
            return 0;
          }
          if (storyFriendIndex !== null) {
            if (storyFriendIndex + 1 < DEFAULT_ACTIVE_FRIENDS.length) {
              setStoryFriendIndex(storyFriendIndex + 1);
              return 0;
            }
            setStoryFriendIndex(null);
            return 0;
          }
        }
        return prev + 4;
      });
    }, 180);

    return () => clearInterval(interval);
  }, [storyFriendIndex, storyPaused, viewingOwnStory]);

  const statusBadgeColor = (status: ActiveFriend["status"]) => {
    if (status === "Online") return "bg-[var(--blue)]";
    if (status === "At Cafe") return "bg-[var(--warning)]";
    return "bg-[var(--magenta)]";
  };

  const activeStoryFriend =
    storyFriendIndex !== null ? DEFAULT_ACTIVE_FRIENDS[storyFriendIndex] : null;
  const ownLatestStory = userStories[0] ?? null;

  return (
    <div className="w-full min-w-0 space-y-2.5">
      <div className="flex items-center justify-between px-1">
        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
          FRIENDS &amp; ACTIVE CONNECTIONS
        </p>
        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--sage)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ink)]">
          <MapPin className="h-3 w-3 text-[var(--blue)]" />
          Nearby · {DEFAULT_ACTIVE_FRIENDS.length} online
        </span>
      </div>

      <div
        className={`flex items-center gap-3.5 overflow-x-auto rounded-[20px] border px-4 py-3 ${isDark
          ? "border-[var(--ink-hover)] bg-[var(--ink)]"
          : "border-[var(--line)] bg-[var(--sage)]"
          }`}
      >
        {/* Your Story Ring */}
        <div className="flex shrink-0 flex-col items-center gap-1 text-center">
          <button
            type="button"
            onClick={() => {
              if (ownLatestStory) {
                setViewingOwnStory(true);
                setStoryProgress(0);
                setStoryPaused(false);
              } else {
                onOpenStoryComposer?.();
              }
            }}
            aria-label={ownLatestStory ? "View your story" : "Add your story"}
            className="group relative inline-flex h-12 w-12 items-center justify-center rounded-full border-2 border-dashed border-[var(--ink)] bg-white text-[var(--ink)] transition-transform hover:scale-105 focus:outline-none focus-visible:ring-4 focus-visible:ring-[var(--line)]"
          >
            {ownLatestStory ? (
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--lime-soft)] text-xs font-extrabold text-[var(--ink)]">
                You
              </span>
            ) : (
              <Plus className="h-5 w-5 text-[var(--ink)]" />
            )}
            {onOpenStoryComposer && ownLatestStory && (
              <span
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenStoryComposer();
                }}
                className="absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--ink)] text-white ring-2 ring-white"
              >
                <Plus className="h-3 w-3" />
              </span>
            )}
          </button>
          <span className="max-w-[64px] truncate text-[11px] font-semibold text-[var(--ink)]">
            Your Story
          </span>
          <span className="rounded-full bg-white px-1.5 py-0.5 text-[9px] font-medium text-[var(--muted)]">
            {ownLatestStory ? "Live" : "Add"}
          </span>
        </div>

        <div className="flex items-center gap-3.5">
          {DEFAULT_ACTIVE_FRIENDS.map((friend, idx) => (
            <button
              key={friend.id}
              type="button"
              onClick={() => {
                setWaveFeedback(null);
                setStoryFriendIndex(idx);
                setStoryProgress(0);
                setStoryPaused(false);
              }}
              className="group flex shrink-0 flex-col items-center gap-1 text-center focus:outline-none"
            >
              <span
                className={`relative inline-flex rounded-full p-[2px] ring-2 ${idx === 0 ? "ring-[var(--magenta)]" : "ring-[var(--blue)]"
                  }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={friend.avatarUrl}
                  alt={friend.name}
                  className="h-11 w-11 rounded-full object-cover transition-transform group-hover:scale-105"
                />
                {idx === 0 ? (
                  <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 rounded-full bg-[var(--magenta)] px-1.5 py-0.5 text-[9px] font-extrabold uppercase tracking-wider text-white ring-2 ring-white">
                    LIVE
                  </span>
                ) : (
                  <span
                    className={`absolute bottom-0 right-0 h-3 w-3 rounded-full ring-2 ${isDark ? "ring-[var(--ink)]" : "ring-[var(--sage)]"
                      } ${statusBadgeColor(friend.status)}`}
                  />
                )}
              </span>
              <span
                className={`max-w-[60px] truncate text-[11px] font-semibold ${isDark ? "text-white" : "text-[var(--ink)]"
                  }`}
              >
                {friend.name}
              </span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[9px] font-medium ${isDark
                  ? "bg-[var(--ink-hover)] text-[var(--lime)]"
                  : "bg-white text-[var(--ink)]"
                  }`}
              >
                {friend.status}
              </span>
            </button>
          ))}
        </div>
      </div>

      {waveFeedback && (
        <div
          className={`mt-2 rounded-xl border px-3 py-2 text-xs font-semibold ${isDark
            ? "border-[var(--blue)] bg-[var(--ink)] text-[var(--lime)]"
            : "border-[var(--line)] bg-[var(--lime-soft)] text-[var(--ink)]"
            }`}
        >
          {waveFeedback}
        </div>
      )}

      {/* Story Viewer Modal (Friends or Your Story) */}
      {(activeStoryFriend || (viewingOwnStory && ownLatestStory)) && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Story viewer"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--scrim-heavy)] p-4 backdrop-blur-sm"
        >
          <div className="relative w-full max-w-sm overflow-hidden rounded-[24px] border border-[var(--ink-hover)] bg-[var(--ink)] p-5 text-white shadow-2xl">
            {/* Timer progress bar */}
            <div className="h-1 w-full overflow-hidden rounded-full bg-white/20">
              <div
                className="h-full bg-[var(--blue)] transition-all duration-150"
                style={{ width: `${storyProgress}%` }}
              />
            </div>

            <div className="mt-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                {activeStoryFriend ? (
                  <>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={activeStoryFriend.avatarUrl}
                      alt={activeStoryFriend.name}
                      className="h-10 w-10 rounded-full object-cover ring-2 ring-[var(--blue)]"
                    />
                    <div>
                      <p className="text-sm font-bold">{activeStoryFriend.name}</p>
                      <p className="text-[11px] text-[var(--lime)]">
                        {activeStoryFriend.nearbyLabel ?? activeStoryFriend.status}
                      </p>
                    </div>
                  </>
                ) : (
                  <div>
                    <p className="text-sm font-bold">Your Story</p>
                    <p className="text-[11px] text-[var(--lime)]">Live now</p>
                  </div>
                )}
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setStoryPaused((p) => !p)}
                  aria-label={storyPaused ? "Resume story" : "Pause story"}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--ink-hover)] text-white hover:bg-[var(--ink-hover)]"
                >
                  {storyPaused ? (
                    <Play className="h-4 w-4" />
                  ) : (
                    <Pause className="h-4 w-4" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setStoryFriendIndex(null);
                    setViewingOwnStory(false);
                  }}
                  aria-label="Close story viewer"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--ink-hover)] text-white hover:bg-[var(--ink-hover)]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Story Body */}
            <div className="mt-5 rounded-[18px] border border-[var(--ink-hover)] bg-[var(--ink-hover)] p-5">
              {viewingOwnStory && ownLatestStory?.imageUrl && (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={ownLatestStory.imageUrl}
                  alt="Your story"
                  className="mb-3 h-48 w-full rounded-[12px] object-cover"
                />
              )}
              <p className="text-base font-semibold leading-relaxed text-white">
                {viewingOwnStory && ownLatestStory
                  ? ownLatestStory.caption
                  : activeStoryFriend?.storyCaption}
              </p>
            </div>

            {/* Navigation & Quick Actions */}
            {activeStoryFriend && (
              <div className="mt-4 flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={storyFriendIndex === 0}
                    onClick={() => {
                      setStoryFriendIndex((i) => (i && i > 0 ? i - 1 : 0));
                      setStoryProgress(0);
                    }}
                    aria-label="Previous story"
                    className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--ink-hover)] text-white disabled:opacity-40"
                  >
                    <ChevronLeft className="h-5 w-5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (
                        storyFriendIndex !== null &&
                        storyFriendIndex + 1 < DEFAULT_ACTIVE_FRIENDS.length
                      ) {
                        setStoryFriendIndex(storyFriendIndex + 1);
                        setStoryProgress(0);
                      } else {
                        setStoryFriendIndex(null);
                      }
                    }}
                    aria-label="Next story"
                    className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[var(--ink-hover)] text-white"
                  >
                    <ChevronRight className="h-5 w-5" />
                  </button>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const friend = activeStoryFriend;
                      setStoryFriendIndex(null);
                      setSelectedFriend(friend);
                    }}
                    className="min-h-[48px] rounded-[12px] border border-[var(--lime)] px-3 text-xs font-semibold text-[var(--lime)]"
                  >
                    Actions
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const friend = activeStoryFriend;
                      setStoryFriendIndex(null);
                      onQuickChat(friend);
                    }}
                    className="min-h-[48px] rounded-[12px] bg-[var(--lime)] px-4 text-xs font-bold text-[var(--ink)] hover:bg-[var(--lime-hover)]"
                  >
                    Reply in Chat
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Quick Action Sheet */}
      {selectedFriend && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Quick actions for ${selectedFriend.name}`}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--scrim)] p-4 backdrop-blur-sm sm:items-center"
        >
          <div
            className={`w-full max-w-sm rounded-3xl border p-5 shadow-2xl ${isDark
              ? "border-[var(--ink-hover)] bg-[var(--ink)] text-white"
              : "border-[var(--line)] bg-white text-[var(--ink)]"
              }`}
          >
            <div className="flex items-center justify-between gap-3 pb-4">
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={selectedFriend.avatarUrl}
                  alt={selectedFriend.name}
                  className="h-12 w-12 rounded-full object-cover ring-2 ring-[var(--blue)]"
                />
                <div>
                  <h3 className="text-base font-bold">{selectedFriend.name}</h3>
                  <p
                    className={`text-xs ${isDark ? "text-[var(--lime)]" : "text-[var(--ink)]"
                      }`}
                  >
                    {selectedFriend.status}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedFriend(null)}
                aria-label="Close quick action sheet"
                className={`inline-flex h-8 w-8 items-center justify-center rounded-full ${isDark ? "hover:bg-[var(--ink-hover)]" : "hover:bg-[var(--sage)]"
                  }`}
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-2.5">
              <button
                type="button"
                onClick={() => {
                  setWaveFeedback(`Sent a friendly wave to ${selectedFriend.name}!`);
                  setSelectedFriend(null);
                }}
                className={`flex min-h-[44px] w-full items-center gap-3 rounded-2xl border px-4 py-2.5 text-sm font-semibold transition-colors ${isDark
                  ? "border-[var(--ink-hover)] bg-[var(--ink-hover)] text-white hover:border-[var(--blue)]"
                  : "border-[var(--line)] bg-[var(--sage)] text-[var(--ink)] hover:bg-[var(--lime-soft)]"
                  }`}
              >
                <Hand className="h-4 w-4 text-[var(--blue)]" />
                <span>Send Wave 👋</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const target = selectedFriend;
                  setSelectedFriend(null);
                  onQuickChat(target);
                }}
                className="flex min-h-[44px] w-full items-center gap-3 rounded-2xl bg-[var(--ink)] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[var(--ink-hover)]"
              >
                <MessageCircle className="h-4 w-4 text-[var(--lime)]" />
                <span>Quick Chat</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
