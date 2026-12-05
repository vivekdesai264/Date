"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { FlowShellV2 } from "@/components/v2/shell/FlowShellV2";
import { Button } from "@/components/v2/ui/Button";
import { Card } from "@/components/v2/ui/Card";
import { Header } from "@/components/v2/ui/Header";
import { useV2State } from "@/hooks/useV2State";

export function PauseDiscoveryScreen() {
  const router = useRouter();
  const { updateState } = useV2State();

  const handlePause = () => {
    updateState((prev) => ({
      ...prev,
      privacy: { ...prev.privacy, discoveryPaused: true },
    }));
    router.push("/profile/settings");
  };

  const handleKeepOn = () => {
    updateState((prev) => ({
      ...prev,
      privacy: { ...prev.privacy, discoveryPaused: false },
    }));
    router.push("/profile/settings");
  };

  return (
    <FlowShellV2>
      <div className="flex flex-1 flex-col justify-between gap-[24px]">
        <div className="space-y-[24px]">
          <Header
            accentBar
            eyebrow="PRIVACY SETTINGS"
            title="Take a breather."
            subtitle="Pause your profile in discovery."
            onBack={() => router.push("/profile/settings")}
          />

          <Card variant="mist" className="space-y-[8px] border-0">
            <p className="text-[1rem] font-semibold leading-[1.5rem]">
              While you’re paused
            </p>
            <div
              className="space-y-[4px] text-[0.875rem] leading-[1.375rem]"
              style={{ color: "var(--slate)" }}
            >
              <p>New people won’t see your profile.</p>
              <p>You can still chat with existing matches.</p>
              <p>Resume discovery in Settings any time.</p>
            </div>
          </Card>
        </div>

        <div className="space-y-[12px]">
          <Button variant="sky" onClick={handlePause}>
            Pause discovery
          </Button>
          <Button variant="mist" onClick={handleKeepOn}>
            Keep discovery on
          </Button>
        </div>
      </div>
    </FlowShellV2>
  );
}
