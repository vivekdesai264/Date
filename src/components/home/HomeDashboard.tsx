"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronRight,
  Eye,
  Heart,
  PauseCircle,
  RotateCcw,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import { useBillingSync } from "@/components/v2/SubscriptionFlowSelector";
import { getEffectiveLimits, getTierConfig } from "@/config/plans";
import { useDiscoveryStatus } from "@/hooks/useDiscoveryStatus";
import {
  readDiscoveryPreferencesV2,
  readIncomingLikesV2,
  readLastPassedCandidateV2,
  readProfilePromptV2,
  writeIncomingLikesV2,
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
import type { AuthUser } from "@/services/auth/types";

interface HomeDashboardProps {
  user?: AuthUser | null;
}

export function HomeDashboard({ user }: HomeDashboardProps) {
  const router = useRouter();
  const { tierId } = useBillingSync();
  const { isDiscoveryPaused, hydrated, resumeDiscovery } =
    useDiscoveryStatus();

  const [candidates, setCandidates] = useState<CandidateProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [prefs, setPrefs] = useState<DiscoveryPreferencesV2 | null>(null);
  const [promptQuestion, setPromptQuestion] = useState(
    "A Sunday with me looks like..."
  );

  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const [lastPassed, setLastPassed] = useState<CandidateProfile | null>(null);
  const [undoCountToday, setUndoCountToday] = useState(0);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const [detailCandidate, setDetailCandidate] =
    useState<CandidateProfile | null>(null);
  const [matchedResult, setMatchedResult] = useState<{
    swipe: SwipeResponse;
    candidate: CandidateProfile;
  } | null>(null);

  const loadCandidates = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    try {
      const currentPrefs = readDiscoveryPreferencesV2();
      setPrefs(currentPrefs);
      setLastPassed(readLastPassedCandidateV2());
      setPromptQuestion(readProfilePromptV2().question);

      if (typeof window !== "undefined") {
        const key = `date2_v1_undo_${new Date().toISOString().slice(0, 10)}`;
        const count = Number(window.localStorage.getItem(key) ?? "0");
        setUndoCountToday(Number.isFinite(count) ? count : 0);
      }

      if (isDiscoveryPaused) {
        setCandidates([]);
        return;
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
      // Ignore abort on unmount
    } finally {
      setLoading(false);
    }
  }, [isDiscoveryPaused]);

  useEffect(() => {
    if (!hydrated) return;
    const controller = new AbortController();
    void loadCandidates(controller.signal);
    return () => controller.abort();
  }, [hydrated, loadCandidates]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleCandidates = useMemo(() => {
    if (!normalizedQuery) return candidates;
    return candidates.filter((c) => {
      const haystack = [
        c.name,
        c.location ?? "",
        c.occupation ?? "",
        c.bio ?? "",
        ...c.interests,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    });
  }, [candidates, normalizedQuery]);

  const current = visibleCandidates[0] ?? null;

  const showTransientNotice = (msg: string) => {
    setStatusNotice(msg);
    window.setTimeout(() => {
      setStatusNotice((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const handleAction = async (
    target: CandidateProfile,
    action: SwipeAction
  ) => {
    if (busy) return;
    setBusy(true);
    try {
      const result = await matchService.swipe({
        candidateId: target.id,
        action,
      });

      if (action === "DISLIKE") {
        writeLastPassedCandidateV2(target);
        setLastPassed(target);
        showTransientNotice(`Passed on ${target.name}.`);
      } else if (!result.matched) {
        // Persist non-mutual Likes into the shared Likes store so they show up in /likes
        const existingLikes = readIncomingLikesV2();
        if (!existingLikes.some((item) => item.id === target.id)) {
          writeIncomingLikesV2([
            {
              id: target.id,
              name: target.name,
              age: target.age ?? 25,
              location: target.location ?? "Nearby",
              distanceKm: target.distanceKm ?? 2.5,
              verified: Boolean(target.verified),
              sharedInterests:
                target.sharedInterests && target.sharedInterests.length > 0
                  ? target.sharedInterests
                  : target.interests.slice(0, 2),
              icebreaker:
                target.bio ?? "Would love to plan coffee nearby sometime.",
              photoUrl: target.photoUrl,
              likedAtLabel:
                action === "SUPER_LIKE" ? "Super Liked from Home" : "Liked from Home",
              initial: target.name.slice(0, 1).toUpperCase(),
            },
            ...existingLikes,
          ]);
        }
        showTransientNotice(
          action === "SUPER_LIKE"
            ? `Sent Priority Super Like to ${target.name}.`
            : `Liked ${target.name} — added to Likes.`
        );
      }

      setCandidates((prev) => prev.filter((c) => c.id !== target.id));
      if (detailCandidate?.id === target.id) {
        setDetailCandidate(null);
      }

      if (result.matched) {
        setMatchedResult({ swipe: result, candidate: target });
      }
    } finally {
      setBusy(false);
    }
  };

  const handleUndoPass = () => {
    if (!lastPassed) return;
    const dailyLimit = getEffectiveLimits(tierId).dailyUndoPasses;
    if (dailyLimit !== -1 && undoCountToday >= dailyLimit) {
      const planLabel = tierId ? getTierConfig(tierId).name : "your current";
      showTransientNotice(
        `Daily Undo limit reached (${undoCountToday}/${dailyLimit} on ${planLabel} plan). Upgrade in Subscription & Billing for more.`
      );
      return;
    }

    const nextCount = undoCountToday + 1;
    setUndoCountToday(nextCount);
    if (typeof window !== "undefined") {
      const key = `date2_v1_undo_${new Date().toISOString().slice(0, 10)}`;
      window.localStorage.setItem(key, String(nextCount));
    }

    unswipeMockCandidate(lastPassed.id);
    setCandidates((prev) => [
      lastPassed,
      ...prev.filter((c) => c.id !== lastPassed.id),
    ]);
    showTransientNotice(`Brought back ${lastPassed.name}.`);
    writeLastPassedCandidateV2(null);
    setLastPassed(null);
  };

  if (matchedResult) {
    const matchName = matchedResult.candidate.name;
    const matchInitial = matchName.slice(0, 1).toUpperCase();
    const userInitial = (user?.username?.trim().slice(0, 1) || "Y").toUpperCase();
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
        activeNav="home"
        eyebrow="HOME"
        title="You two clicked."
        subtitle={`You and ${matchName} liked each other.`}
        onBack={() => setMatchedResult(null)}
      >
        <div className="mx-auto max-w-lg space-y-6">
          <div className="relative flex min-h-[210px] items-center justify-center overflow-hidden rounded-[20px] border border-[var(--line)] bg-[var(--lime-soft)] p-8">
            <Sparkles
              aria-hidden="true"
              className="absolute left-8 top-8 h-5 w-5 text-[var(--ink)]"
            />
            <Sparkles
              aria-hidden="true"
              className="absolute bottom-8 right-8 h-5 w-5 text-[var(--ink)]"
            />
            <div className="flex items-center justify-center">
              <div className="flex h-28 w-28 items-center justify-center rounded-full bg-[var(--lime)] text-3xl font-semibold text-[var(--ink)]">
                {userInitial}
              </div>
              <div className="-ml-5 flex h-28 w-28 items-center justify-center rounded-full border-4 border-[var(--white)] bg-[var(--sage)] text-3xl font-semibold text-[var(--ink)]">
                {matchInitial}
              </div>
            </div>
          </div>

          <div className="rounded-[16px] border border-[var(--line)] bg-[var(--sage)] p-5">
            <p className="text-sm font-semibold text-[var(--ink)]">
              You both like {sharedText}
            </p>
            <p className="mt-1 text-sm text-[var(--muted)]">
              “Want to grab a table at a partner spot this week?”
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
              Keep discovering
            </button>
          </div>
        </div>
      </AppShellV2>
    );
  }

  return (
    <AppShellV2
      activeNav="home"
      eyebrow="HOME"
      title="Discover matches"
      subtitle={
        prefs
          ? `Within ${prefs.distanceKm} km · Ages ${prefs.ageMin}–${prefs.ageMax} · ${prefs.dateIntention}`
          : "Verified people nearby who match your vibe."
      }
      rightSlot={
        <div className="flex shrink-0 items-center gap-1.5">
          {lastPassed && (
            <button
              type="button"
              onClick={handleUndoPass}
              aria-label="Undo last pass"
              title="Undo last pass"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--white)] text-[var(--ink)] transition-colors hover:bg-[var(--sage)] sm:h-11 sm:w-11"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setSearchOpen((o) => !o)}
            aria-label="Search profiles"
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors sm:h-11 sm:w-11 ${
              searchOpen
                ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--white)]"
                : "border-[var(--line)] bg-[var(--white)] text-[var(--ink)] hover:bg-[var(--sage)]"
            }`}
          >
            <Search className="h-4 w-4" />
          </button>
          <Link
            href="/discovery-preferences"
            aria-label="Discovery filters"
            className="inline-flex h-10 items-center gap-1.5 rounded-full border border-[var(--line)] bg-[var(--sage)] px-3 text-xs font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--lime-soft)] sm:h-11"
          >
            <SlidersHorizontal className="h-4 w-4 shrink-0" />
            <span className="hidden sm:inline">Filters</span>
          </Link>
        </div>
      }
    >
      <div className="space-y-6">
        {isDiscoveryPaused ? (
          <div className="mx-auto max-w-lg space-y-6 rounded-[24px] border border-[var(--line)] bg-[var(--white)] p-6 text-center shadow-card sm:p-8">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--lime-soft)] text-[var(--ink)]">
              <PauseCircle className="h-8 w-8" />
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-semibold text-[var(--ink)]">
                Discovery is paused
              </h2>
              <p className="text-sm leading-relaxed text-[var(--muted)]">
                New people can&apos;t see your profile right now, and matching
                is paused. You can still chat with your existing matches.
              </p>
            </div>
            <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={resumeDiscovery}
                className="v2-btn-primary"
              >
                Resume discovery
              </button>
              <Link href="/chats" className="v2-btn-secondary">
                Go to Chats
              </Link>
            </div>
          </div>
        ) : (
          <>
            {searchOpen && (
          <div className="flex items-center gap-2 rounded-[16px] border border-[var(--line)] bg-[var(--white)] px-4 py-2 shadow-sm">
            <Search className="h-4 w-4 shrink-0 text-[var(--muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search people by name, neighborhood, or interests..."
              className="min-h-[44px] flex-1 bg-transparent text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[var(--muted)] hover:bg-[var(--sage)]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        )}

        {statusNotice && (
          <div className="rounded-[14px] border border-[var(--line)] bg-[var(--lime-soft)] px-4 py-2.5 text-xs font-semibold text-[var(--ink)]">
            {statusNotice}
          </div>
        )}

        {loading ? (
          <div className="mx-auto max-w-lg rounded-[24px] border border-[var(--line)] bg-[var(--white)] p-10 text-center">
            <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-[var(--lime-soft)] border-t-[var(--ink)]" />
            <p className="mt-3 text-sm font-semibold text-[var(--muted)]">
              Finding people nearby...
            </p>
          </div>
        ) : visibleCandidates.length === 0 ? (
          <div className="mx-auto max-w-lg space-y-5 rounded-[24px] border border-[var(--line)] bg-[var(--white)] p-6 text-center sm:p-8">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--lime-soft)] text-[var(--blue)]">
              <Heart className="h-7 w-7" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-[var(--ink)]">
                {normalizedQuery
                  ? `No profiles match "${searchQuery}"`
                  : "That’s everyone nearby."}
              </h2>
              <p className="mt-1 text-sm text-[var(--muted)]">
                {normalizedQuery
                  ? "Clear your search filter or widen discovery preferences."
                  : "Reload nearby profiles or update your distance and age range."}
              </p>
            </div>
            <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
              {normalizedQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="v2-btn-primary"
                >
                  Clear search
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    unswipeMockCandidate("cand-3");
                    void loadCandidates();
                  }}
                  className="v2-btn-primary"
                >
                  Reload nearby profiles
                </button>
              )}
              <Link href="/discovery-preferences" className="v2-btn-secondary">
                Discovery preferences
              </Link>
            </div>
          </div>
        ) : (
          current && (
            <div className="mx-auto max-w-xl space-y-4">
              <article className="overflow-hidden rounded-[24px] border border-[var(--line)] bg-[var(--white)] shadow-card">
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--sage)] sm:aspect-[16/11]">
                  {current.photoUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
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

                  <button
                    type="button"
                    onClick={() => setDetailCandidate(current)}
                    aria-label={`View ${current.name} full profile`}
                    className="absolute right-4 top-4 inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-black/65 px-3 text-xs font-semibold text-white backdrop-blur-sm transition-colors hover:bg-black/80"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>Profile details</span>
                  </button>
                </div>

                <div className="space-y-4 p-5 sm:p-6">
                  {/* Overline + Optional Vibe Match */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
                      TODAY&apos;S PICK
                      {typeof current.distanceKm === "number"
                        ? ` · ${current.distanceKm} KM AWAY`
                        : ""}
                    </p>
                    {current.compatibilityScore && (
                      <span className="rounded-full bg-[var(--lime-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ink)]">
                        {current.compatibilityScore}% vibe match
                      </span>
                    )}
                  </div>

                  {/* Name, Age & Verified Pill + Subtitle */}
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h2 className="text-2xl font-extrabold tracking-[-0.02em] text-[var(--ink)] sm:text-[26px]">
                        {current.name}
                        {current.age ? `, ${current.age}` : ""}
                      </h2>
                      {current.verified && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--lime)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ink)]">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Face scan verified
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm text-[var(--muted)]">
                      {current.location ?? "Nearby"} ·{" "}
                      {current.occupation ?? "Member"}
                      {current.pronouns ? ` · ${current.pronouns}` : ""}
                    </p>
                  </div>

                  {/* Interest Pills: shared interests highlighted using current.sharedInterests */}
                  {current.interests.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {current.interests.map((interest) => {
                        const isShared =
                          current.sharedInterests?.includes(interest);
                        return (
                          <span
                            key={interest}
                            className={`rounded-full px-3 py-1.5 text-xs font-semibold ${
                              isShared
                                ? "bg-[var(--lime-soft)] text-[var(--ink)]"
                                : "bg-[var(--sage)] text-[var(--muted)]"
                            }`}
                          >
                            {interest}
                          </span>
                        );
                      })}
                    </div>
                  )}

                  {/* Soft Lime About Box */}
                  {current.bio && (
                    <div className="rounded-2xl bg-[var(--lime-soft)] p-4">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
                        About
                      </p>
                      <p className="mt-1.5 text-[15px] font-semibold leading-snug text-[var(--ink)]">
                        {current.bio}
                      </p>
                    </div>
                  )}

                  {/* 3-Button Action Row (fits cleanly at 320px and scales to 3 columns) */}
                  <div className="grid grid-cols-2 gap-2.5 pt-1 sm:grid-cols-3 sm:gap-3">
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleAction(current, "DISLIKE")}
                      className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--sage)] px-3 py-3 text-sm font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--line)]/60 disabled:opacity-50"
                    >
                      <X className="h-4 w-4 shrink-0" />
                      <span>Pass</span>
                    </button>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleAction(current, "SUPER_LIKE")}
                      className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl border border-[var(--line)] bg-[var(--lime-soft)] px-3 py-3 text-sm font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--lime)] disabled:opacity-50"
                    >
                      <Sparkles className="h-4 w-4 shrink-0" />
                      <span>Super Like</span>
                    </button>

                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleAction(current, "LIKE")}
                      className="col-span-2 flex min-h-[48px] items-center justify-center gap-1.5 rounded-xl bg-[var(--lime)] px-4 py-3 text-sm font-bold text-[var(--ink)] transition-colors hover:bg-[var(--lime-hover)] disabled:opacity-50 sm:col-span-1"
                    >
                      <Heart className="h-4 w-4 shrink-0" />
                      <span>Like {current.name.split(" ")[0]}</span>
                    </button>
                  </div>
                </div>
              </article>

              <p className="text-center text-xs text-[var(--muted)]">
                Showing {visibleCandidates.length} nearby{" "}
                {visibleCandidates.length === 1 ? "profile" : "profiles"} ·{" "}
                <Link
                  href="/likes"
                  className="font-semibold text-[var(--ink)] underline underline-offset-4"
                >
                  View Likes
                </Link>
              </p>
            </div>
          )
        )}
          </>
        )}

        {/* Quick-Access Profile Prompt */}
        <div className="mx-auto max-w-xl">
          <Link
            href="/profile/prompts"
            className="flex min-h-[96px] items-center justify-between rounded-[18px] border border-[var(--line)] bg-[var(--white)] p-5 transition-all hover:border-[var(--ink)]"
          >
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
                PROFILE PROMPT{user?.username ? ` · @${user.username}` : ""}
              </p>
              <p className="mt-1 text-sm font-semibold text-[var(--ink)]">
                {promptQuestion}
              </p>
            </div>
            <ChevronRight className="h-5 w-5 text-[var(--muted)]" />
          </Link>
        </div>

        {/* Full Profile Details Modal */}
        {detailCandidate && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${detailCandidate.name} profile details`}
            onClick={() => setDetailCandidate(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg overflow-hidden rounded-[24px] border border-[var(--line)] bg-[var(--white)] shadow-xl"
            >
              <div className="relative aspect-[16/10] w-full bg-[var(--sage)]">
                {detailCandidate.photoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={detailCandidate.photoUrl}
                    alt={detailCandidate.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-4xl font-semibold text-[var(--ink)]">
                    {detailCandidate.name.slice(0, 1)}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setDetailCandidate(null)}
                  aria-label="Close profile details"
                  className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/65 text-white hover:bg-black/85"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-4 p-6">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-xl font-semibold text-[var(--ink)]">
                      {detailCandidate.name}
                      {detailCandidate.age ? `, ${detailCandidate.age}` : ""}
                    </h3>
                    {detailCandidate.verified && (
                      <span className="inline-flex items-center gap-1 rounded-[8px] bg-[var(--lime)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ink)]">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Verified
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs font-medium text-[var(--muted)]">
                    {detailCandidate.occupation ?? "Member"}
                    {detailCandidate.pronouns
                      ? ` · ${detailCandidate.pronouns}`
                      : ""}
                    {detailCandidate.orientation
                      ? ` · ${detailCandidate.orientation}`
                      : ""}
                    {` · ${detailCandidate.location ?? "Nearby"}`}
                    {typeof detailCandidate.distanceKm === "number"
                      ? ` (${detailCandidate.distanceKm} km)`
                      : ""}
                  </p>
                </div>

                {detailCandidate.bio && (
                  <p className="text-sm leading-relaxed text-[var(--ink)]">
                    {detailCandidate.bio}
                  </p>
                )}

                <div className="flex flex-wrap gap-2">
                  {detailCandidate.interests.map((interest) => {
                    const isShared =
                      detailCandidate.sharedInterests?.includes(interest);
                    return (
                      <span
                        key={interest}
                        className={`rounded-[8px] px-3 py-1 text-xs font-semibold ${
                          isShared
                            ? "bg-[var(--lime-soft)] text-[var(--ink)]"
                            : "bg-[var(--sage)] text-[var(--muted)]"
                        }`}
                      >
                        {interest}
                      </span>
                    );
                  })}
                </div>

                <div className="grid grid-cols-3 gap-2.5 pt-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleAction(detailCandidate, "DISLIKE")}
                    className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-[12px] border border-[var(--line)] bg-[var(--sage)] text-xs font-semibold text-[var(--ink)] hover:bg-[var(--lime-soft)]"
                  >
                    <X className="h-4 w-4" />
                    <span>Pass</span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      void handleAction(detailCandidate, "SUPER_LIKE")
                    }
                    className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-[12px] border border-[var(--line)] bg-[var(--lime-soft)] text-xs font-semibold text-[var(--ink)] hover:bg-[var(--lime)]"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>Super Like</span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleAction(detailCandidate, "LIKE")}
                    className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-[10px] bg-[var(--lime)] text-xs font-bold text-[var(--ink)] hover:bg-[var(--lime-hover)]"
                  >
                    <Check className="h-4 w-4 text-[var(--ink)]" />
                    <span>Like</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShellV2>
  );
}
