"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { StatusBanner } from "@/components/auth/StatusBanner";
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
  currentUserName?: string;
  onMatchConfirmed: (response: SwipeResponse) => void;
  onOpenChatFromMatch: (conversationId?: string) => void;
}

const SWIPE_THRESHOLD_PX = 95;

export function MatchSection({
  isActive,
  isDark = false,
  currentUserName,
  onMatchConfirmed,
  onOpenChatFromMatch,
}: MatchSectionProps) {
  const [candidates, setCandidates] = useState<CandidateProfile[]>([]);
  const [isMock, setIsMock] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [swipeError, setSwipeError] = useState<string | null>(null);
  const [isSwiping, setIsSwiping] = useState(false);
  const [showProfileDetails, setShowProfileDetails] = useState(false);
  const [activePhotoIndex, setActivePhotoIndex] = useState(0);

  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const dragStartXRef = useRef<number | null>(null);

  const [matchModalData, setMatchModalData] = useState<SwipeResponse | null>(
    null
  );

  const loadDeck = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setLoadError(null);
    setSwipeError(null);
    setShowProfileDetails(false);
    try {
      const response = await matchService.getDeck(signal);
      setCandidates(response.candidates ?? []);
      setIsMock(Boolean(response.isMockResponse));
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
  }, [currentCandidate?.id]);

  const candidatePhotos = currentCandidate
    ? currentCandidate.photos && currentCandidate.photos.length > 0
      ? currentCandidate.photos
      : currentCandidate.photoUrl
        ? [currentCandidate.photoUrl]
        : []
    : [];
  const activePhotoSrc =
    candidatePhotos[Math.min(activePhotoIndex, Math.max(0, candidatePhotos.length - 1))];

  const handleSwipe = useCallback(
    async (action: SwipeAction) => {
      if (!currentCandidate || isSwiping) return;

      setSwipeError(null);
      setIsSwiping(true);
      setDragOffsetX(action === "LIKE" ? 160 : -160);

      try {
        const result = await matchService.swipe({
          candidateId: currentCandidate.id,
          action,
        });
        setCandidates((prev) => prev.slice(1));
        setDragOffsetX(0);
        setShowProfileDetails(false);

        if (result.matched) {
          onMatchConfirmed(result);
          setMatchModalData(result);
        }
      } catch (err) {
        setDragOffsetX(0);
        setSwipeError(
          err instanceof MatchServiceError
            ? err.message
            : "Could not submit your choice. Please try again."
        );
      } finally {
        setIsSwiping(false);
      }
    },
    [currentCandidate, isSwiping, onMatchConfirmed]
  );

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

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isSwiping || !currentCandidate) return;
    dragStartXRef.current = e.clientX;
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || dragStartXRef.current === null) return;
    setDragOffsetX(e.clientX - dragStartXRef.current);
  };

  const onPointerUp = () => {
    if (!isDragging) return;
    setIsDragging(false);
    dragStartXRef.current = null;

    if (dragOffsetX >= SWIPE_THRESHOLD_PX) {
      void handleSwipe("LIKE");
    } else if (dragOffsetX <= -SWIPE_THRESHOLD_PX) {
      void handleSwipe("DISLIKE");
    } else {
      setDragOffsetX(0);
    }
  };

  const sharedSet = new Set(
    (currentCandidate?.sharedInterests ?? []).map((i) => i.toLowerCase())
  );

  return (
    <div className="mx-auto flex w-full max-w-6xl min-w-0 flex-col items-center justify-center space-y-5 font-helvetica">
      {isMock && (
        <div
          className={`mx-auto max-w-md rounded-xl border px-4 py-2.5 text-center text-xs ${
            isDark
              ? "border-white/15 bg-[#111111] text-white/80"
              : "border-[#E5E4DF] bg-[#F0F2F8]/80 text-[#5C6066]"
          }`}
        >
          Showing local sample profiles for UI testing. Connect the Date² backend for live match discovery.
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
          className={`space-y-4 rounded-[26px] border p-6 ${
            isDark
              ? "border-white/15 bg-black"
              : "border-date2-border bg-date2-white shadow-indigoCard"
          }`}
        >
          <div
            className={`aspect-[4/3] w-full animate-pulse rounded-2xl ${
              isDark ? "bg-[#111111]" : "bg-date2-surface"
            }`}
          />
          <div
            className={`h-6 w-40 animate-pulse rounded-lg ${
              isDark ? "bg-[#111111]" : "bg-date2-lavenderMist"
            }`}
          />
          <div
            className={`h-4 w-full animate-pulse rounded-lg ${
              isDark ? "bg-[#111111]" : "bg-date2-canvas"
            }`}
          />
          <div className="flex gap-2">
            <div
              className={`h-7 w-20 animate-pulse rounded-full ${
                isDark ? "bg-[#111111]" : "bg-date2-lavenderMist"
              }`}
            />
            <div
              className={`h-7 w-24 animate-pulse rounded-full ${
                isDark ? "bg-[#111111]" : "bg-date2-lavenderMist"
              }`}
            />
          </div>
        </div>
      ) : !currentCandidate ? (
        <div
          className={`space-y-4 rounded-[26px] border p-8 text-center ${
            isDark
              ? "border-white/15 bg-black"
              : "border-date2-border bg-date2-white shadow-indigoCard"
          }`}
        >
          <div
            className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full ${
              isDark
                ? "border border-white/15 bg-[#111111] text-white"
                : "bg-date2-lavenderMist text-date2-deepIndigo"
            }`}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="h-8 w-8"
            >
              <path d="M12 20s-7-4.5-7-10a4.2 4.2 0 0 1 7-3.1A4.2 4.2 0 0 1 19 10c0 5.5-7 10-7 10Z" />
            </svg>
          </div>
          <div>
            <h2
              className={`text-xl font-bold ${
                isDark ? "text-white" : "text-date2-ink"
              }`}
            >
              You&apos;ve seen everyone for now!
            </h2>
            <p
              className={`mt-1.5 text-sm leading-relaxed ${
                isDark ? "text-white/80" : "text-date2-slate"
              }`}
            >
              Check back soon or refresh your discovery deck to explore more
              compatible profiles.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadDeck()}
            className={`inline-flex h-[48px] items-center justify-center rounded-[14px] px-6 text-sm font-bold transition-colors ${
              isDark
                ? "border border-white/15 bg-white text-black hover:bg-white/90"
                : "bg-date2-midnight text-date2-white shadow-indigoSoft hover:bg-date2-deepIndigo"
            }`}
          >
            Refresh Deck
          </button>
        </div>
      ) : (
        <div className="w-full min-w-0 space-y-5">
          {/* Interactive Draggable Candidate Profile Card (Stacked on mobile, Split 7/5 on md+) */}
          <article
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            style={{
              transform: `translateX(${dragOffsetX}px) rotate(${
                dragOffsetX * 0.04
              }deg)`,
              transition: isDragging
                ? "none"
                : "transform 220ms cubic-bezier(0.22, 1, 0.36, 1)",
            }}
            className={`relative mx-auto grid w-full max-w-5xl xl:max-w-6xl min-h-[440px] sm:min-h-[500px] lg:h-[min(680px,calc(100dvh-145px))] min-w-0 grid-cols-1 md:grid-cols-12 cursor-grab touch-pan-y select-none overflow-hidden rounded-3xl border active:cursor-grabbing ${
              isDark
                ? "border-white/15 bg-black shadow-none"
                : "border-[#E5E4DF] bg-white shadow-[0_8px_30px_rgba(20,22,25,0.04)]"
            }`}
          >
            {/* Drag Direction Stamp Overlays */}
            {dragOffsetX > 35 && (
              <div className="pointer-events-none absolute left-5 top-5 z-30 rounded-xl border-2 border-date2-limeMark bg-date2-midnight/95 px-3.5 py-1 text-xs font-bold tracking-wider text-date2-limeMark">
                LIKE
              </div>
            )}
            {dragOffsetX < -35 && (
              <div className="pointer-events-none absolute right-5 top-5 z-30 rounded-xl border-2 border-rose-400 bg-rose-600/95 px-3.5 py-1 text-xs font-bold tracking-wider text-white">
                PASS
              </div>
            )}

            {/* LEFT COLUMN: Full-Bleed Photo Stage */}
            <div
              className={`relative aspect-[4/3] w-full min-w-0 overflow-hidden md:col-span-7 md:aspect-auto md:h-full ${
                isDark
                  ? "bg-[#111111]"
                  : "bg-gradient-to-br from-date2-lavenderMist via-date2-paleLavender to-date2-softPeriwinkle/45"
              }`}
            >
              {candidatePhotos.length > 1 && (
                <div className="absolute inset-x-4 top-4 z-20 flex gap-1.5">
                  {candidatePhotos.map((_, idx) => (
                    <button
                      key={`photo-bar-${idx}`}
                      type="button"
                      aria-label={`View photo ${idx + 1} of ${candidatePhotos.length}`}
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        setActivePhotoIndex(idx);
                      }}
                      className={`h-1 flex-1 rounded-full transition-colors ${
                        idx === activePhotoIndex
                          ? "bg-white"
                          : "bg-white/40 hover:bg-white/75"
                      }`}
                    />
                  ))}
                </div>
              )}

              {/* Top-right Verified Pill Badge */}
              <div
                className={`pointer-events-none absolute right-4 top-4 z-20 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium shadow-sm ${
                  isDark
                    ? "border border-white/20 bg-black/70 text-white backdrop-blur-md"
                    : "bg-white/95 text-[#18191B]"
                }`}
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className={`h-3.5 w-3.5 ${
                    isDark ? "text-emerald-400" : "text-emerald-600"
                  }`}
                >
                  <path
                    fillRule="evenodd"
                    d="M16.704 4.153a.75.75 0 0 1 .143 1.052l-8 10.5a.75.75 0 0 1-1.127.075l-4.5-4.5a.75.75 0 0 1 1.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 0 1 1.05-.143Z"
                    clipRule="evenodd"
                  />
                </svg>
                <span>Verified Date² Member</span>
              </div>

              {activePhotoSrc ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={activePhotoSrc}
                  alt={`${currentCandidate.name} photo ${activePhotoIndex + 1}`}
                  className="pointer-events-none h-full w-full object-cover"
                />
              ) : (
                <div
                  className={`flex h-full w-full flex-col items-center justify-center gap-2 ${
                    isDark ? "text-white" : "text-date2-midnight"
                  }`}
                >
                  <span
                    className={`flex h-24 w-24 items-center justify-center rounded-full text-3xl font-bold ${
                      isDark
                        ? "border border-white/15 bg-black text-white"
                        : "bg-white shadow-indigoSoft"
                    }`}
                  >
                    {currentCandidate.name[0]?.toUpperCase() ?? "D"}
                  </span>
                </div>
              )}

              {candidatePhotos.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous photo"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActivePhotoIndex((prev) =>
                        prev > 0 ? prev - 1 : candidatePhotos.length - 1
                      );
                    }}
                    className="absolute inset-y-0 left-0 z-10 w-1/3 cursor-pointer bg-transparent focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-label="Next photo"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={(e) => {
                      e.stopPropagation();
                      setActivePhotoIndex((prev) =>
                        prev < candidatePhotos.length - 1 ? prev + 1 : 0
                      );
                    }}
                    className="absolute inset-y-0 right-0 z-10 w-1/3 cursor-pointer bg-transparent focus:outline-none"
                  />
                </>
              )}

              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent p-5 text-white sm:p-6">
                <div className="flex items-end justify-between gap-3">
                  <div>
                    <h2 className="text-3xl font-bold tracking-tight text-white">
                      {currentCandidate.name}
                      {currentCandidate.age !== undefined ? `, ${currentCandidate.age}` : ""}
                    </h2>

                    {(currentCandidate.occupation || currentCandidate.location) && (
                      <p className="mt-1 text-sm text-white/85">
                        {[currentCandidate.occupation, currentCandidate.location]
                          .filter(Boolean)
                          .join(" • ")}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => setShowProfileDetails((prev) => !prev)}
                    className="shrink-0 rounded-full border border-white/20 bg-black/45 px-4 py-2 text-xs font-medium text-white backdrop-blur-md transition-colors hover:bg-black/65"
                  >
                    {showProfileDetails ? "Hide Info" : "Profile Info"}
                  </button>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Clean Bio, Interests & Swipe Controls */}
            <div
              className={`flex h-full min-w-0 flex-col justify-between p-6 sm:p-8 md:col-span-5 lg:p-10 ${
                isDark
                  ? "border-t border-white/15 bg-black md:border-l md:border-t-0"
                  : "bg-white"
              }`}
            >
              <div>
                {currentCandidate.bio && (
                  <p
                    className={`text-base font-normal leading-relaxed lg:text-lg ${
                      isDark ? "text-white" : "text-[#18191B]"
                    } ${showProfileDetails ? "" : "line-clamp-4"}`}
                  >
                    {currentCandidate.bio}
                  </p>
                )}

                {currentCandidate.interests.length > 0 && (
                  <div>
                    <p
                      className={`mb-3 mt-6 text-xs font-semibold uppercase tracking-wider ${
                        isDark ? "text-white/80" : "text-[#5C6066]"
                      }`}
                    >
                      Interests
                    </p>
                    <div className="flex flex-wrap gap-2.5">
                      {currentCandidate.interests.map((interest) => {
                        const isShared = sharedSet.has(interest.toLowerCase());
                        return (
                          <span
                            key={interest}
                            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-sm ${
                              isDark
                                ? isShared
                                  ? "bg-white font-semibold text-black"
                                  : "border border-white/15 bg-[#111111] font-medium text-white/80"
                                : isShared
                                  ? "bg-[#1E2246] font-semibold text-white"
                                  : "bg-[#EEF0FA] font-medium text-[#18191B]"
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
                        ? "border-white/15 bg-[#111111]"
                        : "border-[#E5E4DF] bg-[#F5F4F0]"
                    }`}
                  >
                    <div>
                      <p
                        className={`font-semibold ${
                          isDark ? "text-white/80" : "text-[#5C6066]"
                        }`}
                      >
                        Location
                      </p>
                      <p
                        className={`mt-0.5 font-bold ${
                          isDark ? "text-white" : "text-[#18191B]"
                        }`}
                      >
                        {currentCandidate.location ?? "Nearby"}
                      </p>
                    </div>
                    <div>
                      <p
                        className={`font-semibold ${
                          isDark ? "text-white/80" : "text-[#5C6066]"
                        }`}
                      >
                        Shared Vibes
                      </p>
                      <p
                        className={`mt-0.5 font-bold ${
                          isDark ? "text-white" : "text-[#1E2246]"
                        }`}
                      >
                        {currentCandidate.sharedInterests?.length ?? 0} interests
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* Bottom Block: Circular Pass / Like Buttons + Keyboard Hint */}
              <div className="pt-6">
                <div className="flex items-center justify-center gap-4">
                  <button
                    type="button"
                    disabled={isSwiping}
                    aria-label="Dislike profile (Left arrow)"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => void handleSwipe("DISLIKE")}
                    className={`flex h-14 w-14 items-center justify-center rounded-full text-white transition-all hover:scale-105 focus:outline-none focus-visible:ring-4 disabled:opacity-50 ${
                      isDark
                        ? "border border-white/15 bg-[#E05252] shadow-[0_4px_20px_rgba(224,82,82,0.3)] hover:bg-[#d14343] focus-visible:ring-[#E05252]/40"
                        : "bg-[#EB6A5A] shadow-md hover:bg-[#e05847] focus-visible:ring-[#EB6A5A]/30"
                    }`}
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      className="h-6 w-6"
                    >
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>

                  <button
                    type="button"
                    disabled={isSwiping}
                    aria-label="Like profile (Right arrow)"
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => void handleSwipe("LIKE")}
                    className={`flex h-14 w-14 items-center justify-center rounded-full text-white transition-all hover:scale-105 focus:outline-none focus-visible:ring-4 disabled:opacity-50 ${
                      isDark
                        ? "border border-white/25 bg-[#1E2246] shadow-[0_4px_20px_rgba(30,34,70,0.5)] hover:bg-[#272c59] focus-visible:ring-white/25"
                        : "bg-[#1E2246] shadow-md hover:bg-[#151833] focus-visible:ring-[#1E2246]/30"
                    }`}
                  >
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="currentColor"
                      className="h-6 w-6"
                    >
                      <path d="M12 21s-7-4.5-7-10a4.2 4.2 0 0 1 7-3.1A4.2 4.2 0 0 1 19 11c0 5.5-7 10-7 10Z" />
                    </svg>
                  </button>
                </div>

                <p
                  className={`mt-3 text-center text-xs ${
                    isDark ? "text-white/80" : "text-[#5C6066]"
                  }`}
                >
                  Drag card or press ← to pass and → to like
                </p>
              </div>
            </div>
          </article>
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
