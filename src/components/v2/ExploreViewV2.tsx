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
import { useBillingStatus } from "@/components/v2/SubscriptionLinkPill";
import { getTierLimits } from "@/config/plans";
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
  const { tierId, activeTierName } = useBillingStatus();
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
    const dailyLimit = getTierLimits(tierId).dailyUndoPasses;
    if (dailyLimit !== -1 && undoCountToday >= dailyLimit) {
      setUndoLimitMessage(
        activeTierName
          ? `Daily Undo Pass limit reached (${undoCountToday}/${dailyLimit} on ${activeTierName}). Upgrade to Premium (₹100/mo) for unlimited passes.`
          : "Undo Passes unlock with Plus (₹50/mo) or Premium (₹100/mo)."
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
          {/* Overlapping Initials Graphic matching Pages 6 & 21 */}
          <div className="relative flex min-h-[210px] items-center justify-center overflow-hidden rounded-[24px] bg-[#C6A0FF]/45 p-8">
            <Sparkles
              aria-hidden="true"
              className="absolute left-8 top-8 h-5 w-5 text-[#1C2134]"
            />
            <Sparkles
              aria-hidden="true"
              className="absolute bottom-8 right-8 h-5 w-5 text-[#1C2134]"
            />
            <div className="flex items-center justify-center">
              <div className="flex h-28 w-28 items-center justify-center rounded-full bg-[#EE78A4] text-3xl font-semibold text-[#1C2134] shadow-sm">
                {userInitial}
              </div>
              <div className="-ml-5 flex h-28 w-28 items-center justify-center rounded-full border-4 border-white bg-[#E8F4F8] text-3xl font-semibold text-[#1C2134] shadow-sm">
                {matchInitial}
              </div>
            </div>
          </div>

          {/* Shared Interest Icebreaker */}
          <div className="rounded-[16px] border border-[#B8DDF0] bg-[#E8F4F8]/80 p-5">
            <p className="text-sm font-semibold text-[#1C2134]">
              You both like {sharedText}
            </p>
            <p className="mt-1 text-sm text-[#505A78]">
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
              className="v2-btn-sky w-full"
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
          <div className="rounded-[24px] border border-[#1C2134] bg-[#EE78A4]/25 p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#4F39CE]">
                  LAST PROFILE
                </p>
                <h2 className="mt-1.5 text-2xl font-semibold text-[#1C2134]">
                  Back to {lastPassed.name}?
                </h2>
                <p className="mt-1.5 text-sm text-[#505A78]">
                  {lastPassed.age} · {lastPassed.distanceKm ?? 4} km away · Face
                  scan verified
                </p>
              </div>
              <RotateCcw className="h-6 w-6 shrink-0 text-[#4F39CE]" />
            </div>
          </div>

          {undoLimitMessage && (
            <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-[14px] border border-[#EE78A4] bg-[#EE78A4]/15 px-4 py-3 text-xs font-semibold text-[#1C2134]">
              <span>{undoLimitMessage}</span>
              <Link
                href="/plans"
                className="inline-flex min-h-[36px] items-center rounded-[10px] bg-[#1C2134] px-3 text-xs font-semibold text-white hover:bg-[#2A304A]"
              >
                View Plans
              </Link>
            </div>
          )}

          <div className="space-y-3">
            <button
              type="button"
              onClick={handleUndoPass}
              className="flex min-h-[52px] w-full items-center justify-center rounded-[14px] border border-[#1C2134] bg-[#DDF56B] px-6 text-sm font-semibold text-[#1C2134] shadow-[0_3px_0_0_#1C2134] hover:bg-[#D2EC58]"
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
          <div className="rounded-[24px] border border-[#C6A0FF] bg-[#C6A0FF]/20 p-6">
            <div className="flex items-center gap-3">
              <PauseCircle className="h-6 w-6 text-[#1C2134]" />
              <p className="text-base font-semibold text-[#1C2134]">
                While you’re paused
              </p>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-[#505A78]">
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
        <div className="flex items-center gap-2">
          {lastPassed && (
            <button
              type="button"
              onClick={() => setShowUndoScreen(true)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[8px] border border-[#B8DDF0] bg-white px-3 py-2 text-xs font-semibold text-[#1C2134] hover:bg-[#E8F4F8]"
            >
              <RotateCcw className="h-4 w-4" />
              <span className="hidden sm:inline">Undo pass</span>
            </button>
          )}
          <Link
            href="/discovery-preferences"
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[8px] border border-[#B8DDF0] bg-[#E8F4F8] px-3 py-2 text-xs font-semibold text-[#1C2134] hover:bg-[#D6EEF8]"
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Filters</span>
          </Link>
        </div>
      }
    >
      {loading ? (
        <div className="mx-auto max-w-lg rounded-[24px] border border-[#B8DDF0] bg-white p-10 text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-[#D6EEF8] border-t-[#1C2134]" />
          <p className="mt-3 text-sm font-semibold text-[#505A78]">
            Finding people nearby...
          </p>
        </div>
      ) : !current ? (
        /* Page 22: "That's everyone nearby." Empty State */
        <div className="mx-auto max-w-lg space-y-6 py-4">
          <div>
            <h2 className="text-[28px] font-semibold leading-9 text-[#1C2134]">
              That’s everyone nearby.
            </h2>
            <p className="mt-1 text-sm text-[#505A78]">
              Check back for new people near you.
            </p>
          </div>

          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-[#C6A0FF]/30 text-[#4F39CE]">
            <Heart className="h-8 w-8" />
          </div>

          <div className="rounded-[16px] bg-[#C6A0FF]/25 p-5">
            <p className="text-sm font-semibold text-[#1C2134]">
              Want to see more people?
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#505A78]">
              You can update your distance and discovery preferences at any
              time.
            </p>
          </div>

          <div className="space-y-3">
            <Link
              href="/discovery-preferences"
              className="flex min-h-[52px] w-full items-center justify-center rounded-[14px] border border-[#1C2134] bg-[#DDF56B] px-6 text-sm font-semibold text-[#1C2134] shadow-[0_3px_0_0_#1C2134] hover:bg-[#D2EC58]"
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
          <article className="overflow-hidden rounded-[24px] border border-[#B8DDF0] bg-white shadow-card">
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#E8F4F8] sm:aspect-[16/11]">
              {current.photoUrl ? (
                <img
                  src={current.photoUrl}
                  alt={current.name}
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-5xl font-semibold text-[#1C2134]">
                  {current.name.slice(0, 1)}
                </div>
              )}

              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#1C2134]/90 via-[#1C2134]/45 to-transparent p-6 text-white">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-2xl font-semibold text-white">
                    {current.name}, {current.age}
                  </h2>
                  {current.verified && (
                    <span className="inline-flex items-center gap-1 rounded-[8px] bg-[#7DE8E8] px-2.5 py-1 text-[11px] font-semibold text-[#1C2134]">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Face scan verified
                    </span>
                  )}
                </div>
                <p className="mt-1 flex items-center gap-1.5 text-sm text-[#E8EAFO]">
                  <MapPin className="h-4 w-4" />
                  <span>
                    {current.location} · {current.distanceKm ?? 2.4} km away
                  </span>
                </p>
              </div>
            </div>

            <div className="space-y-4 p-6">
              {current.occupation && (
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#505A78]">
                  {current.occupation}
                  {current.pronouns ? ` · ${current.pronouns}` : ""}
                </p>
              )}

              {current.bio && (
                <p className="text-base leading-6 text-[#1C2134]">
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
                          ? "bg-[#D6EEF8] text-[#1C2134]"
                          : "bg-[#F6F6F3] text-[#505A78]"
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
                  className="flex min-h-[52px] items-center justify-center gap-2 rounded-[12px] border border-[#B8DDF0] bg-[#E8F4F8] px-4 text-sm font-semibold text-[#1C2134] transition-colors hover:bg-[#D6EEF8] disabled:opacity-50"
                >
                  <X className="h-5 w-5" />
                  <span>Pass</span>
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleAction("SUPER_LIKE")}
                  className="flex min-h-[52px] items-center justify-center gap-2 rounded-[12px] border border-[#C6A0FF] bg-[#C6A0FF]/30 px-4 text-sm font-semibold text-[#1C2134] transition-colors hover:bg-[#C6A0FF]/45 disabled:opacity-50"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Priority</span>
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleAction("LIKE")}
                  className="flex min-h-[52px] items-center justify-center gap-2 rounded-[12px] bg-[#1C2134] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#2A304A] disabled:opacity-50"
                >
                  <Check className="h-5 w-5 text-[#7DE8E8]" />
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
