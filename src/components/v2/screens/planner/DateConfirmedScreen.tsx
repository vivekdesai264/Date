"use client";

import React from "react";
import { Check } from "lucide-react";
import { useRouter } from "next/navigation";
import { FlowShellV2 } from "@/components/v2/shell/FlowShellV2";
import { Button } from "@/components/v2/ui/Button";
import { Card } from "@/components/v2/ui/Card";
import { Header } from "@/components/v2/ui/Header";
import { useV2State } from "@/hooks/useV2State";

export function DateConfirmedScreen() {
  const router = useRouter();
  const { state } = useV2State();

  const neighborhoodShort =
    state.planner.neighborhood.split(",")[0] ?? state.planner.neighborhood;

  return (
    <FlowShellV2>
      <div className="flex flex-1 flex-col justify-between gap-[24px]">
        <div className="space-y-[24px]">
          <Header
            accentBar
            eyebrow="DATE PLANNER"
            title="It’s a date."
            subtitle="You and Maya both accepted the plan."
            onBack={() => router.push("/chats?view=date-plan")}
          />

          <div
            style={{
              backgroundColor: "var(--lime-soft)",
              border: "1px solid var(--ink)",
              borderRadius: "var(--radius-card)",
              color: "var(--ink)",
            }}
            className="space-y-2 p-[20px]"
          >
            <div className="flex items-center justify-between gap-4">
              <span className="text-[0.75rem] font-semibold uppercase leading-[1rem] tracking-[0.06em]">
                {state.planner.dateTime.toUpperCase()}
              </span>
              <Check className="h-4 w-4 shrink-0" strokeWidth={2.5} />
            </div>

            <p className="text-[1.5rem] font-semibold leading-[1.875rem] tracking-[-0.01em]">
              {state.planner.title}.
            </p>
            <p
              className="text-[0.875rem] leading-[1.25rem]"
              style={{ color: "var(--ink)" }}
            >
              {neighborhoodShort} · {state.planner.estimatedEach} estimated per
              person
            </p>
          </div>

          <div className="space-y-[12px]">
            {state.planner.stops.map((stop, idx) => (
              <Card
                key={stop.id}
                variant="paper"
                className="flex items-center justify-between gap-[16px]"
              >
                <div className="min-w-0 space-y-[2px]">
                  <p className="text-[1rem] font-semibold leading-[1.5rem]">
                    {stop.timeTitle}
                  </p>
                  <p
                    className="text-[0.875rem] leading-[1.25rem]"
                    style={{ color: "var(--slate)" }}
                  >
                    {stop.confirmedSubtitle}
                  </p>
                </div>
                <span className="shrink-0 text-[1rem] font-semibold leading-[1.5rem]">
                  {idx + 1}
                </span>
              </Card>
            ))}
          </div>
        </div>

        <div className="space-y-[12px]">
          <Button variant="sky" onClick={() => router.push("/chats")}>
            Back to chat
          </Button>
          <Button
            variant="mist"
            onClick={() => router.push("/date-planner/rain-check")}
          >
            Need a rain check?
          </Button>
        </div>
      </div>
    </FlowShellV2>
  );
}
