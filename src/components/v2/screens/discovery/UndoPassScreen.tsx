"use client";

import React from "react";
import { RotateCcw } from "lucide-react";
import { useRouter } from "next/navigation";
import { FlowShellV2 } from "@/components/v2/shell/FlowShellV2";
import { Button } from "@/components/v2/ui/Button";
import { Header } from "@/components/v2/ui/Header";
import { useV2State } from "@/hooks/useV2State";
import { V2_DISCOVERY_PROFILES } from "@/lib/v2/v2AppState";

export function UndoPassScreen() {
  const router = useRouter();
  const { state, updateState } = useV2State();

  const lastProfile =
    V2_DISCOVERY_PROFILES.find((p) => p.id === state.discovery.lastPassedId) ??
    V2_DISCOVERY_PROFILES[0];

  const handleUndoPass = () => {
    updateState((prev) => ({
      ...prev,
      discovery: {
        ...prev.discovery,
        passedIds: prev.discovery.passedIds.filter(
          (id) => id !== lastProfile.id
        ),
        lastPassedId: null,
        showEndState: false,
      },
    }));
    router.push("/explore");
  };

  return (
    <FlowShellV2>
      <div className="flex flex-1 flex-col justify-between gap-[24px]">
        <div className="space-y-[24px]">
          <Header
            accentBar
            eyebrow="DISCOVERY"
            title="Passed too fast?"
            subtitle="You can bring the last profile back."
            onBack={() => router.push("/explore")}
          />

          <div
            style={{
              backgroundColor: "rgba(238, 120, 164, 0.25)",
              border: "1px solid var(--ink)",
              borderRadius: "var(--radius-card)",
              color: "var(--ink)",
            }}
            className="space-y-2 p-[20px]"
          >
            <div className="flex items-center justify-between gap-4">
              <span
                className="text-[0.75rem] font-semibold uppercase leading-[1rem] tracking-[0.06em]"
                style={{ color: "var(--slate)" }}
              >
                LAST PROFILE
              </span>
              <RotateCcw
                className="h-4 w-4 shrink-0"
                style={{ color: "var(--ink)" }}
              />
            </div>

            <p className="text-[1.5rem] font-semibold leading-[1.875rem] tracking-[-0.01em]">
              Back to {lastProfile.name}?
            </p>
            <p
              className="text-[0.875rem] font-normal leading-[1.25rem]"
              style={{ color: "var(--slate)" }}
            >
              {lastProfile.age} · {lastProfile.distanceLabel} ·{" "}
              {lastProfile.verifiedLabel}
            </p>
          </div>
        </div>

        <div className="space-y-[12px]">
          <Button variant="sky" onClick={handleUndoPass}>
            Undo pass
          </Button>
          <Button variant="mist" onClick={() => router.push("/explore")}>
            Keep exploring
          </Button>
        </div>
      </div>
    </FlowShellV2>
  );
}
