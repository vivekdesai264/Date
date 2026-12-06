"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { FlowShellV2 } from "@/components/v2/shell/FlowShellV2";
import { Button } from "@/components/v2/ui/Button";
import { Card } from "@/components/v2/ui/Card";
import { Header } from "@/components/v2/ui/Header";
import { useDiscoveryStatus } from "@/hooks/useDiscoveryStatus";
import { useV2State } from "@/hooks/useV2State";

export function PauseDiscoveryScreen() {
  const router = useRouter();
  const { updateState } = useV2State();
  const { isDiscoveryPaused, pauseDiscovery, resumeDiscovery } =
    useDiscoveryStatus();
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((prev) => (prev === msg ? null : prev));
    }, 3000);
  };

  const handlePause = () => {
    pauseDiscovery();
    updateState((prev) => ({
      ...prev,
      privacy: { ...prev.privacy, discoveryPaused: true },
    }));
    showToast("Discovery paused");
  };

  const handleKeepOn = () => {
    resumeDiscovery();
    updateState((prev) => ({
      ...prev,
      privacy: { ...prev.privacy, discoveryPaused: false },
    }));
    showToast("Discovery is active");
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
              <p>
                Current status:{" "}
                <strong style={{ color: "var(--ink)" }}>
                  {isDiscoveryPaused ? "Paused" : "Active"}
                </strong>
              </p>
            </div>
          </Card>

          {toast && (
            <div
              role="status"
              className="rounded-[12px] border border-[var(--ink)] bg-[var(--ink)] px-4 py-2.5 text-xs font-semibold text-white"
            >
              {toast}
            </div>
          )}
        </div>

        <div className="space-y-[12px]">
          <Button
            variant={isDiscoveryPaused ? "primary" : "sky"}
            onClick={handlePause}
          >
            Pause discovery
          </Button>
          <Button
            variant={!isDiscoveryPaused ? "primary" : "mist"}
            onClick={handleKeepOn}
          >
            Keep discovery on
          </Button>
        </div>
      </div>
    </FlowShellV2>
  );
}
