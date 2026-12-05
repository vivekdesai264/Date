"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  Heart,
  MapPin,
  PauseCircle,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { AppShellV2 } from "@/components/v2/AppShellV2";
<<<<<<< HEAD
import { useBillingSync } from "@/components/v2/SubscriptionFlowSelector";
import { getEffectiveLimits, getTierConfig } from "@/config/plans";
=======
import { useBillingStatus } from "@/components/v2/SubscriptionLinkPill";
import { getTierLimits } from "@/config/plans";
>>>>>>> 7a441d45edf374380577ab6c3b0d56dea0f552a1
import {
  readDiscoveryPausedV2,
  readDiscoveryPreferencesV2,
  readLastPassedCandidateV2,
  writeDiscoveryPausedV2,
  writeLastPassedCandidateV2,
  type DiscoveryPreferencesV2,
} from "@/lib/v2/date2V2State";
import {
  matchService,
  type CandidateProfile,
  type SwipeAction,
  type SwipeResponse,
} from "@/services/home/matchService";
import { unswipeMockCandidate } from "@/services/home/mockMatchService";

interface ExploreViewV2Props {
  username?: string;
}

export function ExploreViewV2({ username }: ExploreViewV2Props) {
  const router = useRouter();
  const [candidates, setCandidates] = useState<CandidateProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [prefs, setPrefs] = useState<DiscoveryPreferencesV2 | null>(null);
  const [paused, setPaused] = useState(false);
  const [lastPassed, setLastPassed] = useState<CandidateProfile | null>(null);
  const [showUndoScreen, setShowUndoScreen] = useState(false);
<<<<<<< HEAD
  const { tierId } = useBillingSync();
=======
  const { tierId, activeTierName } = useBillingStatus();
>>>>>>> 7a441d45edf374380577ab6c3b0d56dea0f552a1
  const [undoCountToday, setUndoCountToday] = useState(0);
  const [undoLimitMessage, setUndoLimitMessage] = useState<string | null>(null);
  const [matchedResult, setMatchedResult] = useState<{
    swipe: SwipeResponse;
    candidate: CandidateProfile;
  } | null>(null);

  const loadCandidates = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    try {
      const currentPrefs = readDiscoveryPreferencesV2();
      setPrefs(currentPrefs);
      setPaused(readDiscoveryPausedV2());
      setLastPassed(readLastPassedCandidateV2());
      if (typeof window !== "undefined") {
        const key = `date2_v1_undo_${new Date().toISOString().slice(0, 10)}`;
        const count = Number(window.localStorage.getItem(key) ?? "0");
        setUndoCountToday(Number.isFinite(count) ? count : 0);
      }

      const res = await matchService.getDeck(signal);
      const filtered = (res.candidates ?? []).filter((c) => {
        const withinDistance =
          (c.distanceKm ?? 5) <= Math.max(1, currentPrefs.distanceKm);
        const age = c.age ?? 25;
        const withinAge =
          age >= currentPrefs.ageMin && age <= currentPrefs.ageMax;
        return withinDistance && withinAge;
      });
      setCandidates(filtered);
    } catch {
      // Ignore abort
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadCandidates(controller.signal);
    return () => controller.abort();
  }, [loadCandidates]);

  const current = candidates[0] ?? null;

  const handleAction = async (action: SwipeAction) => {
    if (!current || busy) return;
    setBusy(true);
    try {
      const result = await matchService.swipe({
        candidateId: current.id,
        action,
      });

      if (action === "DISLIKE") {
        writeLastPassedCandidateV2(current);
        setLastPassed(current);
      }

      setCandidates((prev) => prev.filter((c) => c.id !== current.id));

      if (result.matched) {
        setMatchedResult({ swipe: result, candidate: current });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleUndoPass = () => {
    if (!lastPassed) return;
<<<<<<< HEAD
    const dailyLimit = getEffectiveLimits(tierId).dailyUndoPasses;
=======
    const dailyLimit = getTierLimits(tierId).dailyUndoPasses;
>>>>>>> 7a441d45edf374380577ab6c3b0d56dea0f552a1
    if (dailyLimit !== -1 && undoCountToday >= dailyLimit) {
      const planLabel = tierId ? getTierConfig(tierId).name : "your current";
      setUndoLimitMessage(
<<<<<<< HEAD
        `Daily Undo Pass limit reached (${undoCountToday}/${dailyLimit} on ${planLabel} plan). Select Plus (₹50/mo) or Premium (₹100/mo) via Subscription & Billing for more.`
=======
        activeTierName
          ? `Daily Undo Pass limit reached (${undoCountToday}/${dailyLimit} on ${activeTierName}). Upgrade to Premium (₹100/mo) for unlimited passes.`
          : "Undo Passes unlock with Plus (₹50/mo) or Premium (₹100/mo)."
>>>>>>> 7a441d45edf374380577ab6c3b0d56dea0f552a1
      );
      return;
    }
    const nextCount = undoCountToday + 1;
    setUndoCountToday(nextCount);
    setUndoLimitMessage(null);
    if (typeof window !== "undefined") {
      const key = `date2_v1_undo_${new Date().toISOString().slice(0, 10)}`;
      window.localStorage.setItem(key, String(nextCount));
    }
    unswipeMockCandidate(lastPassed.id);
    setCandidates((prev) => [
      lastPassed,
      ...prev.filter((c) => c.id !== lastPassed.id),
    ]);
    writeLastPassedCandidateV2(null);
    setLastPassed(null);
    setShowUndoScreen(false);
  };

  // Page 6 & 21: "You two clicked." Match Celebration
  if (matchedResult) {
    const matchName = matchedResult.candidate.name;
    const matchInitial = matchName.slice(0, 1).toUpperCase();
    const userInitial = (username?.trim().slice(0, 1) || "S").toUpperCase();
    const sharedText =
      matchedResult.candidate.sharedInterests &&
        matchedResult.candidate.sharedInterests.length > 0
        ? matchedResult.candidate.sharedInterests
          .slice(0, 2)
          .join(" and ")
          .toLowerCase()
        : "coffee and live music";

    return (
      <AppShellV2
        activeNav="explore"
        eyebrow="DISCOVERY"
        title="You two clicked."
        subtitle={`You and ${matchName} liked each other.`}
        onBack={() => setMatchedResult(null)}
      >
        <div className="mx-auto max-w-lg space-y-6">
          {/* Overlapping Initials Graphic on Lime Match Backdrop */}
          <div className="relative flex min-h-[210px] items-center justify-center overflow-hidden rounded-[24px] border border-[var(--ink)] bg-[var(--lime)] p-8">
            <Sparkles
              aria-hidden="true"
              className="absolute left-8 top-8 h-5 w-5 text-[var(--ink)]"
            />
            <Sparkles
              aria-hidden="true"
              className="absolute bottom-8 right-8 h-5 w-5 text-[var(--ink)]"
            />
            <div className="flex items-center justify-center">
              <div className="flex h-28 w-28 items-center justify-center rounded-full bg-[var(--white)] text-3xl font-semibold text-[var(--ink)]">
                {userInitial}
              </div>
              <div className="-ml-5 flex h-28 w-28 items-center justify-center rounded-full border-4 border-[var(--white)] bg-[var(--sage)] text-3xl font-semibold text-[var(--ink)]">
                {matchInitial}
              </div>
            </div>
          </div>

          {/* Shared Interest Icebreaker */}
          <div className="rounded-[16px] border border-[var(--line)] bg-[var(--sage)] p-5">
            <p className="text-sm font-semibold text-[var(--ink)]">
              You both like {sharedText}
            </p>
            <p className="mt-1 text-sm text-[var(--muted)]">
              “Found any good live gigs lately?”
            </p>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              onClick={() => {
                const convId = matchedResult.swipe.conversationId ?? "conv-maya";
                router.push(
                  `/chats?id=${encodeURIComponent(convId)}&firstMove=1`
                );
              }}
              className="v2-btn-primary w-full"
            >
              Start chat
            </button>
            <button
              type="button"
              onClick={() => setMatchedResult(null)}
              className="v2-btn-secondary w-full"
            >
              Keep exploring
            </button>
          </div>
        </div>
      </AppShellV2>
    );
  }

  // Page 49: "Passed too fast?" Undo Pass View
  if (showUndoScreen && lastPassed) {
    return (
      <AppShellV2
        activeNav="explore"
        eyebrow="DISCOVERY"
        title="Passed too fast?"
        subtitle="You can bring the last profile back."
        onBack={() => setShowUndoScreen(false)}
      >
        <div className="mx-auto max-w-lg space-y-6">
          <div className="rounded-[24px] border border-[var(--ink)] bg-[var(--magenta-soft)] p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--blue)]">
                  LAST PROFILE
                </p>
                <h2 className="mt-1.5 text-2xl font-semibold text-[var(--ink)]">
                  Back to {lastPassed.name}?
                </h2>
                <p className="mt-1.5 text-sm text-[var(--muted)]">
                  {lastPassed.age} · {lastPassed.distanceKm ?? 4} km away · Face
                  scan verified
                </p>
              </div>
              <RotateCcw className="h-6 w-6 shrink-0 text-[var(--blue)]" />
            </div>
          </div>

          {undoLimitMessage && (
<<<<<<< HEAD
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[var(--magenta)] bg-[var(--magenta-soft)] px-4 py-3 text-xs font-semibold text-[var(--ink)]">
              <span>{undoLimitMessage}</span>
=======
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-[14px] border border-[#EE78A4] bg-[#EE78A4]/15 px-4 py-3 text-xs font-semibold text-[#1C2134]">
              <span>{undoLimitMessage}</span>
              <Link
                href="/plans"
                className="inline-flex min-h-[36px] items-center rounded-[10px] bg-[#1C2134] px-3 text-xs font-semibold text-white hover:bg-[#2A304A]"
              >
                View Plans
              </Link>
>>>>>>> 7a441d45edf374380577ab6c3b0d56dea0f552a1
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              onClick={handleUndoPass}
              className="flex min-h-[52px] w-full items-center justify-center rounded-[14px] border border-[var(--ink)] bg-[var(--lime)] px-6 text-sm font-semibold text-[var(--ink)] shadow-[0_3px_0_0_var(--ink)] hover:bg-[var(--lime-hover)]"
            >
              Undo pass
            </button>
            <button
              type="button"
              onClick={() => setShowUndoScreen(false)}
              className="v2-btn-secondary w-full"
            >
              Keep exploring
            </button>
          </div>
        </div>
      </AppShellV2>
    );
  }

  // Page 60 Paused State Notice
  if (paused) {
    return (
      <AppShellV2
        activeNav="explore"
        eyebrow="DISCOVERY"
        title="Discovery is paused"
        subtitle="You’re taking a breather right now."
      >
        <div className="mx-auto max-w-lg space-y-6">
          <div className="rounded-[24px] border border-[var(--lime-soft)] bg-[var(--lime-soft)] p-6">
            <div className="flex items-center gap-3">
              <PauseCircle className="h-6 w-6 text-[var(--ink)]" />
              <p className="text-base font-semibold text-[var(--ink)]">
                While you’re paused
              </p>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
              New people won’t see your profile. You can still chat with
              existing matches or resume discovery whenever you’re ready.
            </p>
          </div>

          <div className="space-y-3">
            <button
              type="button"
              onClick={() => {
                writeDiscoveryPausedV2(false);
                setPaused(false);
              }}
              className="v2-btn-primary w-full"
            >
              Resume discovery
            </button>
            <Link href="/chats" className="v2-btn-secondary w-full">
              Go to Chats
            </Link>
          </div>
        </div>
      </AppShellV2>
    );
  }

  return (
    <AppShellV2
      activeNav="explore"
      eyebrow="DISCOVERY"
      title="Explore"
      subtitle={
        prefs
          ? `Within ${prefs.distanceKm} km · Ages ${prefs.ageMin}–${prefs.ageMax} · ${prefs.dateIntention}`
          : "Verified people who share your vibe."
      }
      rightSlot={
        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {lastPassed && (
            <button
              type="button"
              onClick={() => setShowUndoScreen(true)}
              aria-label="Undo last pass"
              className="inline-flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center gap-1.5 rounded-[8px] border border-[var(--line)] bg-white px-2.5 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--sage)] sm:min-h-[44px] sm:px-3 sm:py-2"
            >
              <RotateCcw className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">Undo pass</span>
            </button>
          )}
          <Link
            href="/discovery-preferences"
            className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-[8px] border border-[var(--line)] bg-[var(--sage)] px-2.5 py-1.5 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--lime-soft)] sm:min-h-[44px] sm:px-3 sm:py-2"
          >
            <SlidersHorizontal className="h-4 w-4 shrink-0" />
            <span>Filters</span>
          </Link>
        </div>
      }
    >
      {loading ? (
        <div className="mx-auto max-w-lg rounded-[24px] border border-[var(--line)] bg-white p-10 text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-[var(--lime-soft)] border-t-[var(--ink)]" />
          <p className="mt-3 text-sm font-semibold text-[var(--muted)]">
            Finding people nearby...
          </p>
        </div>
      ) : !current ? (
        /* Page 22: "That's everyone nearby." Empty State */
        <div className="mx-auto max-w-lg space-y-6 py-4">
          <div>
            <h2 className="text-[28px] font-semibold leading-9 text-[var(--ink)]">
              That’s everyone nearby.
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Check back for new people near you.
            </p>
          </div>

          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[var(--lime-soft)] text-[var(--blue)]">
            <Heart className="h-8 w-8" />
          </div>

          <div className="rounded-[16px] bg-[var(--lime-soft)] p-5">
            <p className="text-sm font-semibold text-[var(--ink)]">
              Want to see more people?
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
              You can update your distance and discovery preferences at any
              time.
            </p>
          </div>

          <div className="space-y-3">
            <Link
              href="/discovery-preferences"
              className="flex min-h-[52px] w-full items-center justify-center rounded-[14px] border border-[var(--ink)] bg-[var(--lime)] px-6 text-sm font-semibold text-[var(--ink)] shadow-[0_3px_0_0_var(--ink)] hover:bg-[var(--lime-hover)]"
            >
              Discovery preferences
            </Link>
            <button
              type="button"
              onClick={() => {
                unswipeMockCandidate("cand-3");
                void loadCandidates();
              }}
              className="v2-btn-secondary w-full"
            >
              Reload nearby profiles
            </button>
          </div>
        </div>
      ) : (
        <div className="mx-auto max-w-xl space-y-5">
          {/* Profile Card */}
          <article className="overflow-hidden rounded-[24px] border border-[var(--line)] bg-white shadow-card">
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--sage)] sm:aspect-[16/11]">
              {current.photoUrl ? (
                <img
                  src={current.photoUrl}
                  alt={current.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-5xl font-semibold text-[var(--ink)]">
                  {current.name.slice(0, 1)}
                </div>
              )}

              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent p-6 text-white">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-2xl font-semibold text-white">
                    {current.name}, {current.age}
                  </h2>
                  {current.verified && (
                    <span className="inline-flex items-center gap-1 rounded-[8px] bg-[var(--lime)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ink)]">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Face scan verified
                    </span>
                  )}
                </div>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-[var(--line)]">
                  <MapPin className="h-4 w-4" />
                  <span>
                    {current.location} · {current.distanceKm ?? 2.4} km away
                  </span>
                </p>
              </div>
            </div>

            <div className="space-y-4 p-6">
              {current.occupation && (
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
                  {current.occupation}
                  {current.pronouns ? ` · ${current.pronouns}` : ""}
                </p>
              )}

              {current.bio && (
                <p className="text-base leading-6 text-[var(--ink)]">
                  {current.bio}
                </p>
              )}

              {current.interests && current.interests.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {current.interests.map((interest) => {
                    const isShared = current.sharedInterests?.includes(interest);
                    return (
                      <span
                        key={interest}
                        className={`rounded-[8px] px-3 py-1.5 text-xs font-semibold ${isShared
<<<<<<< HEAD
                          ? "bg-[var(--lime-soft)] text-[var(--ink)]"
                          : "bg-[var(--sage)] text-[var(--muted)]"
=======
                          ? "bg-[#D6EEF8] text-[#1C2134]"
                          : "bg-[#F6F6F3] text-[#505A78]"
>>>>>>> 7a441d45edf374380577ab6c3b0d56dea0f552a1
                          }`}
                      >
                        {interest}
                      </span>
                    );
                  })}
                </div>
              )}

              {/* Primary Action Controls (>= 48px) */}
              <div className="grid grid-cols-3 gap-3 pt-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleAction("DISLIKE")}
                  className="flex min-h-[52px] items-center justify-center gap-2 rounded-[12px] border border-[var(--line)] bg-[var(--sage)] px-4 text-sm font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--lime-soft)] disabled:opacity-50"
                >
                  <X className="h-5 w-5" />
                  <span>Pass</span>
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleAction("SUPER_LIKE")}
                  className="flex min-h-[52px] items-center justify-center gap-2 rounded-[12px] border border-[var(--line)] bg-[var(--lime-soft)] px-4 text-sm font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--lime)] disabled:opacity-50"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Priority</span>
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleAction("LIKE")}
                  className="flex min-h-[52px] items-center justify-center gap-2 rounded-[12px] bg-[var(--ink)] px-4 text-sm font-semibold text-white transition-colors hover:bg-[var(--ink-hover)] disabled:opacity-50"
                >
                  <Check className="h-5 w-5 text-[var(--lime)]" />
                  <span>Like</span>
                </button>
              </div>
            </div>
          </article>
        </div>
      )}
    </AppShellV2>
  );
}
