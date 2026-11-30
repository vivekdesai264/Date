"use client";

import React, { useState } from "react";
import { CalendarHeart, Hand, MessageCircle, X } from "lucide-react";

export interface ActiveFriend {
  id: string;
  name: string;
  status: "Online" | "In a Date" | "At Cafe";
  avatarUrl: string;
  conversationId?: string;
}

export const DEFAULT_ACTIVE_FRIENDS: ActiveFriend[] = [
  {
    id: "friend-1",
    name: "Ananya",
    status: "Online",
    avatarUrl:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=240&q=80",
    conversationId: "conv-1",
  },
  {
    id: "friend-2",
    name: "Maya",
    status: "At Cafe",
    avatarUrl:
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=240&q=80",
    conversationId: "conv-2",
  },
  {
    id: "friend-3",
    name: "Kabir",
    status: "Online",
    avatarUrl:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=240&q=80",
    conversationId: "conv-3",
  },
  {
    id: "friend-4",
    name: "Priya",
    status: "In a Date",
    avatarUrl:
      "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=240&q=80",
  },
  {
    id: "friend-5",
    name: "Zoe",
    status: "Online",
    avatarUrl:
      "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=crop&w=240&q=80",
  },
];

interface ActiveFriendsRailProps {
  isDark?: boolean;
  onQuickChat: (friend: ActiveFriend) => void;
  onInviteToDatePlanner: (friend: ActiveFriend) => void;
}

export function ActiveFriendsRail({
  isDark = false,
  onQuickChat,
  onInviteToDatePlanner,
}: ActiveFriendsRailProps) {
  const [selectedFriend, setSelectedFriend] = useState<ActiveFriend | null>(
    null
  );
  const [waveFeedback, setWaveFeedback] = useState<string | null>(null);

  const statusBadgeColor = (status: ActiveFriend["status"]) => {
    if (status === "Online") return "bg-[#10B981]";
    if (status === "At Cafe") return "bg-[#2ED8C8]";
    return "bg-[#F59E0B]";
  };

  return (
    <div className="w-full min-w-0">
      <div
        className={`flex items-center gap-3 overflow-x-auto rounded-2xl border px-3.5 py-2.5 ${
          isDark
            ? "border-[#2A304A] bg-[#16182A]"
            : "border-[#B8DDF0] bg-[#F2F9FC]"
        }`}
      >
        <div className="shrink-0 pr-1">
          <p
            className={`text-[11px] font-bold uppercase tracking-wider ${
              isDark ? "text-[#7DE8E8]" : "text-[#102A38]"
            }`}
          >
            Active Now
          </p>
          <p
            className={`text-[10px] ${
              isDark ? "text-white/60" : "text-[#545A67]"
            }`}
          >
            {DEFAULT_ACTIVE_FRIENDS.length} friends
          </p>
        </div>

        <div className="flex items-center gap-3">
          {DEFAULT_ACTIVE_FRIENDS.map((friend) => (
            <button
              key={friend.id}
              type="button"
              onClick={() => {
                setWaveFeedback(null);
                setSelectedFriend(friend);
              }}
              className="group flex shrink-0 flex-col items-center gap-1 text-center focus:outline-none"
            >
              <span className="relative inline-flex">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={friend.avatarUrl}
                  alt={friend.name}
                  className={`h-11 w-11 rounded-full object-cover ring-2 transition-transform group-hover:scale-105 ${
                    isDark ? "ring-[#2ED8C8]" : "ring-[#2ED8C8]"
                  }`}
                />
                <span
                  className={`absolute bottom-0 right-0 h-3 w-3 rounded-full ring-2 ${
                    isDark ? "ring-[#16182A]" : "ring-[#F2F9FC]"
                  } ${statusBadgeColor(friend.status)}`}
                />
              </span>
              <span
                className={`max-w-[60px] truncate text-[11px] font-semibold ${
                  isDark ? "text-white" : "text-[#1C2134]"
                }`}
              >
                {friend.name}
              </span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[9px] font-medium ${
                  isDark
                    ? "bg-[#22283F] text-[#7DE8E8]"
                    : "bg-[#E8F4F8] text-[#102A38]"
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
          className={`mt-2 rounded-xl border px-3 py-2 text-xs font-semibold ${
            isDark
              ? "border-[#2ED8C8]/40 bg-[#16182A] text-[#7DE8E8]"
              : "border-[#B8DDF0] bg-[#E5FAFA] text-[#063838]"
          }`}
        >
          {waveFeedback}
        </div>
      )}

      {/* Quick Action Sheet */}
      {selectedFriend && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Quick actions for ${selectedFriend.name}`}
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#0E1018]/55 p-4 backdrop-blur-sm sm:items-center"
        >
          <div
            className={`w-full max-w-sm rounded-3xl border p-5 shadow-2xl ${
              isDark
                ? "border-[#2A304A] bg-[#16182A] text-white"
                : "border-[#B8DDF0] bg-white text-[#1C2134]"
            }`}
          >
            <div className="flex items-center justify-between gap-3 pb-4">
              <div className="flex items-center gap-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={selectedFriend.avatarUrl}
                  alt={selectedFriend.name}
                  className="h-12 w-12 rounded-full object-cover ring-2 ring-[#2ED8C8]"
                />
                <div>
                  <h3 className="text-base font-bold">{selectedFriend.name}</h3>
                  <p
                    className={`text-xs ${
                      isDark ? "text-[#7DE8E8]" : "text-[#102A38]"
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
                className={`inline-flex h-8 w-8 items-center justify-center rounded-full ${
                  isDark ? "hover:bg-[#22283F]" : "hover:bg-[#F2F9FC]"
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
                className={`flex min-h-[44px] w-full items-center gap-3 rounded-2xl border px-4 py-2.5 text-sm font-semibold transition-colors ${
                  isDark
                    ? "border-[#2A304A] bg-[#22283F] text-white hover:border-[#2ED8C8]"
                    : "border-[#B8DDF0] bg-[#E8F4F8] text-[#1C2134] hover:bg-[#D6EEF8]"
                }`}
              >
                <Hand className="h-4 w-4 text-[#2ED8C8]" />
                <span>Send Wave 👋</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const target = selectedFriend;
                  setSelectedFriend(null);
                  onQuickChat(target);
                }}
                className="flex min-h-[44px] w-full items-center gap-3 rounded-2xl bg-[#1C2134] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#22283F]"
              >
                <MessageCircle className="h-4 w-4 text-[#7DE8E8]" />
                <span>Quick Chat</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  const target = selectedFriend;
                  setSelectedFriend(null);
                  onInviteToDatePlanner(target);
                }}
                className={`flex min-h-[44px] w-full items-center gap-3 rounded-2xl border px-4 py-2.5 text-sm font-semibold transition-colors ${
                  isDark
                    ? "border-[#2ED8C8]/40 bg-[#0E1018] text-[#7DE8E8] hover:bg-[#22283F]"
                    : "border-[#B8DDF0] bg-[#E5FAFA] text-[#063838] hover:bg-[#D6EEF8]"
                }`}
              >
                <CalendarHeart className="h-4 w-4 text-[#2ED8C8]" />
                <span>Invite to Date Planner</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
