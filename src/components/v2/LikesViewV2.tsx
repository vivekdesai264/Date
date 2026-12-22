"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart, Lock, ShieldCheck, Sparkles, X } from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import { useBillingSync } from "@/components/v2/SubscriptionFlowSelector";
import { getEffectiveLimits } from "@/config/plans";
import {
  readIncomingLikesV2,
  writeIncomingLikesV2,
  type IncomingLikeProfileV2,
} from "@/lib/v2/date2V2State";
import { addMockConversationFromMatch } from "@/services/chat/mockChatService";

export function LikesViewV2() {
  const router = useRouter();
  const [likes, setLikes] = useState<IncomingLikeProfileV2[]>([]);
  const [loading, setLoading] = useState(true);
  const { tierId } = useBillingSync();
  const [matchedProfile, setMatchedProfile] = useState<{
    profile: IncomingLikeProfileV2;
    conversationId: string;
  } | null>(null);

  useEffect(() => {
    setLikes(readIncomingLikesV2());
    setLoading(false);
  }, []);

  const canSeeAllLikes = getEffectiveLimits(tierId).canSeeAllLikes;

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
        topBarTitle="Likes"
        eyebrow="DISCOVER"
        title="You two clicked."
        subtitle={`You and ${profile.name} liked each other.`}
        onBack={() => setMatchedProfile(null)}
      >
        <div className="mx-auto max-w-lg space-y-5">
          <div className="relative flex min-h-[200px] items-center justify-center rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-lime)] p-8">
            <Sparkles className="absolute left-8 top-8 h-5 w-5 text-[var(--d2-ink-on-lime)]" />
            <Sparkles className="absolute bottom-8 right-8 h-5 w-5 text-[var(--d2-ink-on-lime)]" />
            <div className="flex items-center">
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[var(--d2-card)] text-3xl font-semibold text-[var(--d2-ink)]">
                Y
              </div>
              <div className="-ml-4 flex h-24 w-24 items-center justify-center rounded-full border-4 border-[var(--d2-card)] bg-[var(--d2-muted-fill)] text-3xl font-semibold text-[var(--d2-ink)]">
                {profile.initial}
              </div>
            </div>
          </div>

          <div className="rounded-[16px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5">
            <p className="text-sm font-semibold text-[var(--d2-ink)]">
              You both like{" "}
              {profile.sharedInterests.slice(0, 2).join(" and ").toLowerCase()}
            </p>
            <p className="mt-1 text-sm text-[var(--d2-muted)]">
              &ldquo;{profile.icebreaker}&rdquo;
            </p>
          </div>

          <div className="space-y-2.5">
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
        topBarTitle="Likes"
        eyebrow="DISCOVER"
        title="Likes you"
        subtitle="Like someone back to make it a match."
      >
        {loading ? (
          <div className="rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-10 text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-[var(--d2-muted-fill)] border-t-[var(--d2-ink)]" />
            <p className="mt-3 text-sm font-semibold text-[var(--d2-muted)]">
              Loading likes...
            </p>
          </div>
        ) : likes.length === 0 ? (
          <div className="mx-auto max-w-lg space-y-5 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-6 text-center sm:p-8">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--d2-pale-lime)] text-[var(--d2-pale-lime-ink)]">
              <Heart className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-[var(--d2-ink)]">
                All caught up on Likes
              </h2>
              <p className="mt-1 text-sm text-[var(--d2-muted)]">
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
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] px-4 py-3 text-xs text-[var(--d2-pale-lime-ink)]">
                <div className="flex items-center gap-2.5">
                  <Lock className="h-4 w-4 shrink-0 text-[var(--d2-blue)]" />
                  <span>
                    Select <strong>Plus (₹50/mo)</strong> or{" "}
                    <strong>Premium (₹100/mo)</strong> in Subscription &amp;
                    Billing to reveal all {likes.length} likes.
                  </span>
                </div>
                <Link
                  href="/plans"
                  className="font-bold text-[var(--d2-blue)] hover:underline"
                >
                  View plans
                </Link>
              </div>
            )}

            {/* Photo-first card grid: 2 columns on phones, auto-fill above */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-[repeat(auto-fill,minmax(230px,1fr))] sm:gap-4">
              {likes.map((item, idx) => {
                const locked = !canSeeAllLikes && idx >= 1;
                const primaryInterest =
                  item.sharedInterests[0] ?? item.likedAtLabel;
                return (
                  <article
                    key={item.id}
                    className="relative flex min-w-0 flex-col overflow-hidden rounded-[18px] border border-[var(--d2-hairline)] bg-[var(--d2-card)]"
                  >
                    <div
                      className={`flex min-w-0 flex-1 flex-col ${
                        locked ? "pointer-events-none select-none blur-sm" : ""
                      }`}
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--d2-muted-fill)]">
                        {item.photoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={item.photoUrl}
                            alt={item.name}
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-3xl font-bold text-[var(--d2-ink)]">
                            {item.initial}
                          </div>
                        )}
                        {item.verified && (
                          <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-[var(--d2-lime)] px-2 py-0.5 text-[10px] font-semibold text-[var(--d2-ink-on-lime)]">
                            <ShieldCheck className="h-3 w-3" />
                            <span>Verified</span>
                          </span>
                        )}
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2.5 p-3 sm:p-4">
                        <div className="flex min-w-0 items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h2 className="truncate text-sm font-bold text-[var(--d2-ink)] sm:text-base">
                              {item.name}, {item.age}
                            </h2>
                            <p className="mt-0.5 truncate text-[11px] text-[var(--d2-muted)] sm:text-xs">
                              {primaryInterest}
                              {item.distanceKm > 0
                                ? ` · ${item.distanceKm} km`
                                : ""}
                            </p>
                          </div>

                          {!locked && (
                            <button
                              type="button"
                              onClick={() => handleLikeBack(item)}
                              aria-label={`Like ${item.name} back`}
                              title={`Like ${item.name} back`}
                              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--d2-lime)] text-[var(--d2-ink-on-lime)] transition-colors hover:bg-[var(--d2-lime-hover)]"
                            >
                              <Heart className="h-4 w-4" />
                            </button>
                          )}
                        </div>

                        {item.icebreaker && (
                          <p className="line-clamp-2 rounded-[10px] bg-[var(--d2-muted-fill)] px-2.5 py-2 text-[11px] text-[var(--d2-ink)] sm:text-xs">
                            &ldquo;{item.icebreaker}&rdquo;
                          </p>
                        )}
                      </div>
                    </div>

                    {locked ? (
                      <div className="border-t border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-3 py-2.5 text-center text-[11px] font-semibold text-[var(--d2-ink)]">
                        Unlock with Plus (₹50/mo)
                      </div>
                    ) : (
                      <div className="grid grid-cols-2 gap-1.5 border-t border-[var(--d2-hairline)] px-3 py-2.5">
                        <button
                          type="button"
                          onClick={() => handlePass(item.id)}
                          className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-[8px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-2 text-xs font-semibold text-[var(--d2-ink)] hover:bg-[var(--d2-muted-fill)]"
                        >
                          <X className="h-3.5 w-3.5 shrink-0" />
                          <span>Pass</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleLikeBack(item)}
                          className="inline-flex min-h-[36px] items-center justify-center gap-1 rounded-[8px] bg-[var(--d2-lime)] px-2 text-xs font-bold text-[var(--d2-ink-on-lime)] hover:bg-[var(--d2-lime-hover)]"
                        >
                          <Heart className="h-3.5 w-3.5 shrink-0" />
                          <span>Match</span>
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>

            {/* Match Hint Banner */}
            <div className="flex items-center gap-2.5 rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] px-4 py-3 text-xs font-medium text-[var(--d2-pale-lime-ink)]">
              <Heart className="h-4 w-4 shrink-0 text-[var(--d2-blue)]" />
              <span>
                When you both like each other, you can start chatting.
              </span>
            </div>
          </div>
        )}
      </AppShellV2>
    </OnboardingGuard>
  );
}
