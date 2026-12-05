"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { motion, useMotionValue, useTransform, type PanInfo } from "framer-motion";
import {
  Check,
  CreditCard,
  Heart,
  MapPin,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Star,
  X,
} from "lucide-react";
import { StatusBanner } from "@/components/auth/StatusBanner";
import { useBillingStatus } from "@/components/v2/SubscriptionLinkPill";
import {
  MatchServiceError,
  matchService,
  type CandidateProfile,
  type SwipeAction,
  type SwipeResponse,
} from "@/services/home/matchService";
import { MatchModal } from "./MatchModal";

interface MatchSectionProps {
  isActive: boolean;
  isDark?: boolean;
  incognitoEnabled?: boolean;
  currentUserName?: string;
  onMatchConfirmed: (response: SwipeResponse) => void;
  onOpenChatFromMatch: (conversationId?: string) => void;
}

const SWIPE_THRESHOLD_PX = 95;

export function MatchSection({
  isActive,
  isDark = false,
  incognitoEnabled = false,
  currentUserName,
  onMatchConfirmed,
  onOpenChatFromMatch,
}: MatchSectionProps) {
  const { summaryLabel } = useBillingStatus();
  const [candidates, setCandidates] = useState<CandidateProfile[]>([]);
  const [swipedHistory, setSwipedHistory] = useState<CandidateProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [swipeError, setSwipeError] = useState<string | null>(null);
  const [isSwiping, setIsSwiping] = useState(false);
  const [showProfileDetails, setShowProfileDetails] = useState(false);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);
  const [dragDirection, setDragDirection] = useState<"LIKE" | "PASS" | null>(
    null
  );
  const [matchModalData, setMatchModalData] = useState<SwipeResponse | null>(
    null
  );

  const dragX = useMotionValue(0);
  const rotateDeg = useTransform(dragX, [-220, 0, 220], [-10, 0, 10]);

  const loadDeck = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setLoadError(null);
    setSwipeError(null);
    setShowProfileDetails(false);
    try {
      const response = await matchService.getDeck(signal);
      setCandidates(response.candidates ?? []);
      setSwipedHistory([]);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setLoadError(
        err instanceof MatchServiceError
          ? err.message
          : "Unable to load potential matches right now."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadDeck(controller.signal);
    return () => controller.abort();
  }, [loadDeck]);

  const currentCandidate = candidates[0] ?? null;

  useEffect(() => {
    setActivePhotoIndex(0);
    dragX.set(0);
    setDragDirection(null);
  }, [currentCandidate?.id, dragX]);

  const candidatePhotos = currentCandidate
    ? currentCandidate.photos && currentCandidate.photos.length > 0
      ? currentCandidate.photos
      : currentCandidate.photoUrl
        ? [currentCandidate.photoUrl]
        : []
    : [];
  const activePhotoSrc =
    candidatePhotos[
      Math.min(activePhotoIndex, Math.max(0, candidatePhotos.length - 1))
    ];

  const handleSwipe = useCallback(
    async (action: SwipeAction) => {
      if (!currentCandidate || isSwiping) return;

      setSwipeError(null);
      setIsSwiping(true);

      try {
        const result = await matchService.swipe({
          candidateId: currentCandidate.id,
          action,
        });
        setSwipedHistory((prev) => [currentCandidate, ...prev.slice(0, 9)]);
        setCandidates((prev) =>
          prev.filter((c) => c.id !== currentCandidate.id)
        );
        dragX.set(0);
        setDragDirection(null);
        setShowProfileDetails(false);

        if (result.matched) {
          onMatchConfirmed(result);
          setMatchModalData(result);
        }
      } catch (err) {
        dragX.set(0);
        setDragDirection(null);
        setSwipeError(
          err instanceof MatchServiceError
            ? err.message
            : "Could not submit your choice. Please try again."
        );
      } finally {
        setIsSwiping(false);
      }
    },
    [currentCandidate, isSwiping, onMatchConfirmed, dragX]
  );

  const handleUndo = useCallback(() => {
    if (swipedHistory.length === 0 || isSwiping) return;
    const [lastCandidate, ...rest] = swipedHistory;
    setSwipedHistory(rest);
    setCandidates((prev) => [lastCandidate, ...prev]);
    setShowProfileDetails(false);
  }, [swipedHistory, isSwiping]);

  useEffect(() => {
    if (!isActive || matchModalData) return;

    const handleKeyDown = (e: KeyboardEvent) => {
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
        void handleSwipe("DISLIKE");
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        void handleSwipe("LIKE");
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isActive, matchModalData, handleSwipe]);

  const handleDrag = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    if (info.offset.x > 35) {
      setDragDirection("LIKE");
    } else if (info.offset.x < -35) {
      setDragDirection("PASS");
    } else {
      setDragDirection(null);
    }
  };

  const handleDragEnd = (
    _event: MouseEvent | TouchEvent | PointerEvent,
    info: PanInfo
  ) => {
    setDragDirection(null);
    if (info.offset.x >= SWIPE_THRESHOLD_PX) {
      void handleSwipe("LIKE");
    } else if (info.offset.x <= -SWIPE_THRESHOLD_PX) {
      void handleSwipe("DISLIKE");
    } else {
      dragX.set(0);
    }
  };

  const sharedSet = new Set(
    (currentCandidate?.sharedInterests ?? []).map((i) => i.toLowerCase())
  );

  return (
    <div className="mx-auto flex w-full max-w-6xl min-w-0 flex-col items-center justify-center space-y-4 font-sans">
      {/* Incognito Shield Active Banner */}
      {incognitoEnabled && (
        <div
          className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-xs font-semibold ${
            isDark
              ? "border-[var(--line)] bg-[var(--ink)] text-[var(--lime)]"
              : "border-[var(--line)] bg-[var(--sage)] text-[var(--ink)]"
          }`}
        >
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[var(--blue)]" />
            <span>
              Incognito Privacy Shield is ON — only people you like can see your
              profile
            </span>
          </span>
        </div>
      )}

      {loadError && (
        <StatusBanner
          variant="error"
          message={loadError}
          action={
            <button
              type="button"
              onClick={() => void loadDeck()}
              className="text-xs font-bold underline underline-offset-2"
            >
              Retry
            </button>
          }
        />
      )}

      {swipeError && <StatusBanner variant="error" message={swipeError} />}

      {loading ? (
        <div
          className={`w-full space-y-4 rounded-[26px] border p-6 ${
            isDark
              ? "border-[var(--ink-hover)] bg-[var(--ink)]"
              : "border-[var(--line)] bg-white shadow-indigoCard"
          }`}
        >
          <div
            className={`aspect-[4/3] w-full animate-pulse rounded-2xl ${
              isDark ? "bg-[var(--ink-hover)]" : "bg-[var(--sage)]"
            }`}
          />
          <div
            className={`h-6 w-40 animate-pulse rounded-lg ${
              isDark ? "bg-[var(--ink-hover)]" : "bg-[var(--lime-soft)]"
            }`}
          />
          <div
            className={`h-4 w-full animate-pulse rounded-lg ${
              isDark ? "bg-[var(--ink-hover)]" : "bg-[var(--sage)]"
            }`}
          />
        </div>
      ) : !currentCandidate ? (
        <div
          className={`w-full space-y-4 rounded-[26px] border p-8 text-center ${
            isDark
              ? "border-[var(--ink-hover)] bg-[var(--ink)]"
              : "border-[var(--line)] bg-white shadow-indigoCard"
          }`}
        >
          <div
            className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${
              isDark
                ? "border border-[var(--ink-hover)] bg-[var(--ink-hover)] text-[var(--lime)]"
                : "bg-[var(--sage)] text-[var(--ink)]"
            }`}
          >
            <Heart className="h-8 w-8" />
          </div>
          <div>
            <h2
              className={`text-xl font-bold ${
                isDark ? "text-white" : "text-[var(--ink)]"
              }`}
            >
              You&apos;ve seen everyone for now!
            </h2>
            <p
              className={`mt-1.5 text-sm leading-relaxed ${
                isDark ? "text-white/75" : "text-[var(--muted)]"
              }`}
            >
              Check back soon or refresh your discovery deck to explore more
              compatible profiles.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadDeck()}
            className={`inline-flex h-[48px] items-center justify-center rounded-2xl px-6 text-sm font-bold transition-colors ${
              isDark
                ? "bg-[var(--lime)] text-[var(--ink)] hover:bg-[var(--lime-hover)]"
                : "bg-[var(--ink)] text-white hover:bg-[var(--ink-hover)]"
            }`}
          >
            Refresh Deck
          </button>
        </div>
      ) : (
        <div className="w-full min-w-0 space-y-4">
          {/* Interactive Framer Motion Draggable Candidate Card */}
          <motion.article
            key={currentCandidate.id}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            dragElastic={0.45}
            style={{ x: dragX, rotate: rotateDeg }}
            onDrag={handleDrag}
            onDragEnd={handleDragEnd}
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ type: "spring", stiffness: 280, damping: 24 }}
            className={`relative mx-auto grid w-full max-w-5xl xl:max-w-6xl min-h-[440px] sm:min-h-[500px] lg:h-[min(640px,calc(100dvh-210px))] min-w-0 grid-cols-1 md:grid-cols-12 cursor-grab touch-pan-y select-none overflow-hidden rounded-3xl border active:cursor-grabbing ${
              isDark
                ? "border-[var(--ink-hover)] bg-[var(--ink)] shadow-2xl"
                : "border-[var(--line)] bg-white shadow-card"
            }`}
          >
            {/* Drag Direction Stamp Overlays */}
            {dragDirection === "LIKE" && (
              <div className="pointer-events-none absolute left-5 top-5 z-30 rounded-xl border-2 border-[var(--blue)] bg-[var(--ink)] px-3.5 py-1 text-xs font-extrabold tracking-wider text-[var(--lime)]">
                LIKE
              </div>
            )}
            {dragDirection === "PASS" && (
              <div className="pointer-events-none absolute right-5 top-5 z-30 rounded-xl border-2 border-[var(--danger)] bg-[var(--danger)] px-3.5 py-1 text-xs font-extrabold tracking-wider text-white">
                PASS
              </div>
            )}

            {/* LEFT COLUMN: Full-Bleed Photo Stage */}
            <div
              className={`relative aspect-[4/3] w-full min-w-0 overflow-hidden md:col-span-7 md:aspect-auto md:h-full ${
                isDark
                  ? "bg-[var(--ink)]"
                  : "bg-gradient-to-br from-[var(--sage)] via-[var(--lime-soft)] to-[var(--lime-soft)]"
              }`}
            >
              {/* Top-left Compatibility Score Pill */}
              {currentCandidate.compatibilityScore !== undefined && (
                <div className="pointer-events-none absolute left-4 top-4 z-20 inline-flex items-center gap-1.5 rounded-full bg-[var(--ink)] px-3 py-1 text-xs font-bold text-[var(--lime)] backdrop-blur-md">
                  <Sparkles className="h-3.5 w-3.5 text-[var(--blue)]" />
                  <span>{currentCandidate.compatibilityScore}% Match</span>
                </div>
              )}

              {/* Top-right Verified Pill Badge */}
              <div
                className={`pointer-events-none absolute right-4 top-4 z-20 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold shadow-sm ${
                  isDark
                    ? "border border-[var(--ink-hover)] bg-[var(--ink)] text-white backdrop-blur-md"
                    : "bg-white/95 text-[var(--ink)]"
                }`}
              >
                <Check className="h-3.5 w-3.5 text-[var(--success)]" />
                <span>Verified</span>
              </div>

              {activePhotoSrc ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={activePhotoSrc}
                  alt={`${currentCandidate.name} photo`}
                  className="pointer-events-none h-full w-full object-cover"
                />
              ) : (
                <div
                  className={`flex h-full w-full flex-col items-center justify-center gap-2 ${
                    isDark ? "text-white" : "text-[var(--ink)]"
                  }`}
                >
                  <span
                    className={`flex h-24 w-24 items-center justify-center rounded-full text-3xl font-bold ${
                      isDark
                        ? "border border-[var(--ink-hover)] bg-[var(--ink)] text-[var(--lime)]"
                        : "bg-white shadow-soft"
                    }`}
                  >
                    {currentCandidate.name[0]?.toUpperCase() ?? "D"}
                  </span>
                </div>
              )}

              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent p-5 text-white sm:p-6">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-3xl font-extrabold tracking-tight text-white">
                        {currentCandidate.name}
                        {currentCandidate.age !== undefined
                          ? `, ${currentCandidate.age}`
                          : ""}
                      </h2>
                      {currentCandidate.pronouns && (
                        <span className="rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-semibold text-white backdrop-blur-sm">
                          {currentCandidate.pronouns}
                        </span>
                      )}
                    </div>

                    {(currentCandidate.occupation ||
                      currentCandidate.location ||
                      currentCandidate.distanceKm !== undefined) && (
                      <p className="mt-1 flex flex-wrap items-center gap-1.5 text-sm text-white/90">
                        <span>
                          {[
                            currentCandidate.occupation,
                            currentCandidate.location,
                          ]
                            .filter(Boolean)
                            .join(" • ")}
                        </span>
                        {currentCandidate.distanceKm !== undefined && (
                          <span className="inline-flex items-center gap-1 text-xs text-[var(--lime)]">
                            <MapPin className="h-3 w-3" />
                            {currentCandidate.distanceKm} km
                          </span>
                        )}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => setShowProfileDetails((prev) => !prev)}
                    className="shrink-0 rounded-full border border-white/25 bg-[var(--scrim)] px-4 py-2 text-xs font-semibold text-white backdrop-blur-md transition-colors hover:bg-[var(--ink)]"
                  >
                    {showProfileDetails ? "Hide Info" : "Profile Info"}
                  </button>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Bio, Interests & 4 Swipe Controls */}
            <div
              className={`flex h-full min-w-0 flex-col justify-between p-6 sm:p-8 md:col-span-5 lg:p-9 ${
                isDark
                  ? "border-t border-[var(--ink-hover)] bg-[var(--ink)] md:border-l md:border-t-0"
                  : "bg-white"
              }`}
            >
              <div>
                {currentCandidate.bio && (
                  <p
                    className={`text-base font-normal leading-relaxed lg:text-[17px] ${
                      isDark ? "text-white" : "text-[var(--ink)]"
                    } ${showProfileDetails ? "" : "line-clamp-4"}`}
                  >
                    {currentCandidate.bio}
                  </p>
                )}

                {currentCandidate.interests.length > 0 && (
                  <div>
                    <p
                      className={`mb-3 mt-5 text-xs font-bold uppercase tracking-wider ${
                        isDark ? "text-[var(--lime)]" : "text-[var(--muted)]"
                      }`}
                    >
                      Interests
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {currentCandidate.interests.map((interest) => {
                        const isShared = sharedSet.has(interest.toLowerCase());
                        return (
                          <span
                            key={interest}
                            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold ${
                              isDark
                                ? isShared
                                  ? "bg-[var(--blue)] text-white"
                                  : "border border-[var(--ink-hover)] bg-[var(--ink-hover)] text-white/90"
                                : isShared
                                  ? "bg-[var(--ink)] text-white"
                                  : "border border-[var(--line)] bg-[var(--sage)] text-[var(--ink)]"
                            }`}
                          >
                            {isShared && <span aria-hidden="true">★</span>}
                            <span>{interest}</span>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                {showProfileDetails && (
                  <div
                    className={`mt-5 grid grid-cols-2 gap-2.5 rounded-2xl border p-3.5 text-xs ${
                      isDark
                        ? "border-[var(--ink-hover)] bg-[var(--ink-hover)]"
                        : "border-[var(--line)] bg-[var(--sage)]"
                    }`}
                  >
                    <div>
                      <p
                        className={`font-semibold ${
                          isDark ? "text-white/70" : "text-[var(--muted)]"
                        }`}
                      >
                        Orientation
                      </p>
                      <p
                        className={`mt-0.5 font-bold ${
                          isDark ? "text-white" : "text-[var(--ink)]"
                        }`}
                      >
                        {currentCandidate.orientation ?? "Open"}
                      </p>
                    </div>
                    <div>
                      <p
                        className={`font-semibold ${
                          isDark ? "text-white/70" : "text-[var(--muted)]"
                        }`}
                      >
                        Shared Vibes
                      </p>
                      <p
                        className={`mt-0.5 font-bold ${
                          isDark ? "text-[var(--lime)]" : "text-[var(--ink)]"
                        }`}
                      >
                        {currentCandidate.sharedInterests?.length ?? 0} interests
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom Block: Undo / Pass / Super Like / Like */}
              <div className="pt-6">
                <div className="flex items-center justify-center gap-3">
                  <button
                    type="button"
                    disabled={swipedHistory.length === 0 || isSwiping}
                    aria-label="Undo last swipe"
                    title="Undo"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={handleUndo}
                    className={`flex h-11 w-11 items-center justify-center rounded-full border transition-all hover:scale-105 disabled:opacity-40 ${
                      isDark
                        ? "border-[var(--ink-hover)] bg-[var(--ink-hover)] text-white hover:border-[var(--lime)]"
                        : "border-[var(--line)] bg-[var(--sage)] text-[var(--ink)] hover:bg-[var(--sage)]"
                    }`}
                  >
                    <RotateCcw className="h-4 w-4" />
                  </button>

                  <button
                    type="button"
                    disabled={isSwiping}
                    aria-label="Pass profile (Left arrow)"
                    title="Pass"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => void handleSwipe("DISLIKE")}
                    className="flex h-14 w-14 items-center justify-center rounded-full bg-[var(--danger)] text-white shadow-md transition-all hover:scale-105 hover:bg-[var(--danger)] focus:outline-none focus-visible:ring-4 focus-visible:ring-[var(--danger)] disabled:opacity-50"
                  >
                    <X className="h-6 w-6" />
                  </button>

                  <button
                    type="button"
                    disabled={isSwiping}
                    aria-label="Super Like profile"
                    title="Super Like"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => void handleSwipe("SUPER_LIKE")}
                    className="flex h-12 w-12 items-center justify-center rounded-full bg-[var(--blue)] text-white shadow-md transition-all hover:scale-105 hover:bg-[var(--lime)] hover:text-[var(--ink)] focus:outline-none focus-visible:ring-4 focus-visible:ring-[var(--lime)] disabled:opacity-50"
                  >
                    <Star className="h-5 w-5 fill-current" />
                  </button>

                  <button
                    type="button"
                    disabled={isSwiping}
                    aria-label="Like profile (Right arrow)"
                    title="Like"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => void handleSwipe("LIKE")}
                    className={`flex h-14 w-14 items-center justify-center rounded-full shadow-md transition-all hover:scale-105 focus:outline-none disabled:opacity-50 ${
                      isDark
                        ? "border border-[var(--blue)] bg-[var(--ink-hover)] text-[var(--lime)] hover:bg-[var(--ink-hover)]"
                        : "bg-[var(--ink)] text-white hover:bg-[var(--ink-hover)]"
                    }`}
                  >
                    <Heart className="h-6 w-6 fill-current" />
                  </button>
                </div>

                <p
                  className={`mt-3 text-center text-xs ${
                    isDark ? "text-white/65" : "text-[var(--muted)]"
                  }`}
                >
                  Drag card or press ← Pass • ★ Super Like • → Like
                </p>

                <div className="mt-4 flex items-center justify-center">
                  <Link
                    href="/plans"
                    className={`inline-flex min-h-[40px] items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      isDark
                        ? "border-[#2A304A] bg-[#22283F] text-[#7DE8E8] hover:bg-[#2A304A]"
                        : "border-[#B8DDF0] bg-[#E8F4F8] text-[#1C2134] hover:bg-[#D6EEF8]"
                    }`}
                  >
                    <CreditCard className="h-3.5 w-3.5" />
                    <span>Subscription &amp; Billing · {summaryLabel}</span>
                  </Link>
                </div>
              </div>
            </div>
          </motion.article>
        </div>
      )}

      <MatchModal
        match={matchModalData}
        currentUserName={currentUserName}
        onStartChat={(convId) => {
          setMatchModalData(null);
          onOpenChatFromMatch(convId);
        }}
        onContinue={() => setMatchModalData(null)}
      />
    </div>
  );
}
