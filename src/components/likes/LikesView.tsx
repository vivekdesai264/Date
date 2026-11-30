"use client";

import React, { useState } from "react";
import { Check, Heart } from "lucide-react";
import type { LikeRecord } from "@/lib/app/coreAppData";

interface LikesViewProps {
  receivedLikes: LikeRecord[];
  sentLikes: LikeRecord[];
  onViewProfile: (profileId: string) => void;
  onOpenChat: (profileId: string) => void;
}

export function LikesView({
  receivedLikes,
  sentLikes,
  onViewProfile,
  onOpenChat,
}: LikesViewProps) {
  const [tab, setTab] = useState<"received" | "sent">("received");
  const items = tab === "received" ? receivedLikes : sentLikes;

  return (
    <div className="space-y-6">
      {/* Segmented Pills */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={() => setTab("received")}
          className={`min-h-[42px] px-5 rounded-full text-[14px] font-semibold transition-colors cursor-pointer ${
            tab === "received"
              ? "bg-[#EFEBF5] text-[#165CE0] ring-1 ring-[#165CE0]/25"
              : "bg-[#EFEBF5]/60 text-[#6E6570] hover:text-[#302436]"
          }`}
        >
          Received · {receivedLikes.length}
        </button>
        <button
          type="button"
          onClick={() => setTab("sent")}
          className={`min-h-[42px] px-5 rounded-full text-[14px] font-semibold transition-colors cursor-pointer ${
            tab === "sent"
              ? "bg-[#EFEBF5] text-[#165CE0] ring-1 ring-[#165CE0]/25"
              : "bg-[#EFEBF5]/60 text-[#6E6570] hover:text-[#302436]"
          }`}
        >
          Sent · {sentLikes.length}
        </button>
      </div>

      {/* Empty State */}
      {items.length === 0 ? (
        <div className="rounded-[24px] bg-white border border-[#E5E0E5] p-10 text-center">
          <div className="w-12 h-12 mx-auto rounded-full bg-[#EFEBF5] text-[#165CE0] flex items-center justify-center">
            <Heart className="w-6 h-6" />
          </div>
          <h2 className="mt-4 text-[20px] font-bold text-[#302436]">
            {tab === "received" ? "No pending likes yet" : "No sent likes yet"}
          </h2>
          <p className="mt-1.5 text-[14px] text-[#6E6570]">
            {tab === "received"
              ? "When someone likes your profile, they will appear right here."
              : "Explore your daily connection to send a like."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
          {items.map((item) => (
            <article key={item.id} className="flex flex-col justify-between space-y-3">
              <div>
                <div className="aspect-[4/5] rounded-[20px] overflow-hidden bg-[#EFEBF5]">
                  <img
                    src={item.image}
                    alt={`${item.name}, ${item.age}`}
                    className="w-full h-full object-cover"
                  />
                </div>

                <div className="mt-3">
                  <div className="flex items-center gap-1.5">
                    <h3 className="text-[18px] font-bold text-[#302436]">
                      {item.name}, {item.age}
                    </h3>
                    <Check className="w-4 h-4 text-[#302436]" strokeWidth={2.75} />
                  </div>
                  <p className="mt-0.5 text-[13px] text-[#6E6570]">{item.location}</p>
                  {item.note && (
                    <p className="mt-1 text-[13px] text-[#6E6570] line-clamp-1">
                      {item.note}
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={() =>
                  item.matched
                    ? onOpenChat(item.profileId)
                    : onViewProfile(item.profileId)
                }
                className="w-full min-h-[48px] rounded-[16px] bg-[#EFEBF5] text-[#165CE0] text-[14px] font-semibold hover:bg-[#E4DDF0] transition-colors cursor-pointer"
              >
                {item.matched ? "Open chat" : "View profile"}
              </button>
            </article>
          ))}
        </div>
      )}

      {/* Info Banner */}
      <div className="rounded-[20px] bg-[#EFEBF5] p-5 sm:p-6">
        <p className="text-[16px] font-bold text-[#302436]">
          A like is just the beginning.
        </p>
        <p className="mt-1 text-[14px] leading-[1.5] text-[#6E6570]">
          Take your time. Read their story, find your spark, and say hello when it feels right.
        </p>
      </div>
    </div>
  );
}
