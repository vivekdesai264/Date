"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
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
  Shield,
  ShieldCheck,
  Sparkles,
  X,
} from "lucide-react";
import { IncognitoPrivacyShieldDialog } from "@/components/discovery/IncognitoPrivacyShieldDialog";
import { MatchCelebrationDialog } from "@/components/discovery/MatchCelebrationDialog";
import { SeeLikesDrawer } from "@/components/discovery/SeeLikesDrawer";
import { ActiveFriendsRail } from "@/components/feed/ActiveFriendsRail";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import { useBillingSync } from "@/components/v2/SubscriptionFlowSelector";
import { getEffectiveLimits, getTierConfig } from "@/config/plans";
import { useDiscoveryStatus } from "@/hooks/useDiscoveryStatus";
import { readSavedProfilePhotos } from "@/lib/profile/photoStorage";
import { readDate2Storage } from "@/lib/storage/date2Storage";
import {
  readDiscoveryPreferencesV2,
  readIncognitoShieldV2,
  readIncomingLikesV2,
  readLastPassedCandidateV2,
  readProfilePromptV2,
  writeIncognitoShieldV2,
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
  const [swipeCountToday, setSwipeCountToday] = useState(0);
  const [incognitoEnabled, setIncognitoEnabled] = useState(false);
  const [incognitoDialogOpen, setIncognitoDialogOpen] = useState(false);
  const [likesDrawerOpen, setLikesDrawerOpen] = useState(false);
  const [userAvatarUrl, setUserAvatarUrl] = useState<string | undefined>(
    undefined
  );
  const [dragStartX, setDragStartX] = useState<number | null>(null);
  const [dragOffsetX, setDragOffsetX] = useState(0);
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

  const hasProIncognito = getEffectiveLimits(tierId).incognitoAccess;

  const loadCandidates = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setLoadError(null);
      try {
        const currentPrefs = readDiscoveryPreferencesV2();
        setPrefs(currentPrefs);
        setLastPassed(readLastPassedCandidateV2());
        setPromptQuestion(readProfilePromptV2().question);
        setUserAvatarUrl(readSavedProfilePhotos()[0]);
        const savedIncognito = readIncognitoShieldV2() && hasProIncognito;
        setIncognitoEnabled(savedIncognito);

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
          const today = new Date().toISOString().slice(0, 10);
          const count = Number(
            window.localStorage.getItem(`date2_v1_undo_${today}`) ?? "0"
          );
          setUndoCountToday(Number.isFinite(count) ? count : 0);
          const swipes = Number(
            window.localStorage.getItem(`date2_v1_swipes_${today}`) ?? "0"
          );
          setSwipeCountToday(Number.isFinite(swipes) ? swipes : 0);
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
          const passesIncognito = !savedIncognito || !c.isHeteroOnly;
          return withinDistance && withinAge && passesIncognito;
        });
        setCandidates(filtered);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setLoadError("Could not load nearby profiles. Please try again.");
      } finally {
        setLoading(false);
      }
    },
    [hasProIncognito, isDiscoveryPaused, user?.id, user?.username]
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
    const dailySwipeLimit = getEffectiveLimits(tierId).dailySwipes;
    if (dailySwipeLimit !== -1 && swipeCountToday >= dailySwipeLimit) {
      const planLabel = tierId ? getTierConfig(tierId).name : "Free";
      showTransientNotice(
        `Daily swipe limit reached (${swipeCountToday}/${dailySwipeLimit} on ${planLabel}). Switch to Basic or Pro in Subscription & Billing for unlimited swipes.`
      );
      return;
    }

    setBusy(true);
    try {
      const result = await matchService.swipe({
        candidateId: target.id,
        action,
      });

      const nextSwipes = swipeCountToday + 1;
      setSwipeCountToday(nextSwipes);
      if (typeof window !== "undefined") {
        const today = new Date().toISOString().slice(0, 10);
        window.localStorage.setItem(`date2_v1_swipes_${today}`, String(nextSwipes));
      }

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

  // Keyboard swipe support (ArrowLeft = Pass, ArrowRight = Like, z = Undo)
  useEffect(() => {
    if (
      !current ||
      detailCandidate ||
      matchedResult ||
      incognitoDialogOpen ||
      likesDrawerOpen ||
      isDiscoveryPaused
    ) {
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        void handleAction(current, "DISLIKE");
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        void handleAction(current, "LIKE");
      } else if ((e.key === "z" || e.key === "u") && lastPassed) {
        e.preventDefault();
        handleUndoPass();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const handleToggleIncognito = (next: boolean) => {
    writeIncognitoShieldV2(next);
    setIncognitoEnabled(next);
    showTransientNotice(
      next
        ? "Incognito Shield active: discovery queue filtered."
        : "Incognito Shield off: full local queue restored."
    );
    void loadCandidates();
  };

  const userInitial = (user?.username?.trim().slice(0, 1) || "Y").toUpperCase();
  const useDesktopFit =
    !isDiscoveryPaused && !loading && !loadError && Boolean(current);

  return (
    <AppShellV2
      activeNav="home"
      topBarTitle="Match"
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
      rightSlot={
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIncognitoDialogOpen(true)}
            aria-label="Incognito Privacy Shield"
            className={`inline-flex h-10 sm:h-9 shrink-0 items-center gap-1.5 rounded-[10px] border px-2.5 text-xs font-semibold transition-colors ${
              incognitoEnabled
                ? "border-[var(--d2-ink)] bg-[var(--d2-pale-lime)] text-[var(--d2-pale-lime-ink)]"
                : "border-[var(--d2-hairline)] bg-[var(--d2-card)] text-[var(--d2-ink)] hover:bg-[var(--d2-muted-fill)]"
            }`}
          >
            {incognitoEnabled ? (
              <ShieldCheck className="h-3.5 w-3.5 text-[var(--d2-blue)]" />
            ) : (
              <Shield className="h-3.5 w-3.5" />
            )}
            <span className="hidden md:inline">
              {incognitoEnabled ? "Incognito" : "Shield"}
            </span>
          </button>

          {lastPassed && (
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
          )}
        </div>
      }
    >
      <div
        className={
          useDesktopFit
            ? "d2-home-stage-lg-fit flex flex-col gap-3 py-1 sm:gap-4"
            : "flex flex-col gap-3 py-1 sm:gap-4"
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

            {/* Active Friends & Matched Connections Rail */}
          <ActiveFriendsRail />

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
                  {/* Today's Pick Card: 56% photo / 44% details at lg+, swipeable + keyboard accessible */}
                  <article
                    onPointerDown={(e) => {
                      const target = e.target as HTMLElement | null;
                      if (target?.closest("button, a, input")) return;
                      setDragStartX(e.clientX);
                    }}
                    onPointerMove={(e) => {
                      if (dragStartX === null) return;
                      setDragOffsetX(e.clientX - dragStartX);
                    }}
                    onPointerUp={() => {
                      if (dragStartX === null) return;
                      if (dragOffsetX > 90) {
                        void handleAction(current, "LIKE");
                      } else if (dragOffsetX < -90) {
                        void handleAction(current, "DISLIKE");
                      }
                      setDragStartX(null);
                      setDragOffsetX(0);
                    }}
                    onPointerCancel={() => {
                      setDragStartX(null);
                      setDragOffsetX(0);
                    }}
                    style={
                      dragOffsetX !== 0
                        ? {
                            transform: `translateX(${Math.max(-140, Math.min(140, dragOffsetX))}px) rotate(${(dragOffsetX / 360) * 4}deg)`,
                          }
                        : undefined
                    }
                    className="d2-home-card-lg-fit relative flex touch-pan-y flex-col overflow-hidden rounded-[22px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] transition-transform lg:min-h-[460px] lg:h-[min(640px,calc(100dvh-185px))]"
                  >
                    {dragOffsetX > 36 && (
                      <span className="pointer-events-none absolute left-4 top-4 z-20 rounded-full bg-[var(--d2-lime)] px-3 py-1 text-xs font-bold text-[var(--d2-ink-on-lime)] shadow">
                        LIKE
                      </span>
                    )}
                    {dragOffsetX < -36 && (
                      <span className="pointer-events-none absolute left-4 top-4 z-20 rounded-full bg-[var(--d2-danger)] px-3 py-1 text-xs font-bold text-white shadow">
                        PASS
                      </span>
                    )}
                    {/* Photo: fills column without setting row height at lg+ */}
                    <div className="d2-home-photo-lg-fit relative aspect-[4/3] w-full min-w-0 shrink-0 overflow-hidden bg-[var(--d2-muted-fill)]">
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
                      {visibleCandidates.length === 1 ? "profile" : "profiles"} · Drag card or use ← / → keys
                    </span>
                    <button
                      type="button"
                      onClick={() => setLikesDrawerOpen(true)}
                      className="min-h-[36px] font-semibold text-[var(--d2-blue)] hover:underline"
                    >
                      View Likes
                    </button>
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

        {/* Home Dashboard Quick Hub Widgets (Flutter HomeDashboardScreen parity) */}
        <section
          aria-label="Quick spaces"
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4"
        >
          <Link
            href="/feed"
            className="flex min-h-[64px] items-center justify-between gap-3 rounded-[16px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-4 transition-colors hover:bg-[var(--d2-pale-lime)]"
          >
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--d2-blue)]">
                COMMUNITY FEED
              </p>
              <p className="mt-0.5 truncate text-sm font-bold text-[var(--d2-ink)]">
                Stories &amp; Moments
              </p>
            </div>
            <ArrowUpRight className="h-4 w-4 shrink-0 text-[var(--d2-muted)]" />
          </Link>

          <Link
            href="/companions"
            className="flex min-h-[64px] items-center justify-between gap-3 rounded-[16px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-4 transition-colors hover:bg-[var(--d2-pale-lime)]"
          >
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--d2-blue)]">
                SAFETY ESCROW · DEMO
              </p>
              <p className="mt-0.5 truncate text-sm font-bold text-[var(--d2-ink)]">
                Trusted Companions
              </p>
            </div>
            <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--d2-blue)]" />
          </Link>

          <Link
            href="/security-check/status"
            className="flex min-h-[64px] items-center justify-between gap-3 rounded-[16px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-4 transition-colors hover:bg-[var(--d2-pale-lime)]"
          >
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--d2-blue)]">
                IDENTITY ASSURANCE
              </p>
              <p className="mt-0.5 truncate text-sm font-bold text-[var(--d2-ink)]">
                Verification Status
              </p>
            </div>
            <ShieldCheck className="h-4 w-4 shrink-0 text-[var(--d2-blue)]" />
          </Link>

          <Link
            href="/plans"
            className="flex min-h-[64px] items-center justify-between gap-3 rounded-[16px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-4 transition-colors hover:bg-[var(--d2-pale-lime)]"
          >
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--d2-blue)]">
                MEMBERSHIP
              </p>
              <p className="mt-0.5 truncate text-sm font-bold text-[var(--d2-ink)]">
                Plans &amp; Perks
              </p>
            </div>
            <Sparkles className="h-4 w-4 shrink-0 text-[var(--d2-blue)]" />
          </Link>
        </section>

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

        <MatchCelebrationDialog
          open={Boolean(matchedResult)}
          userInitial={userInitial}
          userPhotoUrl={userAvatarUrl}
          candidate={matchedResult?.candidate ?? null}
          onStartChat={() => {
            const convId = matchedResult?.swipe.conversationId ?? "conv-maya";
            setMatchedResult(null);
            router.push(`/chats?id=${encodeURIComponent(convId)}&firstMove=1`);
          }}
          onBreakTheIce={() => {
            const convId = matchedResult?.swipe.conversationId ?? "conv-maya";
            setMatchedResult(null);
            router.push(`/icebreakers?convId=${encodeURIComponent(convId)}`);
          }}
          onKeepSwiping={() => setMatchedResult(null)}
        />

        <IncognitoPrivacyShieldDialog
          open={incognitoDialogOpen}
          enabled={incognitoEnabled}
          hasProAccess={hasProIncognito}
          onToggle={handleToggleIncognito}
          onClose={() => setIncognitoDialogOpen(false)}
        />

        <SeeLikesDrawer
          open={likesDrawerOpen}
          onClose={() => setLikesDrawerOpen(false)}
          onMatched={(convId, person) => {
            setMatchedResult({
              swipe: { matched: true, conversationId: convId },
              candidate: {
                id: person.id,
                name: person.name,
                age: person.age,
                location: person.location,
                distanceKm: person.distanceKm,
                verified: person.verified,
                interests: person.sharedInterests,
                sharedInterests: person.sharedInterests,
                photoUrl: person.photoUrl,
                bio: person.icebreaker,
              },
            });
          }}
        />
      </div>
    </AppShellV2>
  );
}
