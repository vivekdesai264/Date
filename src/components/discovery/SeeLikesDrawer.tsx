"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Heart, Lock, ShieldCheck, X } from "lucide-react";
import { useBillingSync } from "@/components/v2/SubscriptionFlowSelector";
import { getEffectiveLimits } from "@/config/plans";
import {
  readIncomingLikesV2,
  writeIncomingLikesV2,
  type IncomingLikeProfileV2,
} from "@/lib/v2/date2V2State";
import { addMockConversationFromMatch } from "@/services/chat/mockChatService";

interface SeeLikesDrawerProps {
  open: boolean;
  onClose: () => void;
  onMatched: (convId: string, person: IncomingLikeProfileV2) => void;
}

export function SeeLikesDrawer({
  open,
  onClose,
  onMatched,
}: SeeLikesDrawerProps) {
  const { tierId } = useBillingSync();
  const canSeeAllLikes = getEffectiveLimits(tierId).canSeeAllLikes;
  const [likes, setLikes] = useState<IncomingLikeProfileV2[]>([]);

  useEffect(() => {
    if (!open) return;
    setLikes(readIncomingLikesV2());
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handlePass = (id: string) => {
    const next = likes.filter((item) => item.id !== id);
    setLikes(next);
    writeIncomingLikesV2(next);
  };

  const handleLikeBack = (item: IncomingLikeProfileV2) => {
    const conv = addMockConversationFromMatch({
      participantId: item.id,
      name: item.name,
      age: item.age,
      location: item.location,
      interests: item.sharedInterests,
    });
    const next = likes.filter((l) => l.id !== item.id);
    setLikes(next);
    writeIncomingLikesV2(next);
    onClose();
    onMatched(conv.id, item);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Who liked you"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--d2-scrim)] p-4 backdrop-blur-sm sm:items-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex max-h-[85dvh] w-full max-w-2xl flex-col overflow-hidden rounded-[24px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] text-[var(--d2-ink)] shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-[var(--d2-hairline)] p-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--d2-blue)]">
              INCOMING LIKES
            </p>
            <h2 className="mt-0.5 text-lg font-bold">
              People interested in you ({likes.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close incoming likes"
            className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--d2-muted-fill)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {!canSeeAllLikes && likes.length > 1 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] px-4 py-3 text-xs text-[var(--d2-pale-lime-ink)]">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 shrink-0 text-[var(--d2-blue)]" />
                <span>
                  Unlock all {likes.length} likes with{" "}
                  <strong>Basic (₹50/mo)</strong> or{" "}
                  <strong>Pro (₹100/mo)</strong>.
                </span>
              </div>
              <Link
                href="/plans"
                onClick={onClose}
                className="font-bold text-[var(--d2-blue)] hover:underline"
              >
                View plans
              </Link>
            </div>
          )}

          {likes.length === 0 ? (
            <div className="rounded-[16px] bg-[var(--d2-muted-fill)] p-6 text-center">
              <p className="text-sm font-bold">No pending likes right now</p>
              <p className="mt-1 text-xs text-[var(--d2-muted)]">
                Keep swiping on Match to meet verified people nearby.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {likes.map((item, idx) => {
                const locked = !canSeeAllLikes && idx >= 1;
                return (
                  <article
                    key={item.id}
                    className="overflow-hidden rounded-[16px] border border-[var(--d2-hairline)] bg-[var(--d2-card)]"
                  >
                    <div className={locked ? "pointer-events-none select-none blur-sm" : ""}>
                      <div className="relative aspect-[4/3] w-full bg-[var(--d2-muted-fill)]">
                        {item.photoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.photoUrl}
                            alt={item.name}
                            className="h-full w-full object-cover object-top"
                          />
                        ) : (
                          <span className="flex h-full w-full items-center justify-center text-2xl font-bold">
                            {item.initial}
                          </span>
                        )}
                        {item.verified && (
                          <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-[var(--d2-lime)] px-2 py-0.5 text-[10px] font-bold text-[var(--d2-ink-on-lime)]">
                            <ShieldCheck className="h-3 w-3" />
                            <span>Verified</span>
                          </span>
                        )}
                      </div>
                      <div className="p-3.5">
                        <p className="text-sm font-bold">
                          {item.name}, {item.age}
                        </p>
                        <p className="mt-0.5 text-xs text-[var(--d2-muted)]">
                          {item.sharedInterests[0] ?? item.likedAtLabel}
                          {item.distanceKm > 0 ? ` · ${item.distanceKm} km` : ""}
                        </p>
                      </div>
                    </div>

                    {locked ? (
                      <div className="border-t border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-3 py-2.5 text-center text-xs font-semibold">
                        Unlock with Basic (₹50/mo)
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-2 border-t border-[var(--d2-hairline)] p-3">
                        <button
                          type="button"
                          onClick={() => handlePass(item.id)}
                          className="min-h-[44px] rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] text-xs font-semibold"
                        >
                          Pass
                        </button>
                        <button
                          type="button"
                          onClick={() => handleLikeBack(item)}
                          className="inline-flex min-h-[44px] items-center justify-center gap-1 rounded-[10px] bg-[var(--d2-lime)] text-xs font-bold text-[var(--d2-ink-on-lime)]"
                        >
                          <Heart className="h-3.5 w-3.5" />
                          <span>Match</span>
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
