"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  Heart,
  MapPin,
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
  const [busy, setBusy] = useState(false);

  const [prefs, setPrefs] = useState<DiscoveryPreferencesV2 | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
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

  const loadCandidates = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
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
      } catch {
        // Ignore abort on unmount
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
        eyebrow="EXPLORE"
        title="You two clicked."
        subtitle={`You and ${matchName} liked each other.`}
        onBack={() => setMatchedResult(null)}
      >
        <div className="mx-auto max-w-lg space-y-6">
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
      wide
      eyebrow="EXPLORE"
      title="Explore matches"
      subtitle="Browse verified profiles to find your match."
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
                  placeholder="Search people by name, neighborhood, profession, or interests..."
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
                  Loading verified profiles...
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
                  <Link
                    href="/discovery-preferences"
                    className="v2-btn-secondary"
                  >
                    Discovery preferences
                  </Link>
                </div>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--muted)]">
                  <p className="font-medium">
                    Showing {visibleCandidates.length}{" "}
                    {visibleCandidates.length === 1 ? "profile" : "profiles"}
                    {prefs
                      ? ` · Within ${prefs.distanceKm} km · Ages ${prefs.ageMin}–${prefs.ageMax}`
                      : ""}
                  </p>
                  <Link
                    href="/likes"
                    className="font-semibold text-[var(--ink)] underline underline-offset-4"
                  >
                    View Likes
                  </Link>
                </div>

                <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {visibleCandidates.map((candidate) => (
                    <article
                      key={candidate.id}
                      onClick={() => setDetailCandidate(candidate)}
                      className="group flex cursor-pointer flex-col overflow-hidden rounded-[24px] border border-[var(--line)] bg-[var(--white)] shadow-card transition-all hover:border-[var(--ink)]/35"
                    >
                      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[var(--sage)]">
                        {candidate.photoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={candidate.photoUrl}
                            alt={candidate.name}
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center text-4xl font-semibold text-[var(--ink)]">
                            {candidate.name.slice(0, 1)}
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setDetailCandidate(candidate);
                          }}
                          aria-label={`View ${candidate.name} full profile`}
                          className="absolute right-3 top-3 inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-black/65 px-3 text-xs font-semibold text-white backdrop-blur-sm transition-colors hover:bg-black/80"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Profile details</span>
                        </button>

                        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/45 to-transparent p-4 text-white">
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-xl font-semibold leading-tight text-white">
                              {candidate.name}
                              {candidate.age ? `, ${candidate.age}` : ""}
                            </h2>
                            {candidate.verified && (
                              <span className="inline-flex items-center gap-1 rounded-[8px] bg-[var(--lime)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink)]">
                                <ShieldCheck className="h-3 w-3 shrink-0" />
                                Face scan verified
                              </span>
                            )}
                          </div>
                          <p className="mt-1 flex items-center gap-1.5 text-xs text-[var(--line)]">
                            <MapPin className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">
                              {candidate.location ?? "Nearby"} ·{" "}
                              {candidate.distanceKm ?? 2.4} km away
                            </span>
                          </p>
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col justify-between gap-3.5 p-5">
                        <div className="space-y-3">
                          {(candidate.occupation ||
                            candidate.compatibilityScore) && (
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="truncate text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
                                {candidate.occupation ?? "Member"}
                              </p>
                              {candidate.compatibilityScore && (
                                <span className="shrink-0 rounded-full bg-[var(--lime-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ink)]">
                                  {candidate.compatibilityScore}% vibe match
                                </span>
                              )}
                            </div>
                          )}

                          {candidate.bio && (
                            <p className="line-clamp-2 text-sm leading-5 text-[var(--ink)]">
                              {candidate.bio}
                            </p>
                          )}

                          {candidate.interests.length > 0 && (
                            <div className="flex flex-wrap gap-1.5">
                              {candidate.interests.map((interest) => {
                                const isShared =
                                  candidate.sharedInterests?.includes(interest);
                                return (
                                  <span
                                    key={interest}
                                    className={`rounded-[8px] px-2.5 py-1 text-xs font-semibold ${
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
                        </div>

                        <div className="grid grid-cols-3 gap-2 pt-1">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleAction(candidate, "DISLIKE");
                            }}
                            className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-[12px] border border-[var(--line)] bg-[var(--sage)] px-2 text-xs font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--lime-soft)] disabled:opacity-50"
                          >
                            <X className="h-4 w-4 shrink-0" />
                            <span>Pass</span>
                          </button>

                          <button
                            type="button"
                            disabled={busy}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleAction(candidate, "SUPER_LIKE");
                            }}
                            className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-[12px] border border-[var(--line)] bg-[var(--lime-soft)] px-2 text-xs font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--lime)] disabled:opacity-50"
                          >
                            <Sparkles className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">Super Like</span>
                          </button>

                          <button
                            type="button"
                            disabled={busy}
                            onClick={(e) => {
                              e.stopPropagation();
                              void handleAction(candidate, "LIKE");
                            }}
                            className="flex min-h-[46px] items-center justify-center gap-1.5 rounded-[12px] bg-[var(--ink)] px-2 text-xs font-semibold text-[var(--white)] transition-colors hover:bg-[var(--ink-hover)] disabled:opacity-50"
                          >
                            <Check className="h-4 w-4 shrink-0 text-[var(--lime)]" />
                            <span>Like</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </>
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
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-[24px] border border-[var(--line)] bg-[var(--white)] shadow-xl"
            >
              <div className="relative aspect-[16/10] w-full bg-[var(--sage)]">
                {activeDetailPhoto ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={activeDetailPhoto}
                    alt={detailCandidate.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-4xl font-semibold text-[var(--ink)]">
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
                      className="absolute left-3 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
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
                      className="absolute right-3 top-1/2 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black/80"
                    >
                      <ChevronRight className="h-4 w-4" />
                    </button>
                    <div className="absolute bottom-3 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-black/45 px-2.5 py-1">
                      {detailPhotos.map((_, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setActivePhotoIndex(idx)}
                          aria-label={`View photo ${idx + 1}`}
                          className={`h-2 w-2 rounded-full transition-colors ${
                            idx === activePhotoIndex
                              ? "bg-[var(--lime)]"
                              : "bg-white/60"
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
                  className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-black/65 text-white hover:bg-black/85"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-4 p-6">
                <div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-xl font-semibold text-[var(--ink)]">
                        {detailCandidate.name}
                        {detailCandidate.age ? `, ${detailCandidate.age}` : ""}
                      </h3>
                      {detailCandidate.verified && (
                        <span className="inline-flex items-center gap-1 rounded-[8px] bg-[var(--lime)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ink)]">
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Face scan verified
                        </span>
                      )}
                    </div>
                    {detailCandidate.compatibilityScore && (
                      <span className="rounded-full bg-[var(--lime-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--ink)]">
                        {detailCandidate.compatibilityScore}% vibe match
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
                    {` · ${detailCandidate.location ?? "Nearby"} (${
                      detailCandidate.distanceKm ?? 2.4
                    } km away)`}
                  </p>
                </div>

                {detailCandidate.bio && (
                  <p className="text-sm leading-relaxed text-[var(--ink)]">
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
                )}

                <div className="grid grid-cols-3 gap-2.5 pt-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleAction(detailCandidate, "DISLIKE")}
                    className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-[12px] border border-[var(--line)] bg-[var(--sage)] text-xs font-semibold text-[var(--ink)] hover:bg-[var(--lime-soft)] disabled:opacity-50"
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
                    className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-[12px] border border-[var(--line)] bg-[var(--lime-soft)] text-xs font-semibold text-[var(--ink)] hover:bg-[var(--lime)] disabled:opacity-50"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>Super Like</span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleAction(detailCandidate, "LIKE")}
                    className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-[12px] bg-[var(--ink)] text-xs font-semibold text-[var(--white)] hover:bg-[var(--ink-hover)] disabled:opacity-50"
                  >
                    <Check className="h-4 w-4 text-[var(--lime)]" />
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
