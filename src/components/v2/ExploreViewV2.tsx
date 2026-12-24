"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  Check,
  ChevronLeft,
  ChevronRight,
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

type ExploreFilterKey = "for_you" | "nearby" | "creative" | "outdoors";

const EXPLORE_CHIPS: readonly { key: ExploreFilterKey; label: string }[] = [
  { key: "for_you", label: "For you" },
  { key: "nearby", label: "Nearby" },
  { key: "creative", label: "Creative" },
  { key: "outdoors", label: "Outdoors" },
];

const CREATIVE_INTERESTS = new Set([
  "art",
  "music",
  "movies",
  "photography",
  "reading",
  "dancing",
  "singing",
  "playing instruments",
  "pop music",
  "classical music",
  "hip-hop",
  "rock music",
]);

const OUTDOORS_INTERESTS = new Set([
  "outdoors",
  "travel",
  "travelling",
  "sports",
  "adventure",
  "road trips",
  "beaches",
  "mountains",
  "cycling",
  "hiking",
  "exploring new places",
]);

interface ExploreViewV2Props {
  username?: string;
}

export function ExploreViewV2({ username }: ExploreViewV2Props) {
  const router = useRouter();
  const { tierId } = useBillingSync();
  const { isDiscoveryPaused, hydrated, resumeDiscovery } =
    useDiscoveryStatus();

  const [candidates, setCandidates] = useState<CandidateProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [prefs, setPrefs] = useState<DiscoveryPreferencesV2 | null>(null);
  const [activeChip, setActiveChip] = useState<ExploreFilterKey>("for_you");
  const [searchQuery, setSearchQuery] = useState("");

  const [lastPassed, setLastPassed] = useState<CandidateProfile | null>(null);
  const [undoCountToday, setUndoCountToday] = useState(0);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const noticeTimerRef = useRef<number | null>(null);

  const [detailCandidate, setDetailCandidate] =
    useState<CandidateProfile | null>(null);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  const [matchedResult, setMatchedResult] = useState<{
    swipe: SwipeResponse;
    candidate: CandidateProfile;
  } | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const initialQ = params.get("q");
    if (initialQ) {
      setSearchQuery(initialQ);
    }
    if (params.get("search") === "1") {
      const searchEl = document.getElementById("d2-topbar-search");
      if (searchEl instanceof HTMLInputElement) {
        searchEl.focus();
      }
    }
  }, []);

  const loadCandidates = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setLoadError(null);
      try {
        const currentPrefs = readDiscoveryPreferencesV2();
        setPrefs(currentPrefs);
        setLastPassed(readLastPassedCandidateV2());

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
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setLoadError("Unable to load profiles right now.");
      } finally {
        setLoading(false);
      }
    },
    [isDiscoveryPaused]
  );

  useEffect(() => {
    if (!hydrated) return;
    const controller = new AbortController();
    void loadCandidates(controller.signal);
    return () => controller.abort();
  }, [hydrated, loadCandidates]);

  useEffect(() => {
    return () => {
      if (noticeTimerRef.current !== null) {
        window.clearTimeout(noticeTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    setActivePhotoIndex(0);
  }, [detailCandidate?.id]);

  useEffect(() => {
    if (!detailCandidate) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setDetailCandidate(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [detailCandidate]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const visibleCandidates = useMemo(() => {
    return candidates.filter((c) => {
      if (activeChip === "nearby") {
        if (typeof c.distanceKm !== "number" || c.distanceKm > 5) return false;
      } else if (activeChip === "creative") {
        const matchesCreative = c.interests.some((i) =>
          CREATIVE_INTERESTS.has(i.toLowerCase())
        );
        if (!matchesCreative) return false;
      } else if (activeChip === "outdoors") {
        const matchesOutdoors = c.interests.some((i) =>
          OUTDOORS_INTERESTS.has(i.toLowerCase())
        );
        if (!matchesOutdoors) return false;
      }

      if (!normalizedQuery) return true;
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
  }, [candidates, activeChip, normalizedQuery]);

  const showTransientNotice = (msg: string) => {
    if (noticeTimerRef.current !== null) {
      window.clearTimeout(noticeTimerRef.current);
    }
    setStatusNotice(msg);
    noticeTimerRef.current = window.setTimeout(() => {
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
        const existingLikes = readIncomingLikesV2();
        if (!existingLikes.some((item) => item.id === target.id)) {
          writeIncomingLikesV2([
            {
              id: target.id,
              name: target.name,
              age: target.age ?? 25,
              location: target.location ?? "Nearby",
              distanceKm: target.distanceKm ?? 0,
              verified: Boolean(target.verified),
              sharedInterests:
                target.sharedInterests && target.sharedInterests.length > 0
                  ? target.sharedInterests
                  : target.interests.slice(0, 2),
              icebreaker:
                target.bio ?? "Would love to plan coffee nearby sometime.",
              photoUrl: target.photoUrl,
              likedAtLabel:
                action === "SUPER_LIKE"
                  ? "Super Liked from Explore"
                  : "Liked from Explore",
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

  const detailPhotos = useMemo(() => {
    if (!detailCandidate) return [];
    if (detailCandidate.photos && detailCandidate.photos.length > 0) {
      return detailCandidate.photos;
    }
    return detailCandidate.photoUrl ? [detailCandidate.photoUrl] : [];
  }, [detailCandidate]);

  const activeDetailPhoto =
    detailPhotos[
      Math.min(activePhotoIndex, Math.max(0, detailPhotos.length - 1))
    ];

  if (matchedResult) {
    const matchName = matchedResult.candidate.name;
    const matchInitial = matchName.slice(0, 1).toUpperCase();
    const userInitial = (username?.trim().slice(0, 1) || "Y").toUpperCase();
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
        topBarTitle="Explore"
        eyebrow="EXPLORE"
        title="You two clicked."
        subtitle={`You and ${matchName} liked each other.`}
        onBack={() => setMatchedResult(null)}
      >
        <div className="mx-auto max-w-lg space-y-5">
          <div className="relative flex min-h-[200px] items-center justify-center overflow-hidden rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] p-8">
            <Sparkles
              aria-hidden="true"
              className="absolute left-8 top-8 h-5 w-5 text-[var(--d2-pale-lime-ink)]"
            />
            <Sparkles
              aria-hidden="true"
              className="absolute bottom-8 right-8 h-5 w-5 text-[var(--d2-pale-lime-ink)]"
            />
            <div className="flex items-center justify-center">
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-[var(--d2-lime)] text-3xl font-semibold text-[var(--d2-ink-on-lime)]">
                {userInitial}
              </div>
              <div className="-ml-4 flex h-24 w-24 items-center justify-center rounded-full border-4 border-[var(--d2-card)] bg-[var(--d2-muted-fill)] text-3xl font-semibold text-[var(--d2-ink)]">
                {matchInitial}
              </div>
            </div>
          </div>

          <div className="rounded-[16px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5">
            <p className="text-sm font-semibold text-[var(--d2-ink)]">
              You both like {sharedText}
            </p>
            <p className="mt-1 text-sm text-[var(--d2-muted)]">
              &ldquo;Want to grab a table at a partner spot this week?&rdquo;
            </p>
          </div>

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => {
                const convId =
                  matchedResult.swipe.conversationId ?? "conv-maya";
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

  return (
    <AppShellV2
      activeNav="explore"
      topBarTitle="Explore"
      eyebrow="DISCOVER"
      title="Explore"
      subtitle="Meet people who share your interests."
      searchValue={searchQuery}
      onSearchChange={setSearchQuery}
      searchPlaceholder="Search"
      headerRightSlot={
        <Link
          href="/discovery-preferences"
          aria-label="Filters"
          className="inline-flex h-10 sm:h-9 shrink-0 items-center gap-1.5 rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-3 text-xs font-semibold text-[var(--d2-ink)] transition-colors hover:bg-[var(--d2-muted-fill)]"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 shrink-0" />
          <span>Filters</span>
        </Link>
      }
      rightSlot={
        lastPassed ? (
          <button
            type="button"
            onClick={handleUndoPass}
            aria-label="Undo last pass"
            title="Undo last pass"
            className="inline-flex h-10 sm:h-9 shrink-0 items-center gap-1.5 rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-2.5 text-xs font-semibold text-[var(--d2-ink)] transition-colors hover:bg-[var(--d2-muted-fill)]"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden md:inline">Undo</span>
          </button>
        ) : undefined
      }
    >
      <div className="space-y-5">
        {isDiscoveryPaused ? (
          <div className="mx-auto max-w-lg space-y-5 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-6 text-center sm:p-8">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--d2-pale-lime)] text-[var(--d2-pale-lime-ink)]">
              <PauseCircle className="h-7 w-7" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-xl font-bold text-[var(--d2-ink)]">
                Discovery is paused
              </h2>
              <p className="text-sm leading-relaxed text-[var(--d2-muted)]">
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
            {/* Filter Chips Row */}
            <div
              role="tablist"
              aria-label="Explore filters"
              className="flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex flex-wrap items-center gap-2">
                {EXPLORE_CHIPS.map((chip) => {
                  const selected = activeChip === chip.key;
                  return (
                    <button
                      key={chip.key}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActiveChip(chip.key)}
                      className={`min-h-[38px] rounded-full px-4 py-1.5 text-xs font-semibold transition-colors ${
                        selected
                          ? "bg-[var(--d2-lime)] font-bold text-[var(--d2-ink-on-lime)]"
                          : "border border-[var(--d2-hairline)] bg-[var(--d2-card)] text-[var(--d2-ink)] hover:bg-[var(--d2-muted-fill)]"
                      }`}
                    >
                      {chip.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <div className="flex min-h-[38px] items-center gap-2 rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-3">
                  <Search className="h-3.5 w-3.5 shrink-0 text-[var(--d2-muted)]" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search people or interests"
                    aria-label="Search Explore profiles"
                    className="w-40 bg-transparent text-xs text-[var(--d2-ink)] placeholder:text-[var(--d2-muted)] focus:outline-none sm:w-48"
                  />
                </div>
                {prefs && (
                  <p className="text-xs text-[var(--d2-muted)]">
                    Within {prefs.distanceKm} km · Ages {prefs.ageMin}–
                    {prefs.ageMax}
                  </p>
                )}
              </div>
            </div>

            {statusNotice && (
              <div
                role="status"
                aria-live="polite"
                className="rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] px-4 py-2.5 text-xs font-semibold text-[var(--d2-pale-lime-ink)]"
              >
                {statusNotice}
              </div>
            )}

            {loading ? (
              <div className="rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-10 text-center">
                <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-[var(--d2-muted-fill)] border-t-[var(--d2-ink)]" />
                <p className="mt-3 text-sm font-semibold text-[var(--d2-muted)]">
                  Loading verified profiles...
                </p>
              </div>
            ) : loadError ? (
              <div className="mx-auto max-w-lg space-y-4 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-6 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--d2-danger-soft)] text-[var(--d2-danger)]">
                  <AlertCircle className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[var(--d2-ink)]">
                    Couldn&apos;t load profiles
                  </h2>
                  <p className="mt-1 text-sm text-[var(--d2-muted)]">
                    {loadError}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void loadCandidates()}
                  className="v2-btn-primary"
                >
                  Try again
                </button>
              </div>
            ) : visibleCandidates.length === 0 ? (
              <div className="mx-auto max-w-lg space-y-4 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-6 text-center sm:p-8">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--d2-pale-lime)] text-[var(--d2-blue)]">
                  <Heart className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-[var(--d2-ink)]">
                    {normalizedQuery
                      ? `No profiles match "${searchQuery}"`
                      : activeChip !== "for_you"
                        ? `No matches in ${
                            EXPLORE_CHIPS.find((c) => c.key === activeChip)
                              ?.label
                          } right now`
                        : "That’s everyone nearby."}
                  </h2>
                  <p className="mt-1 text-sm text-[var(--d2-muted)]">
                    {normalizedQuery || activeChip !== "for_you"
                      ? "Try clearing your filter or switching back to For you."
                      : "Reload nearby profiles or update your distance and age range."}
                  </p>
                </div>
                <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-center">
                  {normalizedQuery || activeChip !== "for_you" ? (
                    <button
                      type="button"
                      onClick={() => {
                        setSearchQuery("");
                        setActiveChip("for_you");
                      }}
                      className="v2-btn-primary"
                    >
                      Show all profiles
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
                  <Link
                    href="/discovery-preferences"
                    className="v2-btn-secondary"
                  >
                    Discovery preferences
                  </Link>
                </div>
              </div>
            ) : (
              /* Auto-fill grid with 2 columns on phones, min 230px card width above */
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-[repeat(auto-fill,minmax(230px,1fr))] sm:gap-4">
                {visibleCandidates.map((candidate) => {
                  const primaryTag =
                    candidate.sharedInterests?.[0] ??
                    candidate.interests[0] ??
                    candidate.occupation ??
                    "Verified";
                  return (
                    <article
                      key={candidate.id}
                      onClick={() => setDetailCandidate(candidate)}
                      className="group flex min-w-0 cursor-pointer flex-col overflow-hidden rounded-[18px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] transition-colors hover:border-[var(--d2-ink)]"
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--d2-muted-fill)]">
                        {candidate.photoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={candidate.photoUrl}
                            alt={candidate.name}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-3xl font-bold text-[var(--d2-ink)]">
                            {candidate.name.slice(0, 1)}
                          </div>
                        )}
                      </div>

                      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2.5 p-3 sm:p-4">
                        <div className="flex min-w-0 items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h2 className="truncate text-sm font-bold text-[var(--d2-ink)] sm:text-base">
                              {candidate.name}
                              {candidate.age ? `, ${candidate.age}` : ""}
                            </h2>
                            <p className="mt-0.5 truncate text-[11px] text-[var(--d2-muted)] sm:text-xs">
                              {primaryTag}
                              {typeof candidate.distanceKm === "number"
                                ? ` · ${candidate.distanceKm} km`
                                : ""}
                            </p>
                          </div>

                          <button
                            type="button"
                            disabled={busy}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleAction(candidate, "LIKE");
                            }}
                            aria-label={`Like ${candidate.name}`}
                            title={`Like ${candidate.name}`}
                            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--d2-lime)] text-[var(--d2-ink-on-lime)] transition-colors hover:bg-[var(--d2-lime-hover)] disabled:opacity-50"
                          >
                            <Heart className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="flex items-center justify-between gap-1.5 border-t border-[var(--d2-hairline)] pt-2">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleAction(candidate, "DISLIKE");
                            }}
                            aria-label={`Pass on ${candidate.name}`}
                            className="inline-flex min-h-[34px] flex-1 items-center justify-center gap-1 rounded-[8px] bg-[var(--d2-muted-fill)] px-2 text-[11px] font-semibold text-[var(--d2-ink)] transition-colors hover:opacity-80 disabled:opacity-50"
                          >
                            <X className="h-3.5 w-3.5 shrink-0" />
                            <span>Pass</span>
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleAction(candidate, "SUPER_LIKE");
                            }}
                            aria-label={`Super Like ${candidate.name}`}
                            className="inline-flex min-h-[34px] flex-1 items-center justify-center gap-1 rounded-[8px] bg-[var(--d2-pale-lime)] px-2 text-[11px] font-semibold text-[var(--d2-pale-lime-ink)] transition-colors hover:opacity-90 disabled:opacity-50"
                          >
                            <Sparkles className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">Super</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )}

        {/* Full Profile Details Modal */}
        {detailCandidate && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${detailCandidate.name} profile details`}
            onClick={() => setDetailCandidate(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--d2-scrim)] p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-[22px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] text-[var(--d2-ink)] shadow-xl"
            >
              <div className="relative aspect-[16/10] w-full bg-[var(--d2-muted-fill)]">
                {activeDetailPhoto ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={activeDetailPhoto}
                    alt={detailCandidate.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-4xl font-semibold text-[var(--d2-ink)]">
                    {detailCandidate.name.slice(0, 1)}
                  </div>
                )}

                {detailPhotos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setActivePhotoIndex((idx) =>
                          idx === 0 ? detailPhotos.length - 1 : idx - 1
                        )
                      }
                      aria-label="Previous photo"
                      className="absolute left-3 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--d2-scrim)] text-[var(--d2-on-dark)] hover:opacity-90"
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setActivePhotoIndex((idx) =>
                          idx === detailPhotos.length - 1 ? 0 : idx + 1
                        )
                      }
                      aria-label="Next photo"
                      className="absolute right-3 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-[var(--d2-scrim)] text-[var(--d2-on-dark)] hover:opacity-90"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                    <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-[var(--d2-scrim)] px-2.5 py-1">
                      {detailPhotos.map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setActivePhotoIndex(idx)}
                          aria-label={`View photo ${idx + 1}`}
                          className={`h-2 w-2 rounded-full transition-colors ${
                            idx === activePhotoIndex
                              ? "bg-[var(--d2-lime)]"
                              : "bg-[var(--d2-on-dark)] opacity-55"
                          }`}
                        />
                      ))}
                    </div>
                  </>
                )}

                <button
                  type="button"
                  onClick={() => setDetailCandidate(null)}
                  aria-label="Close profile details"
                  className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--d2-scrim)] text-[var(--d2-on-dark)] hover:opacity-90"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-4 p-6">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-xl font-bold text-[var(--d2-ink)]">
                        {detailCandidate.name}
                        {detailCandidate.age ? `, ${detailCandidate.age}` : ""}
                      </h3>
                      {detailCandidate.verified && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--d2-lime)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--d2-ink-on-lime)]">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Face scan verified
                        </span>
                      )}
                    </div>
                    {detailCandidate.compatibilityScore && (
                      <span className="rounded-full bg-[var(--d2-pale-lime)] px-2.5 py-1 text-[11px] font-semibold text-[var(--d2-pale-lime-ink)]">
                        {detailCandidate.compatibilityScore}% vibe match
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs font-medium text-[var(--d2-muted)]">
                    {detailCandidate.occupation ?? "Member"}
                    {detailCandidate.pronouns
                      ? ` · ${detailCandidate.pronouns}`
                      : ""}
                    {detailCandidate.orientation
                      ? ` · ${detailCandidate.orientation}`
                      : ""}
                    {` · ${detailCandidate.location ?? "Nearby"}`}
                    {typeof detailCandidate.distanceKm === "number"
                      ? ` (${detailCandidate.distanceKm} km away)`
                      : ""}
                  </p>
                </div>

                {detailCandidate.bio && (
                  <p className="text-sm leading-relaxed text-[var(--d2-ink)]">
                    {detailCandidate.bio}
                  </p>
                )}

                {detailCandidate.interests.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {detailCandidate.interests.map((interest) => {
                      const isShared =
                        detailCandidate.sharedInterests?.includes(interest);
                      return (
                        <span
                          key={interest}
                          className={`rounded-full px-3 py-1 text-xs font-semibold ${
                            isShared
                              ? "bg-[var(--d2-lime)] text-[var(--d2-ink-on-lime)]"
                              : "bg-[var(--d2-muted-fill)] text-[var(--d2-muted)]"
                          }`}
                        >
                          {interest}
                        </span>
                      );
                    })}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5 pt-2 sm:grid-cols-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleAction(detailCandidate, "DISLIKE")}
                    className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] text-xs font-semibold text-[var(--d2-ink)] hover:bg-[var(--d2-muted-fill)] disabled:opacity-50"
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
                    className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] text-xs font-semibold text-[var(--d2-pale-lime-ink)] hover:opacity-90 disabled:opacity-50"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>Super Like</span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleAction(detailCandidate, "LIKE")}
                    className="col-span-2 flex min-h-[48px] items-center justify-center gap-1.5 rounded-[12px] bg-[var(--d2-lime)] text-xs font-bold text-[var(--d2-ink-on-lime)] hover:bg-[var(--d2-lime-hover)] disabled:opacity-50 sm:col-span-1"
                  >
                    <Check className="h-4 w-4" />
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
