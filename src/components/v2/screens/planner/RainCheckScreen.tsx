"use client";

import React, { useState } from "react";
import { ChevronRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { FlowShellV2 } from "@/components/v2/shell/FlowShellV2";
import { Button } from "@/components/v2/ui/Button";
import { Card } from "@/components/v2/ui/Card";
import { Header } from "@/components/v2/ui/Header";
import { useV2State } from "@/hooks/useV2State";

const NEW_TIME_OPTIONS = [
  "Sunday · 4:00 PM",
  "Sunday · 6:30 PM",
  "Next Saturday · 5:30 PM",
];

export function RainCheckScreen() {
  const router = useRouter();
  const { state, updateState } = useV2State();

  const [newTime, setNewTime] = useState("Sunday · 4:00 PM");
  const [note, setNote] = useState("");

  const cycleTime = () => {
    const idx = NEW_TIME_OPTIONS.indexOf(newTime);
    setNewTime(NEW_TIME_OPTIONS[(idx + 1) % NEW_TIME_OPTIONS.length]);
  };

  const handleSendChange = () => {
    updateState((prev) => ({
      ...prev,
      planner: {
        ...prev.planner,
        dateTime: newTime,
        status: "shared",
        rainCheckNewTime: newTime,
        rainCheckNote: note,
      },
    }));
    router.push("/chats?view=date-plan");
  };

  return (
    <FlowShellV2>
      <div className="flex flex-1 flex-col justify-between gap-[24px]">
        <div className="space-y-[24px]">
          <Header
            accentBar
            eyebrow="DATE PLANNER"
            title="Need a rain check?"
            subtitle="Suggest a new time for Maya to approve."
            onBack={() => router.push("/chats?view=date-plan")}
          />

          <div className="space-y-[12px]">
            <Card variant="paper" className="space-y-[2px]">
              <p className="text-[1rem] font-semibold leading-[1.5rem]">
                Current plan
              </p>
              <p
                className="text-[0.875rem] leading-[1.25rem]"
                style={{ color: "var(--slate)" }}
              >
                {state.planner.dateTime}
              </p>
            </Card>

            <button
              type="button"
              onClick={cycleTime}
              style={{
                backgroundColor: "var(--white)",
                border: "1px solid var(--sky-border)",
                borderRadius: "var(--radius-card)",
                minHeight: "var(--h-control)",
                color: "var(--ink)",
              }}
              className="box-border flex w-full cursor-pointer items-center justify-between gap-[16px] p-[16px] text-left hover:bg-[var(--mist)]"
            >
              <div className="space-y-[2px]">
                <p className="text-[1rem] font-semibold leading-[1.5rem]">
                  New time
                </p>
                <p
                  className="text-[0.875rem] leading-[1.25rem]"
                  style={{ color: "var(--slate)" }}
                >
                  {newTime}
                </p>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0" />
            </button>

            <label className="block">
              <span className="sr-only">Add a note (optional)</span>
              <textarea
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Add a note (optional)"
                rows={4}
                style={{
                  backgroundColor: "var(--white)",
                  border: "1px solid var(--sky-border)",
                  borderRadius: "var(--radius-card)",
                  color: "var(--ink)",
                  fontFamily: "var(--font-v2)",
                }}
                className="w-full resize-none p-[16px] text-[0.9375rem] leading-[1.5rem] placeholder:text-[var(--muted)] focus:border-[var(--ink)] focus:outline-none"
              />
            </label>
          </div>
        </div>

        <Button variant="sky" onClick={handleSendChange}>
          Send change request
        </Button>
      </div>
    </FlowShellV2>
  );
}
