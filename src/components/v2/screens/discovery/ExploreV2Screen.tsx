"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { Heart, RotateCcw, SlidersHorizontal, Sparkles } from "lucide-react";
import { useRouter } from "next/navigation";
import { AppShellV2 } from "@/components/v2/shell/AppShellV2";
import { Button } from "@/components/v2/ui/Button";
import { Card } from "@/components/v2/ui/Card";
import { Header } from "@/components/v2/ui/Header";
import { useV2State } from "@/hooks/useV2State";
import { V2_DISCOVERY_PROFILES } from "@/lib/v2/v2AppState";

export function ExploreV2Screen() {
  const router = useRouter();
  const { state, updateState } = useV2State();
  const [dragStartX, setDragStartX] = React.useState<number | null>(null);
  const [dragOffsetX, setDragOffsetX] = React.useState(0);

  const availableProfiles = V2_DISCOVERY_PROFILES.filter(
    (p) =>
      p.distanceKm <= state.filters.distanceKm &&
      p.age >= state.filters.ageMin &&
      p.age <= state.filters.ageMax &&
      !state.discovery.likedIds.includes(p.id) &&
      !state.discovery.passedIds.includes(p.id)
  );

  const isEmpty =
    state.discovery.showEndState ||
    state.privacy.discoveryPaused ||
    availableProfiles.length === 0;

  const activeProfile = !isEmpty
    ? availableProfiles[
        state.discovery.activeProfileIndex % availableProfiles.length
      ] ?? availableProfiles[0]
    : null;

  const handlePass = () => {
    if (!activeProfile) return;
    const isLast = availableProfiles.length <= 1;
    updateState((prev) => ({
      ...prev,
      discovery: {
        ...prev.discovery,
        passedIds: [...prev.discovery.passedIds, activeProfile.id],
        lastPassedId: activeProfile.id,
        showEndState: isLast,
      },
    }));
  };

  const handleLike = () => {
    if (!activeProfile) return;
    updateState((prev) => ({
      ...prev,
      discovery: {
        ...prev.discovery,
        likedIds: [...prev.discovery.likedIds, activeProfile.id],
        matchedProfileId: activeProfile.id,
      },
      likes: {
        ...prev.likes,
        sentIds: prev.likes.sentIds.includes(activeProfile.id)
          ? prev.likes.sentIds
          : [...prev.likes.sentIds, activeProfile.id],
      },
    }));
    router.push("/match");
  };

  // Arrow-key navigation for desktop accessibility (ArrowLeft = Pass, ArrowRight = Like)
  useEffect(() => {
    if (!activeProfile) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        handlePass();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        handleLike();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  if (isEmpty) {
    // Exact PDF Page 22 ("That's everyone nearby.")
    return (
      <AppShellV2 activeTab="explore">
        <div className="flex flex-1 flex-col justify-between gap-[24px]">
          <div className="space-y-[24px]">
            <Header
              hideBackSlot
              accentBar
              eyebrow="DISCOVERY"
              title="That’s everyone nearby."
              subtitle={
                state.privacy.discoveryPaused
                  ? "Your profile is currently paused in discovery."
                  : "Check back for new people near you."
              }
            />

            <div className="space-y-[24px] py-[16px]">
              <div
                className="mx-auto flex h-[64px] w-[64px] items-center justify-center rounded-full"
                style={{
                  backgroundColor: "var(--mist)",
                  color: "var(--ink)",
                }}
              >
                <Heart className="h-7 w-7" strokeWidth={2} />
              </div>

              <Card variant="mist" className="space-y-[6px] border-0">
                <p className="text-[1rem] font-semibold leading-[1.5rem]">
                  Want to see more people?
                </p>
                <p
                  className="text-[0.875rem] font-normal leading-[1.25rem]"
                  style={{ color: "var(--slate)" }}
                >
                  You can update your distance and discovery preferences at any
                  time.
                </p>
              </Card>
            </div>
          </div>

          <div className="space-y-[12px]">
            <Button
              variant="sky"
              onClick={() => router.push("/profile/preferences")}
            >
              Discovery preferences
            </Button>

            {state.discovery.lastPassedId && (
              <Button
                variant="mist"
                onClick={() => router.push("/explore/undo")}
              >
                Undo last pass
              </Button>
            )}

            <Button
              variant="secondary"
              onClick={() =>
                updateState((prev) => ({
                  ...prev,
                  privacy: { ...prev.privacy, discoveryPaused: false },
                  discovery: {
                    ...prev.discovery,
                    passedIds: [],
                    likedIds: [],
                    showEndState: false,
                  },
                }))
              }
            >
              Refresh nearby profiles
            </Button>
          </div>
        </div>
      </AppShellV2>
    );
  }

  // Active discovery profile view
  return (
    <AppShellV2 activeTab="explore">
      <div className="flex flex-1 flex-col justify-between gap-[24px]">
        <div className="space-y-[20px]">
          <div className="flex items-start justify-between gap-4">
            <Header
              hideBackSlot
              accentBar
              eyebrow="DISCOVERY"
              title="Find your kind."
              subtitle={`Within ${state.filters.distanceKm} km · ${state.filters.intention}`}
            />
          </div>

          {/* Quick action bar for Filters & Undo Pass */}
          <div className="flex flex-wrap items-center gap-[8px]">
            <Link
              href="/profile/preferences"
              style={{
                minHeight: "var(--touch-min)",
                backgroundColor: "var(--white)",
                border: "1px solid var(--sky-border)",
                borderRadius: "var(--radius-control)",
                color: "var(--ink)",
              }}
              className="inline-flex items-center gap-2 px-4 text-[0.875rem] font-semibold transition-colors hover:bg-[var(--mist)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
            >
              <SlidersHorizontal className="h-4 w-4" />
              <span>Filters</span>
            </Link>

            {state.discovery.lastPassedId && (
              <Link
                href="/explore/undo"
                style={{
                  minHeight: "var(--touch-min)",
                  backgroundColor: "var(--mist)",
                  border: "1px solid var(--sky-border)",
                  borderRadius: "var(--radius-control)",
                  color: "var(--ink)",
                }}
                className="inline-flex items-center gap-2 px-4 text-[0.875rem] font-semibold transition-opacity hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Undo pass</span>
              </Link>
            )}
          </div>

          {/* Active Profile Card (supports pointer drag + ArrowLeft/ArrowRight) */}
          {activeProfile && (
            <div
              className="space-y-[16px] select-none touch-pan-y transition-transform duration-150"
              style={{
                transform: `translateX(${dragOffsetX}px) rotate(${dragOffsetX * 0.025}deg)`,
                cursor: dragStartX !== null ? "grabbing" : "grab",
              }}
              onPointerDown={(e) => {
                setDragStartX(e.clientX);
                setDragOffsetX(0);
              }}
              onPointerMove={(e) => {
                if (dragStartX === null) return;
                setDragOffsetX(e.clientX - dragStartX);
              }}
              onPointerUp={() => {
                if (dragStartX === null) return;
                if (dragOffsetX > 75) {
                  handleLike();
                } else if (dragOffsetX < -75) {
                  handlePass();
                }
                setDragStartX(null);
                setDragOffsetX(0);
              }}
              onPointerCancel={() => {
                setDragStartX(null);
                setDragOffsetX(0);
              }}
            >
              <div
                style={{
                  backgroundColor: "var(--role-match)",
                  border: "1px solid var(--ink)",
                  borderRadius: "var(--radius-card)",
                  color: "var(--ink)",
                }}
                className="space-y-4 p-[20px]"
              >
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div
                      style={{
                        backgroundColor: "var(--white)",
                        color: "var(--ink)",
                      }}
                      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-[1.25rem] font-semibold"
                    >
                      {activeProfile.initial}
                    </div>
                    <div>
                      <p className="text-[1.5rem] font-semibold leading-[1.875rem] tracking-[-0.01em]">
                        {activeProfile.name}, {activeProfile.age}
                      </p>
                      <p
                        className="text-[0.875rem] leading-[1.25rem]"
                        style={{ color: "var(--ink)" }}
                      >
                        {activeProfile.distanceLabel} · {activeProfile.verifiedLabel}
                      </p>
                    </div>
                  </div>
                  <Sparkles className="h-5 w-5 shrink-0" style={{ color: "var(--ink)" }} />
                </div>

                <p className="text-[1rem] leading-[1.5rem]">
                  {activeProfile.bio}
                </p>

                <div className="flex flex-wrap gap-2">
                  {activeProfile.sharedDetails.map((tag) => (
                    <span
                      key={tag}
                      style={{
                        backgroundColor: "var(--white)",
                        color: "var(--ink)",
                        borderRadius: "var(--radius-control)",
                      }}
                      className="px-3 py-1.5 text-[0.8125rem] font-semibold leading-[1rem]"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <Card variant="paper" className="space-y-[6px]">
                <p
                  className="text-[0.75rem] font-semibold uppercase leading-[1rem] tracking-[0.06em]"
                  style={{ color: "var(--slate)" }}
                >
                  {activeProfile.promptQuestion}
                </p>
                <p className="text-[1rem] font-semibold leading-[1.5rem]">
                  {activeProfile.promptAnswer}
                </p>
              </Card>
            </div>
          )}
        </div>

        {/* Pass / Like CTAs */}
        <div className="grid grid-cols-1 gap-[12px] sm:grid-cols-2">
          <Button variant="mist" onClick={handlePass}>
            Pass
          </Button>
          <Button variant="sky" onClick={handleLike}>
            Like {activeProfile?.name}
          </Button>
        </div>
      </div>
    </AppShellV2>
  );
}
