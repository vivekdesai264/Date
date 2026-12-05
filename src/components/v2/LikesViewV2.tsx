"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Heart, Lock, MapPin, ShieldCheck, Sparkles, X } from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { AppShellV2 } from "@/components/v2/AppShellV2";
<<<<<<< HEAD
import { useBillingSync } from "@/components/v2/SubscriptionFlowSelector";
import { getEffectiveLimits } from "@/config/plans";
=======
import { useBillingStatus } from "@/components/v2/SubscriptionLinkPill";
import { getTierLimits } from "@/config/plans";
>>>>>>> 7a441d45edf374380577ab6c3b0d56dea0f552a1
import {
  readIncomingLikesV2,
  writeIncomingLikesV2,
  type IncomingLikeProfileV2,
} from "@/lib/v2/date2V2State";
import { addMockConversationFromMatch } from "@/services/chat/mockChatService";

export function LikesViewV2() {
  const router = useRouter();
  const [likes, setLikes] = useState<IncomingLikeProfileV2[]>([]);
<<<<<<< HEAD
  const { tierId } = useBillingSync();
=======
  const { tierId } = useBillingStatus();
>>>>>>> 7a441d45edf374380577ab6c3b0d56dea0f552a1
  const [matchedProfile, setMatchedProfile] = useState<{
    profile: IncomingLikeProfileV2;
    conversationId: string;
  } | null>(null);

  useEffect(() => {
    setLikes(readIncomingLikesV2());
  }, []);

<<<<<<< HEAD
  const canSeeAllLikes = getEffectiveLimits(tierId).canSeeAllLikes;
=======
  const canSeeAllLikes = getTierLimits(tierId).canSeeAllLikes;
>>>>>>> 7a441d45edf374380577ab6c3b0d56dea0f552a1

  const handleLikeBack = (item: IncomingLikeProfileV2) => {
    const conv = addMockConversationFromMatch({
      participantId: item.id,
      name: item.name,
      age: item.age,
      location: item.location,
      interests: item.sharedInterests,
    });
    const remaining = likes.filter((l) => l.id !== item.id);
    setLikes(remaining);
    writeIncomingLikesV2(remaining);
    setMatchedProfile({ profile: item, conversationId: conv.id });
  };

  const handlePass = (id: string) => {
    const remaining = likes.filter((l) => l.id !== id);
    setLikes(remaining);
    writeIncomingLikesV2(remaining);
  };

  if (matchedProfile) {
    const { profile, conversationId } = matchedProfile;
    return (
      <AppShellV2
        activeNav="likes"
        eyebrow="DISCOVERY"
        title="You two clicked."
        subtitle={`You and ${profile.name} liked each other.`}
        onBack={() => setMatchedProfile(null)}
      >
        <div className="mx-auto max-w-lg space-y-6">
          <div className="relative flex min-h-[200px] items-center justify-center rounded-[24px] border border-[var(--ink)] bg-[var(--lime)] p-8">
            <Sparkles className="absolute left-8 top-8 h-5 w-5 text-[var(--ink)]" />
            <Sparkles className="absolute bottom-8 right-8 h-5 w-5 text-[var(--ink)]" />
            <div className="flex items-center">
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[var(--white)] text-3xl font-semibold text-[var(--ink)]">
                S
              </div>
              <div className="-ml-4 flex h-24 w-24 items-center justify-center rounded-full border-4 border-[var(--white)] bg-[var(--sage)] text-3xl font-semibold text-[var(--ink)]">
                {profile.initial}
              </div>
            </div>
          </div>

          <div className="rounded-[16px] border border-[var(--line)] bg-[var(--sage)] p-5">
            <p className="text-sm font-semibold text-[var(--ink)]">
              You both like{" "}
              {profile.sharedInterests.slice(0, 2).join(" and ").toLowerCase()}
            </p>
            <p className="mt-1 text-sm text-[var(--muted)]">“{profile.icebreaker}”</p>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              onClick={() =>
                router.push(
                  `/chats?id=${encodeURIComponent(conversationId)}&firstMove=1`
                )
              }
              className="v2-btn-primary w-full"
            >
              Start chat
            </button>
            <button
              type="button"
              onClick={() => setMatchedProfile(null)}
              className="v2-btn-secondary w-full"
            >
              Back to Likes
            </button>
          </div>
        </div>
      </AppShellV2>
    );
  }

  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="likes"
        eyebrow="LIKES"
        title="People who liked you"
        subtitle="Like back to start a conversation or pass politely."
      >
        {likes.length === 0 ? (
          <div className="mx-auto max-w-lg space-y-6 py-4">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[var(--magenta-soft)] text-[var(--ink)]">
              <Heart className="h-8 w-8" />
            </div>
            <div className="rounded-[16px] bg-[var(--sage)] p-5 text-center">
              <p className="text-base font-semibold text-[var(--ink)]">
                All caught up on Likes
              </p>
              <p className="mt-1 text-sm text-[var(--muted)]">
                Head to Explore to discover more verified people nearby.
              </p>
            </div>
            <Link href="/explore" className="v2-btn-primary w-full">
              Explore profiles
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {!canSeeAllLikes && likes.length > 1 && (
<<<<<<< HEAD
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[var(--line)] bg-[var(--lime-soft)] px-4 py-3 text-xs text-[var(--ink)]">
=======
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#C6A0FF] bg-[#C6A0FF]/15 px-4 py-3 text-xs text-[#1C2134]">
>>>>>>> 7a441d45edf374380577ab6c3b0d56dea0f552a1
                <div className="flex items-center gap-2.5">
                  <Lock className="h-4 w-4 shrink-0 text-[var(--blue)]" />
                  <span>
<<<<<<< HEAD
                    Select <strong>Plus (₹50/mo)</strong> or{" "}
                    <strong>Premium (₹100/mo)</strong> in Subscription &amp;
                    Billing to reveal all {likes.length} likes.
=======
                    Preview shows 1 incoming like. Unlock all {likes.length}{" "}
                    likes with <strong>Plus (₹50/mo)</strong> or{" "}
                    <strong>Premium (₹100/mo)</strong>.
>>>>>>> 7a441d45edf374380577ab6c3b0d56dea0f552a1
                  </span>
                </div>
                <Link
                  href="/plans"
                  className="inline-flex min-h-[40px] shrink-0 items-center justify-center rounded-[12px] bg-[#1C2134] px-3.5 text-xs font-semibold text-white hover:bg-[#2A304A]"
                >
                  View Plans
                </Link>
              </div>
            )}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {likes.map((item, idx) => {
                const locked = !canSeeAllLikes && idx >= 1;
                return (
                  <article
                    key={item.id}
                    className="relative flex flex-col justify-between overflow-hidden rounded-[16px] border border-[var(--line)] bg-white p-5 shadow-sm"
                  >
                    <div className={`space-y-3 ${locked ? "blur-sm select-none pointer-events-none" : ""}`}>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--magenta-soft)] text-base font-semibold text-[var(--ink)]">
                            {item.initial}
                          </div>
                          <div>
                            <h2 className="text-base font-semibold text-[var(--ink)]">
                              {item.name}, {item.age}
                            </h2>
                            <p className="flex items-center gap-1 text-xs text-[var(--muted)]">
                              <MapPin className="h-3.5 w-3.5" />
                              <span>{item.distanceKm} km away</span>
                            </p>
                          </div>
                        </div>
                        {item.verified && (
                          <span className="inline-flex items-center gap-1 rounded-[8px] bg-[var(--sage)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ink)]">
                            <ShieldCheck className="h-3.5 w-3.5 text-[var(--blue)]" />
                            Verified
                          </span>
                        )}
                      </div>

                      <p className="text-xs font-semibold text-[var(--muted)]">
                        {item.likedAtLabel}
                      </p>

                      <div className="rounded-[12px] bg-[var(--sage)] p-3 text-xs text-[var(--ink)]">
                        “{item.icebreaker}”
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {item.sharedInterests.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-[8px] bg-[var(--lime-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ink)]"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>

                    {locked ? (
<<<<<<< HEAD
                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[var(--line)] bg-[var(--sage)] px-3.5 py-2.5 text-xs font-semibold text-[var(--ink)]">
                        <span>Unlock with Plus (₹50/mo)</span>
                      </div>
=======
                      <Link
                        href="/plans"
                        className="mt-4 block rounded-[12px] border border-[#B8DDF0] bg-[#E8F4F8] px-3.5 py-2.5 text-center text-xs font-semibold text-[#1C2134] transition-colors hover:bg-[#D6EEF8]"
                      >
                        Unlock with Plus (₹50/mo) → View Plans
                      </Link>
>>>>>>> 7a441d45edf374380577ab6c3b0d56dea0f552a1
                    ) : (
                      <div className="mt-5 grid grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => handlePass(item.id)}
                          className="v2-btn-secondary"
                        >
                          <X className="h-4 w-4" />
                          <span>Pass</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleLikeBack(item)}
                          className="v2-btn-primary"
                        >
                          <Check className="h-4 w-4 text-[var(--ink)]" />
                          <span>Like back</span>
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </AppShellV2>
    </OnboardingGuard>
  );
}
