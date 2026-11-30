"use client";

import React, { useEffect, useState } from "react";
import { ArrowRight, Heart, Lock, X } from "lucide-react";
import { FRAME_TOKENS } from "@/lib/auth/frameTokens";
import type { SwipeResponse } from "@/services/home/types";
import { ProfileAvatar } from "./ProfileAvatar";

interface MatchModalProps {
  match: SwipeResponse | null;
  currentUserName?: string;
  onStartChat: (conversationId?: string) => void;
  onContinue: () => void;
}

export function MatchModal({
  match,
  currentUserName = "You",
  onStartChat,
  onContinue,
}: MatchModalProps) {
  const [view, setView] = useState<"match" | "icebreaker">("match");
  const [escapeChoice, setEscapeChoice] = useState<"Beach" | "Mountains" | null>(
    null
  );

  useEffect(() => {
    if (match) {
      setView("match");
      setEscapeChoice(null);
    }
  }, [match]);

  useEffect(() => {
    if (!match) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onContinue();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [match, onContinue]);

  if (!match || !match.matched) return null;

  const partnerName = match.matchedUser?.name ?? "Your match";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="mutual-match-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A2230]/60 p-4 font-sans backdrop-blur-sm"
    >
      {view === "match" ? (
        <div
          className="relative w-full max-w-md overflow-hidden rounded-[28px] border border-[#E5E0E5] p-6 text-[#2A2230] shadow-2xl sm:p-7"
          style={{ backgroundColor: FRAME_TOKENS.colors.canvas }}
        >
          {/* Subtle decorative blobs */}
          <div className="pointer-events-none absolute -left-10 -top-10 h-36 w-36 rounded-full bg-[#DCE8A8]/55 blur-xl" />
          <div className="pointer-events-none absolute -right-10 top-12 h-36 w-36 rounded-full bg-[#D9D4EB]/60 blur-xl" />

          {/* Top Bar */}
          <div className="relative flex items-center justify-between">
            <button
              type="button"
              onClick={onContinue}
              aria-label="Close match modal"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#2A2230] transition-colors hover:bg-[#EFEAF0]"
            >
              <X className="h-5 w-5" />
            </button>
            <span className="rounded-full border border-[#E5E0E5] bg-white px-3.5 py-1 text-[12px] font-bold text-[#2A2230]">
              94% Compatibility
            </span>
          </div>

          {/* Side-by-side Avatars */}
          <div className="relative my-7 flex items-center justify-center gap-4">
            <div className="flex flex-col items-center gap-1.5">
              <div className="rounded-full border-2 border-white shadow-md">
                <ProfileAvatar
                  name={currentUserName}
                  photoUrl={match.currentUserPhotoUrl}
                  size="lg"
                />
              </div>
              <span className="text-[12px] font-medium text-[#6E6570]">
                {currentUserName}
              </span>
            </div>

            <span
              aria-hidden="true"
              className="-mt-5 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#E85D3F] text-white shadow-md"
            >
              <Heart className="h-4 w-4 fill-current" />
            </span>

            <div className="flex flex-col items-center gap-1.5">
              <div className="rounded-full border-2 border-white shadow-md">
                <ProfileAvatar
                  name={partnerName}
                  photoUrl={match.matchedUser?.photoUrl}
                  size="lg"
                />
              </div>
              <span className="text-[12px] font-medium text-[#6E6570]">
                {partnerName}
              </span>
            </div>
          </div>

          <div className="relative space-y-2">
            <h2
              id="mutual-match-title"
              className="text-[32px] font-extrabold leading-tight tracking-[-0.02em] text-[#2A2230]"
            >
              It&apos;s a match.
            </h2>
            <p className="text-[14px] leading-relaxed text-[#6E6570]">
              Okay, you clearly like each other.
              <br />
              Now for the awkward part.
            </p>
          </div>

          {/* Bottom Icebreaker Box */}
          <div className="relative mt-8 space-y-3 rounded-[22px] border border-[#E5E0E5] bg-white p-5 text-center shadow-sm">
            <p className="text-[13px] font-semibold text-[#2A2230]">
              Skip the &apos;hey&apos; and break the ice together.
            </p>

            <button
              type="button"
              onClick={() => setView("icebreaker")}
              className="h-[52px] w-full rounded-full bg-[#1C1D22] px-6 text-[15px] font-semibold text-white transition-opacity hover:opacity-95"
            >
              Break the ice
            </button>

            <button
              type="button"
              onClick={() => onStartChat(match.conversationId)}
              className="w-full py-1 text-[13px] font-medium text-[#6E6570] transition-colors hover:text-[#2A2230]"
            >
              I&apos;ll risk saying hi
            </button>
          </div>
        </div>
      ) : (
        <div
          className="relative w-full max-w-md overflow-hidden rounded-[28px] border border-[#E5E0E5] p-5 text-[#2A2230] shadow-2xl sm:p-6"
          style={{ backgroundColor: FRAME_TOKENS.colors.canvas }}
        >
          {/* Top Bar */}
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={onContinue}
              aria-label="Close icebreaker"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#2A2230] transition-colors hover:bg-[#EFEAF0]"
            >
              <X className="h-5 w-5" />
            </button>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E0E5] bg-white px-3.5 py-1 text-[12px] font-semibold text-[#2A2230]">
              <span className="h-2 w-2 rounded-full bg-[#E85D3F]" />
              <span>This or That</span>
            </span>

            <div className="flex -space-x-2">
              <div className="rounded-full border-2 border-white">
                <ProfileAvatar
                  name={currentUserName}
                  photoUrl={match.currentUserPhotoUrl}
                  size="sm"
                />
              </div>
              <div className="rounded-full border-2 border-white">
                <ProfileAvatar
                  name={partnerName}
                  photoUrl={match.matchedUser?.photoUrl}
                  size="sm"
                />
              </div>
            </div>
          </div>

          <div className="mt-4">
            <p className="text-[12px] font-medium text-[#6E6570]">
              👾 We found something you two might disagree on.
            </p>
            <h2
              id="mutual-match-title"
              className="mt-1 text-[26px] font-extrabold tracking-[-0.02em] text-[#2A2230]"
            >
              Pick your escape.
            </h2>
          </div>

          {/* Beach vs Mountains Cards */}
          <div className="relative mt-4 space-y-3">
            <button
              type="button"
              onClick={() => setEscapeChoice("Beach")}
              className={`relative block h-44 w-full overflow-hidden rounded-[22px] text-left transition-all ${
                escapeChoice === "Beach"
                  ? "ring-4 ring-[#1C1D22]"
                  : "hover:opacity-95"
              }`}
            >
              <svg
                viewBox="0 0 400 180"
                preserveAspectRatio="none"
                className="absolute inset-0 h-full w-full"
              >
                <rect width="400" height="180" fill="#FFD35B" />
                <circle cx="290" cy="70" r="105" fill="#F05A37" />
                <path
                  d="M0 120 Q100 100 200 115 T400 110 L400 180 L0 180 Z"
                  fill="#40BFB4"
                />
                <path
                  d="M0 142 Q120 130 240 142 T400 138 L400 180 L0 180 Z"
                  fill="#26A69A"
                />
                <path
                  d="M250 180 Q320 140 400 165 L400 180 Z"
                  fill="#F7C95C"
                />
              </svg>
              <span className="relative z-10 inline-block p-5 text-[24px] font-extrabold text-[#1C1D22]">
                Beach
              </span>
            </button>

            <div className="pointer-events-none absolute left-1/2 top-1/2 z-20 -translate-x-1/2 -translate-y-1/2 rounded-full border border-[#E5E0E5] bg-white p-2 shadow-md">
              <span className="text-xl leading-none">🤨</span>
            </div>

            <button
              type="button"
              onClick={() => setEscapeChoice("Mountains")}
              className={`relative block h-44 w-full overflow-hidden rounded-[22px] text-left transition-all ${
                escapeChoice === "Mountains"
                  ? "ring-4 ring-[#1C1D22]"
                  : "hover:opacity-95"
              }`}
            >
              <svg
                viewBox="0 0 400 180"
                preserveAspectRatio="none"
                className="absolute inset-0 h-full w-full"
              >
                <rect width="400" height="180" fill="#D5D2EB" />
                <circle cx="305" cy="52" r="14" fill="#FFFFFF" />
                <polygon points="20,180 130,65 240,180" fill="#1D2F8F" />
                <polygon points="130,65 107,89 153,89" fill="#FFFFFF" />
                <polygon points="150,180 265,85 385,180" fill="#142370" />
                <polygon points="265,85 247,100 283,100" fill="#FFFFFF" />
              </svg>
              <span className="relative z-10 inline-block p-5 text-[24px] font-extrabold text-[#1C1D22]">
                Mountains
              </span>
            </button>
          </div>

          <p className="mt-4 flex items-center justify-center gap-1.5 text-[12px] text-[#6E6570]">
            <Lock className="h-3.5 w-3.5" />
            <span>Your answer stays hidden until both of you choose.</span>
          </p>

          <button
            type="button"
            disabled={!escapeChoice}
            onClick={() => onStartChat(match.conversationId)}
            className="mt-3 inline-flex h-[52px] w-full items-center justify-between rounded-full bg-[#1C1D22] px-6 text-[14px] font-semibold text-white transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:bg-[#E7E5DC] disabled:text-[#8E8A82]"
          >
            <span>
              {escapeChoice
                ? `Send "${escapeChoice}" & Open Chat`
                : "Pick one to continue"}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
