"use client";

import React, { useEffect } from "react";
import { Heart, MessageCircle, Sparkles, X } from "lucide-react";
import type { CandidateProfile } from "@/services/home/matchService";

interface MatchCelebrationDialogProps {
  open: boolean;
  userInitial: string;
  userPhotoUrl?: string;
  candidate: CandidateProfile | null;
  onStartChat: () => void;
  onBreakTheIce: () => void;
  onKeepSwiping: () => void;
}

export function MatchCelebrationDialog({
  open,
  userInitial,
  userPhotoUrl,
  candidate,
  onStartChat,
  onBreakTheIce,
  onKeepSwiping,
}: MatchCelebrationDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onKeepSwiping();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onKeepSwiping]);

  if (!open || !candidate) return null;

  const sharedLabel =
    candidate.sharedInterests && candidate.sharedInterests.length > 0
      ? candidate.sharedInterests.slice(0, 2).join(" and ")
      : "coffee and good conversation";

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="d2-match-celebration-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--d2-scrim)] p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md overflow-hidden rounded-[24px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-6 text-[var(--d2-ink)] shadow-2xl">
        <div className="flex items-center justify-between gap-2">
          <span className="rounded-full bg-[var(--d2-pale-lime)] px-3 py-1 text-[11px] font-bold text-[var(--d2-pale-lime-ink)]">
            {candidate.compatibilityScore ?? 92}% Compatibility
          </span>
          <button
            type="button"
            onClick={onKeepSwiping}
            aria-label="Keep discovering"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--d2-muted-fill)] text-[var(--d2-ink)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Overlapping Avatars */}
        <div className="relative my-5 flex items-center justify-center">
          <div className="flex flex-col items-center gap-1.5">
            <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-4 border-[var(--d2-card)] bg-[var(--d2-lime)] text-2xl font-bold text-[var(--d2-ink-on-lime)] shadow-md">
              {userPhotoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={userPhotoUrl}
                  alt="You"
                  className="h-full w-full object-cover"
                />
              ) : (
                userInitial
              )}
            </div>
            <span className="text-xs font-semibold text-[var(--d2-muted)]">
              You
            </span>
          </div>

          <span className="z-10 -mx-3 mb-5 flex h-9 w-9 items-center justify-center rounded-full border-2 border-[var(--d2-card)] bg-[var(--d2-blue)] text-white shadow">
            <Heart className="h-4 w-4 fill-current" />
          </span>

          <div className="flex flex-col items-center gap-1.5">
            <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-4 border-[var(--d2-card)] bg-[var(--d2-muted-fill)] text-2xl font-bold text-[var(--d2-ink)] shadow-md">
              {candidate.photoUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={candidate.photoUrl}
                  alt={candidate.name}
                  className="h-full w-full object-cover object-top"
                />
              ) : (
                candidate.name.slice(0, 1).toUpperCase()
              )}
            </div>
            <span className="text-xs font-semibold text-[var(--d2-muted)]">
              {candidate.name}
            </span>
          </div>
        </div>

        <h2
          id="d2-match-celebration-title"
          className="text-center text-2xl font-bold tracking-[-0.02em]"
        >
          It&apos;s a match.
        </h2>
        <p className="mt-1.5 text-center text-xs leading-relaxed text-[var(--d2-muted)]">
          Okay, you clearly like each other. You both enjoy {sharedLabel}.
        </p>

        <div className="mt-5 space-y-2.5 rounded-[16px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] p-4">
          <p className="text-xs font-bold text-[var(--d2-pale-lime-ink)]">
            Skip the awkward &ldquo;hey&rdquo; and break the ice together.
          </p>
          <button
            type="button"
            onClick={onBreakTheIce}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[12px] bg-[var(--d2-lime)] px-4 text-sm font-bold text-[var(--d2-ink-on-lime)] hover:bg-[var(--d2-lime-hover)]"
          >
            <Sparkles className="h-4 w-4" />
            <span>Break the ice</span>
          </button>
          <button
            type="button"
            onClick={onStartChat}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-4 text-sm font-semibold text-[var(--d2-ink)] hover:bg-[var(--d2-muted-fill)]"
          >
            <MessageCircle className="h-4 w-4 text-[var(--d2-blue)]" />
            <span>I&apos;ll risk saying hi</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onKeepSwiping}
          className="mt-3 flex min-h-[44px] w-full items-center justify-center text-xs font-semibold text-[var(--d2-muted)] hover:text-[var(--d2-ink)]"
        >
          Keep discovering
        </button>
      </div>
    </div>
  );
}
