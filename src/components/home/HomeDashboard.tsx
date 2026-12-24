"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowUpRight,
  Check,
  Eye,
  Heart,
  PauseCircle,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import { useBillingSync } from "@/components/v2/SubscriptionFlowSelector";
import { getEffectiveLimits, getTierConfig } from "@/config/plans";
import { useDiscoveryStatus } from "@/hooks/useDiscoveryStatus";
import { readDate2Storage } from "@/lib/storage/date2Storage";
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
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [prefs, setPrefs] = useState<DiscoveryPreferencesV2 | null>(null);
  const [promptQuestion, setPromptQuestion] = useState(
    "A Sunday with me looks like..."
  );
  const [greetingName, setGreetingName] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState("");

  const [lastPassed, setLastPassed] = useState<CandidateProfile | null>(null);
  const [undoCountToday, setUndoCountToday] = useState(0);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  const [detailCandidate, setDetailCandidate] =
    useState<CandidateProfile | null>(null);
  const [brokenPhotoIds, setBrokenPhotoIds] = useState<Record<string, boolean>>(
    {}
  );
  const [matchedResult, setMatchedResult] = useState<{
    swipe: SwipeResponse;
    candidate: CandidateProfile;
  } | null>(null);
  const [swipeOffsetX, setSwipeOffsetX] = useState(0);
  const dragStartXRef = useRef<number | null>(null);

  const loadCandidates = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setLoadError(null);
      try {
        const currentPrefs = readDiscoveryPreferencesV2();
        setPrefs(currentPrefs);
        setLastPassed(readLastPassedCandidateV2());
        setPromptQuestion(readProfilePromptV2().question);

        const spectrumKey = `date2_v1_spectrum_${user?.id ?? "guest"}`;
        const extras = readDate2Storage<{
          displayName?: string;
          firstName?: string;
        } | null>(spectrumKey, null);
        const resolvedName =
          extras?.firstName?.trim() ||
          extras?.displayName?.trim() ||
          user?.username ||
          null;
        setGreetingName(resolvedName);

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
        setLoadError("Could not load nearby profiles. Please try again.");
      } finally {
        setLoading(false);
      }
    },
    [isDiscoveryPaused, user?.id, user?.username]
  );

  useEffect(() => {
    if (!hydrated) return;
    const controller = new AbortController();
    void loadCandidates(controller.signal);
    return () => controller.abort();
  }, [hydrated, loadCandidates]);

  useEffect(() => {
    if (!detailCandidate) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDetailCandidate(null);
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

  const current = visibleCandidates[0] ?? null;

  const showTransientNotice = useCallback((msg: string) => {
    setStatusNotice(msg);
    window.setTimeout(() => {
      setStatusNotice((prev) => (prev === msg ? null : prev));
    }, 3200);
  }, []);

  const handleAction = useCallback(
    async (target: CandidateProfile, action: SwipeAction) => {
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
                    ? "Super Liked from Home"
                    : "Liked from Home",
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
        setSwipeOffsetX(0);
        dragStartXRef.current = null;
      }
    },
    [busy, detailCandidate?.id, showTransientNotice]
  );

  useEffect(() => {
    setSwipeOffsetX(0);
    dragStartXRef.current = null;
  }, [current?.id]);

  useEffect(() => {
    if (!current || busy || matchedResult || detailCandidate || isDiscoveryPaused) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        void handleAction(current, "DISLIKE");
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        void handleAction(current, "LIKE");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [busy, current, detailCandidate, handleAction, isDiscoveryPaused, matchedResult]);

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
        topBarTitle="Home"
        eyebrow="HOME"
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

  const useDesktopFit =
    !isDiscoveryPaused && !loading && !loadError && Boolean(current);

  return (
    <AppShellV2
      activeNav="home"
      topBarTitle="Home"
      desktopFitViewport={useDesktopFit}
      eyebrow="YOUR DAILY EDIT"
      title={
        greetingName
          ? `Good to see you, ${greetingName.split(" ")[0]}.`
          : "Discover matches"
      }
      subtitle={
        prefs
          ? `Within ${prefs.distanceKm} km · Ages ${prefs.ageMin}–${prefs.ageMax} · ${prefs.dateIntention}`
          : "A fresh face, a good question, a real connection."
      }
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
      <div
        className={
          useDesktopFit
            ? "d2-home-stage-lg-fit flex flex-col gap-3 py-0 sm:gap-4"
            : "flex flex-col gap-3 py-0 sm:gap-4"
        }
      >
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
              <div className="rounded-[22px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-10 text-center">
                <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-[var(--d2-muted-fill)] border-t-[var(--d2-ink)]" />
                <p className="mt-3 text-sm font-semibold text-[var(--d2-muted)]">
                  Finding people nearby...
                </p>
              </div>
            ) : loadError ? (
              <div className="mx-auto max-w-lg space-y-4 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-6 text-center">
                <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--d2-danger-soft)] text-[var(--d2-danger)]">
                  <AlertCircle className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-[var(--d2-ink)]">
                    Unable to load profiles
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
              <div className="mx-auto max-w-lg space-y-5 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-6 text-center sm:p-8">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[var(--d2-pale-lime)] text-[var(--d2-blue)]">
                  <Heart className="h-6 w-6" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-[var(--d2-ink)]">
                    {normalizedQuery
                      ? `No profiles match "${searchQuery}"`
                      : "That’s everyone nearby."}
                  </h2>
                  <p className="mt-1 text-sm text-[var(--d2-muted)]">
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
                <div className="flex flex-col gap-2.5 sm:gap-3">
                  {/* Today's Pick Card: 56% photo / 44% details at lg+, stacked below */}
                  <article
                    style={
                      swipeOffsetX !== 0
                        ? {
                            transform: `translateX(${swipeOffsetX}px) rotate(${(swipeOffsetX / 24).toFixed(2)}deg)`,
                            transition: "none",
                          }
                        : undefined
                    }
                    className="d2-home-card-lg-fit flex flex-col overflow-hidden rounded-[22px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] transition-transform duration-150 lg:min-h-[460px] lg:h-[min(640px,calc(100dvh-185px))]"
                  >
                    {/* Photo: fills column without setting row height at lg+, supports horizontal swipe drag */}
                    <div
                      onPointerDown={(e) => {
                        if (busy || (e.target as HTMLElement).closest("button")) {
                          return;
                        }
                        dragStartXRef.current = e.clientX;
                        e.currentTarget.setPointerCapture(e.pointerId);
                      }}
                      onPointerMove={(e) => {
                        if (dragStartXRef.current === null || busy) return;
                        setSwipeOffsetX(e.clientX - dragStartXRef.current);
                      }}
                      onPointerUp={(e) => {
                        if (dragStartXRef.current === null) return;
                        const delta = e.clientX - dragStartXRef.current;
                        dragStartXRef.current = null;
                        if (delta >= 90 && !busy) {
                          void handleAction(current, "LIKE");
                        } else if (delta <= -90 && !busy) {
                          void handleAction(current, "DISLIKE");
                        } else {
                          setSwipeOffsetX(0);
                        }
                      }}
                      onPointerCancel={() => {
                        dragStartXRef.current = null;
                        setSwipeOffsetX(0);
                      }}
                      className="d2-home-photo-lg-fit relative aspect-[4/3] w-full min-w-0 shrink-0 touch-pan-y select-none overflow-hidden bg-[var(--d2-muted-fill)] cursor-grab active:cursor-grabbing"
                    >
                      {swipeOffsetX > 28 && (
                        <span className="pointer-events-none absolute left-4 top-4 z-10 rounded-full bg-[var(--d2-lime)] px-3 py-1 text-xs font-extrabold uppercase tracking-[0.08em] text-[var(--d2-ink-on-lime)]">
                          LIKE
                        </span>
                      )}
                      {swipeOffsetX < -28 && (
                        <span className="pointer-events-none absolute left-4 top-4 z-10 rounded-full bg-[var(--d2-danger-soft)] px-3 py-1 text-xs font-extrabold uppercase tracking-[0.08em] text-[var(--d2-danger)]">
                          PASS
                        </span>
                      )}
                      {current.photoUrl && !brokenPhotoIds[current.id] ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={current.photoUrl}
                          alt={current.name}
                          onError={() =>
                            setBrokenPhotoIds((prev) => ({
                              ...prev,
                              [current.id]: true,
                            }))
                          }
                          className="h-full w-full object-cover object-[50%_20%]"
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center text-5xl font-bold text-[var(--d2-ink)]">
                          {current.name.slice(0, 1)}
                        </div>
                      )}

                      <button
                        type="button"
                        onClick={() => setDetailCandidate(current)}
                        aria-label={`View ${current.name} full profile`}
                        className="absolute right-3 top-3 z-10 inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[var(--d2-scrim)] px-3 text-xs font-semibold text-[var(--d2-on-dark)] backdrop-blur-sm transition-opacity hover:opacity-90"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Profile details</span>
                      </button>
                    </div>

                    {/* Details + Pinned Action Row */}
                    <div className="d2-home-details-lg-fit flex min-w-0 min-h-0 flex-col justify-between gap-3">
                      <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto p-5 sm:p-6">
                        {/* Today's Pick + Distance + Compatibility */}
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1 rounded-full bg-[var(--d2-blue-soft)] px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--d2-blue)]">
                              TODAY&apos;S PICK
                            </span>
                            {typeof current.distanceKm === "number" && (
                              <span className="text-xs font-medium text-[var(--d2-muted)]">
                                {current.distanceKm} km away
                              </span>
                            )}
                          </div>
                          {current.compatibilityScore && (
                            <span className="rounded-full bg-[var(--d2-pale-lime)] px-2.5 py-1 text-[11px] font-semibold text-[var(--d2-pale-lime-ink)]">
                              {current.compatibilityScore}% vibe match
                            </span>
                          )}
                        </div>

                        {/* Name, Age, Verified & Meta */}
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h2 className="text-2xl font-bold tracking-[-0.02em] text-[var(--d2-ink)] sm:text-[28px]">
                              {current.name}
                              {current.age ? `, ${current.age}` : ""}
                            </h2>
                            {current.verified && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-[var(--d2-lime)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--d2-ink-on-lime)]">
                                <ShieldCheck className="h-3.5 w-3.5" />
                                Face scan verified
                              </span>
                            )}
                          </div>
                          <p className="mt-1 text-sm text-[var(--d2-muted)]">
                            {current.location ?? "Nearby"}
                            {current.occupation ? ` · ${current.occupation}` : ""}
                            {current.pronouns ? ` · ${current.pronouns}` : ""}
                          </p>
                        </div>

                        {/* Interest Chips (shared interests highlighted via current.sharedInterests) */}
                        {current.interests.length > 0 && (
                          <div className="flex flex-wrap gap-2">
                            {current.interests.map((interest) => {
                              const isShared =
                                current.sharedInterests?.includes(interest);
                              return (
                                <span
                                  key={interest}
                                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                    isShared
                                      ? "bg-[var(--d2-lime)] text-[var(--d2-ink-on-lime)]"
                                      : "bg-[var(--d2-muted-fill)] text-[var(--d2-ink)]"
                                  }`}
                                >
                                  {interest}
                                </span>
                              );
                            })}
                          </div>
                        )}

                        {/* Pale Lime Quote / About Panel */}
                        {current.bio && (
                          <div className="rounded-[14px] bg-[var(--d2-pale-lime)] p-4">
                            <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--d2-pale-lime-muted)]">
                              About
                            </p>
                            <p className="mt-1 text-sm font-semibold leading-snug text-[var(--d2-pale-lime-ink)] sm:text-[15px]">
                              {current.bio}
                            </p>
                          </div>
                        )}
                      </div>

                      {/* 2-Button Action Row (Pass / Like <Name>; Super Like stays in Profile details modal) */}
                      <div className="shrink-0 border-t border-[var(--d2-hairline)] bg-[var(--d2-card)] px-5 py-3.5 sm:px-6">
                        <div className="grid grid-cols-2 gap-3">
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleAction(current, "DISLIKE")}
                            className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-3 py-2.5 text-sm font-semibold text-[var(--d2-ink)] transition-colors hover:bg-[var(--d2-muted-fill)] disabled:opacity-50"
                          >
                            <X className="h-4 w-4 shrink-0" />
                            <span>Pass</span>
                          </button>

                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => void handleAction(current, "LIKE")}
                            className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-[12px] bg-[var(--d2-lime)] px-4 py-2.5 text-sm font-bold text-[var(--d2-ink-on-lime)] transition-colors hover:bg-[var(--d2-lime-hover)] disabled:opacity-50"
                          >
                            <Heart className="h-4 w-4 shrink-0" />
                            <span className="truncate">
                              Like {current.name.split(" ")[0]}
                            </span>
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>

                  <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 px-1 text-xs text-[var(--d2-muted)]">
                    <span>
                      Showing {visibleCandidates.length} nearby{" "}
                      {visibleCandidates.length === 1 ? "profile" : "profiles"}
                    </span>
                    <Link
                      href="/likes"
                      className="font-semibold text-[var(--d2-blue)] hover:underline"
                    >
                      View Likes
                    </Link>
                  </div>
                </div>
              )
            )}
          </>
        )}

        {/* Lime Icebreaker Banner (links to /icebreakers) */}
        <Link
          href="/icebreakers"
          className="flex shrink-0 items-center justify-between gap-4 rounded-[18px] bg-[var(--d2-lime)] px-5 py-3.5 text-[var(--d2-ink-on-lime)] transition-colors hover:bg-[var(--d2-lime-hover)]"
        >
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--d2-ink-on-lime)] opacity-75">
              THE ICEBREAKER
            </p>
            <p className="mt-0.5 truncate text-sm font-bold sm:text-base">
              {promptQuestion}
            </p>
          </div>
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--d2-card)] text-[var(--d2-ink)]">
            <ArrowUpRight className="h-4 w-4" />
          </span>
        </Link>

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
                {detailCandidate.photoUrl &&
                !brokenPhotoIds[detailCandidate.id] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={detailCandidate.photoUrl}
                    alt={detailCandidate.name}
                    onError={() =>
                      setBrokenPhotoIds((prev) => ({
                        ...prev,
                        [detailCandidate.id]: true,
                      }))
                    }
                    className="h-full w-full object-cover object-[50%_20%]"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-4xl font-semibold text-[var(--d2-ink)]">
                    {detailCandidate.name.slice(0, 1)}
                  </div>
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
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-xl font-bold text-[var(--d2-ink)]">
                      {detailCandidate.name}
                      {detailCandidate.age ? `, ${detailCandidate.age}` : ""}
                    </h3>
                    {detailCandidate.verified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--d2-lime)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--d2-ink-on-lime)]">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Verified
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
                      ? ` (${detailCandidate.distanceKm} km)`
                      : ""}
                  </p>
                </div>

                {detailCandidate.bio && (
                  <p className="text-sm leading-relaxed text-[var(--d2-ink)]">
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

                <div className="grid grid-cols-2 gap-2.5 pt-2 sm:grid-cols-3">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleAction(detailCandidate, "DISLIKE")}
                    className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] text-xs font-semibold text-[var(--d2-ink)] hover:bg-[var(--d2-muted-fill)]"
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
                    className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] text-xs font-semibold text-[var(--d2-pale-lime-ink)] hover:opacity-90"
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>Super Like</span>
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleAction(detailCandidate, "LIKE")}
                    className="col-span-2 flex min-h-[48px] items-center justify-center gap-1.5 rounded-[12px] bg-[var(--d2-lime)] text-xs font-bold text-[var(--d2-ink-on-lime)] hover:bg-[var(--d2-lime-hover)] sm:col-span-1"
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
