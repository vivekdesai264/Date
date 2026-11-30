"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { FlowShellV2 } from "@/components/v2/shell/FlowShellV2";
import { Button } from "@/components/v2/ui/Button";
import { Card } from "@/components/v2/ui/Card";
import { Header } from "@/components/v2/ui/Header";
import { useV2State } from "@/hooks/useV2State";
import { V2_DISCOVERY_PROFILES } from "@/lib/v2/v2AppState";

interface MatchClickedScreenProps {
  matchName?: string;
  userInitial?: string;
  matchInitial?: string;
}

export function MatchClickedScreen({
  matchName,
  userInitial,
  matchInitial,
}: MatchClickedScreenProps) {
  const router = useRouter();
  const { state } = useV2State();

  const matchedProfile =
    V2_DISCOVERY_PROFILES.find(
      (p) => p.id === state.discovery.matchedProfileId
    ) ?? V2_DISCOVERY_PROFILES[0];

  const resolvedMatchName = matchName ?? matchedProfile.name;
  const resolvedUserInitial = userInitial ?? state.profile.initial;
  const resolvedMatchInitial = matchInitial ?? matchedProfile.initial;

  return (
    <FlowShellV2>
      <div className="flex flex-1 flex-col justify-between gap-[24px]">
        <Header
          accentBar
          eyebrow="DISCOVERY"
          title="You two clicked."
          subtitle={`You and ${resolvedMatchName} liked each other.`}
          onBack={() => router.push("/explore")}
        />

        <div className="space-y-[16px]">
          <div
            style={{
              backgroundColor: "var(--mist)",
              borderRadius: "var(--radius-card)",
            }}
            className="relative flex min-h-[200px] w-full items-center justify-center overflow-hidden px-6 py-8"
          >
            {/* Top-left 4-point sparkle */}
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="absolute left-8 top-6 h-5 w-5"
              fill="var(--accent-purple)"
            >
              <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z" />
            </svg>

            {/* Overlapping match circles */}
            <div className="flex items-center justify-center">
              <div
                style={{
                  backgroundColor: "var(--avatar-pink)",
                  color: "var(--ink)",
                }}
                className="flex h-28 w-28 shrink-0 items-center justify-center rounded-full text-[2.25rem] font-semibold leading-none"
              >
                {resolvedUserInitial}
              </div>
              <div
                style={{
                  backgroundColor: "var(--white)",
                  color: "var(--accent-purple)",
                }}
                className="-ml-5 flex h-28 w-28 shrink-0 items-center justify-center rounded-full text-[2.25rem] font-semibold leading-none"
              >
                {resolvedMatchInitial}
              </div>
            </div>

            {/* Bottom-right 4-point sparkle */}
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="absolute bottom-6 right-8 h-5 w-5"
              fill="var(--accent-purple)"
            >
              <path d="M12 2L14.5 9.5L22 12L14.5 14.5L12 22L9.5 14.5L2 12L9.5 9.5L12 2Z" />
            </svg>
          </div>

          <Card variant="mist" className="space-y-[4px] border-0">
            <p className="text-[1rem] font-semibold leading-[1.5rem]">
              You both like {matchedProfile.sharedInterest}
            </p>
            <p
              className="text-[0.875rem] font-normal leading-[1.25rem]"
              style={{ color: "var(--slate)" }}
            >
              “Found any good live gigs lately?”
            </p>
          </Card>
        </div>

        <div className="space-y-[12px]">
          <Button variant="sky" onClick={() => router.push("/match/opener")}>
            Start chat
          </Button>
          <Button variant="mist" onClick={() => router.push("/explore")}>
            Keep exploring
          </Button>
        </div>
      </div>
    </FlowShellV2>
  );
}
