"use client";

import React, { useState } from "react";
import { Heart, MessageCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { AppShellV2 } from "@/components/v2/shell/AppShellV2";
import { Button } from "@/components/v2/ui/Button";
import { Card } from "@/components/v2/ui/Card";
import { Header } from "@/components/v2/ui/Header";
import { useV2State } from "@/hooks/useV2State";
import { V2_DISCOVERY_PROFILES } from "@/lib/v2/v2AppState";

export function LikesV2Screen() {
  const router = useRouter();
  const { state, updateState } = useV2State();
  const [tab, setTab] = useState<"received" | "sent">("received");

  const receivedProfiles = V2_DISCOVERY_PROFILES.filter((p) =>
    state.likes.receivedIds.includes(p.id)
  );
  const sentProfiles = V2_DISCOVERY_PROFILES.filter((p) =>
    state.likes.sentIds.includes(p.id)
  );

  const list = tab === "received" ? receivedProfiles : sentProfiles;

  const handleMatchBack = (profileId: string) => {
    updateState((prev) => ({
      ...prev,
      discovery: {
        ...prev.discovery,
        likedIds: prev.discovery.likedIds.includes(profileId)
          ? prev.discovery.likedIds
          : [...prev.discovery.likedIds, profileId],
        matchedProfileId: profileId,
      },
      likes: {
        ...prev.likes,
        sentIds: prev.likes.sentIds.includes(profileId)
          ? prev.likes.sentIds
          : [...prev.likes.sentIds, profileId],
      },
    }));
    router.push("/match");
  };

  return (
    <AppShellV2 activeTab="likes">
      <div className="flex flex-1 flex-col gap-[24px]">
        <Header
          hideBackSlot
          accentBar
          eyebrow="LIKES"
          title="Someone noticed you."
          subtitle={`${receivedProfiles.length} people saved your profile.`}
        />

        <div className="flex gap-[8px]">
          <button
            type="button"
            onClick={() => setTab("received")}
            aria-pressed={tab === "received"}
            style={{
              backgroundColor:
                tab === "received" ? "var(--mist)" : "var(--white)",
              border:
                tab === "received"
                  ? "1.5px solid var(--ink)"
                  : "1px solid var(--sky-border)",
              borderRadius: "9999px",
              minHeight: "var(--touch-min)",
              color: "var(--ink)",
            }}
            className="cursor-pointer px-5 text-[0.875rem] font-semibold"
          >
            Liked you ({receivedProfiles.length})
          </button>

          <button
            type="button"
            onClick={() => setTab("sent")}
            aria-pressed={tab === "sent"}
            style={{
              backgroundColor: tab === "sent" ? "var(--mist)" : "var(--white)",
              border:
                tab === "sent"
                  ? "1.5px solid var(--ink)"
                  : "1px solid var(--sky-border)",
              borderRadius: "9999px",
              minHeight: "var(--touch-min)",
              color: "var(--ink)",
            }}
            className="cursor-pointer px-5 text-[0.875rem] font-semibold"
          >
            Sent ({sentProfiles.length})
          </button>
        </div>

        <div className="space-y-[12px]">
          {list.map((person) => {
            const isMutual =
              state.likes.receivedIds.includes(person.id) &&
              state.likes.sentIds.includes(person.id);

            return (
              <Card key={person.id} variant="paper" className="space-y-[14px]">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div
                      style={{
                        backgroundColor: "var(--pink)",
                        color: "var(--ink)",
                      }}
                      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-[1.125rem] font-semibold"
                    >
                      {person.initial}
                    </div>
                    <div>
                      <p className="text-[1rem] font-semibold leading-[1.5rem]">
                        {person.name}, {person.age}
                      </p>
                      <p
                        className="text-[0.875rem] leading-[1.25rem]"
                        style={{ color: "var(--slate)" }}
                      >
                        {person.distanceLabel} · {person.sharedInterest}
                      </p>
                    </div>
                  </div>
                </div>

                {isMutual ? (
                  <Button
                    variant="sky"
                    onClick={() => router.push(`/chats?profile=${person.id}`)}
                  >
                    <MessageCircle className="h-4 w-4" />
                    <span>Open chat</span>
                  </Button>
                ) : tab === "received" ? (
                  <Button
                    variant="sky"
                    onClick={() => handleMatchBack(person.id)}
                  >
                    <Heart className="h-4 w-4" />
                    <span>Like back</span>
                  </Button>
                ) : (
                  <Button variant="mist" onClick={() => router.push("/explore")}>
                    Keep exploring
                  </Button>
                )}
              </Card>
            );
          })}
        </div>
      </div>
    </AppShellV2>
  );
}
