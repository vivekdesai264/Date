"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { FlowShellV2 } from "@/components/v2/shell/FlowShellV2";
import { Button } from "@/components/v2/ui/Button";
import { Card } from "@/components/v2/ui/Card";
import { Header } from "@/components/v2/ui/Header";
import { useV2State } from "@/hooks/useV2State";

export function DatePlanDetailScreen() {
  const router = useRouter();
  const { state, updateState } = useV2State();

  const neighborhoodShort =
    state.planner.neighborhood.split(",")[0] ?? state.planner.neighborhood;

  const handleShare = () => {
    updateState((prev) => ({
      ...prev,
      planner: {
        ...prev.planner,
        status: "shared",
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
            title={state.planner.title}
            subtitle={`${state.planner.dateTime} · ${neighborhoodShort}`}
            onBack={() => router.push("/date-planner/new")}
          />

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
                    className="text-[0.875rem] font-normal leading-[1.25rem]"
                    style={{ color: "var(--slate)" }}
                  >
                    {stop.details}
                  </p>
                </div>
                <span
                  className="shrink-0 text-[1rem] font-semibold leading-[1.5rem]"
                  style={{ color: "var(--ink)" }}
                >
                  {idx + 1}
                </span>
              </Card>
            ))}

            <Card variant="mist" className="space-y-[4px] border-0">
              <p className="text-[1rem] font-semibold leading-[1.5rem]">
                Estimated {state.planner.estimatedEach} each
              </p>
              <p
                className="text-[0.875rem] font-normal leading-[1.25rem]"
                style={{ color: "var(--slate)" }}
              >
                Confirm venue hours and prices before you head out.
              </p>
            </Card>
          </div>
        </div>

        <div className="space-y-[12px]">
          <Button variant="sky" onClick={handleShare}>
            Share plan with Maya
          </Button>
          <Button
            variant="mist"
            onClick={() => router.push("/date-planner/refine")}
          >
            Refine plan
          </Button>
        </div>
      </div>
    </FlowShellV2>
  );
}
