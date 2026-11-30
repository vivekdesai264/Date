"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { FlowShellV2 } from "@/components/v2/shell/FlowShellV2";
import { Button } from "@/components/v2/ui/Button";
import { Card } from "@/components/v2/ui/Card";
import { Header } from "@/components/v2/ui/Header";
import { useV2State } from "@/hooks/useV2State";
import type { ReportCategory } from "@/lib/v2/v2AppState";

const REPORT_OPTIONS: {
  id: ReportCategory;
  subtitle: string;
}[] = [
  {
    id: "Harassment",
    subtitle: "Abusive or threatening behaviour",
  },
  {
    id: "Inappropriate content",
    subtitle: "Unwanted explicit or disturbing material",
  },
  {
    id: "Other",
    subtitle: "A different concern",
  },
];

export function VideoCallReportScreen() {
  const router = useRouter();
  const { state, updateState } = useV2State();

  const [category, setCategory] = useState<ReportCategory>("Harassment");
  const [details, setDetails] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = () => {
    updateState((prev) => ({
      ...prev,
      call: {
        ...prev.call,
        lastReportCategory: category,
        lastReportDetails: details,
        reportSubmitted: true,
      },
    }));
    setSubmitted(true);
  };

  return (
    <FlowShellV2>
      <div className="flex flex-1 flex-col justify-between gap-[24px]">
        <div className="space-y-[24px]">
          <Header
            accentBar
            eyebrow="VIDEO CALL SAFETY"
            title="Report a concern"
            subtitle={`Tell us what happened with ${state.call.matchName}.`}
            onBack={() => router.push("/chats/call/ended")}
          />

          <div
            role="radiogroup"
            aria-label="Safety concern reason"
            className="space-y-[10px]"
          >
            {REPORT_OPTIONS.map((opt) => {
              const selected = category === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setCategory(opt.id)}
                  style={{
                    backgroundColor: selected ? "var(--mist)" : "var(--white)",
                    border: selected
                      ? "1.5px solid var(--ink)"
                      : "1px solid var(--sky-border)",
                    borderRadius: "var(--radius-card)",
                    minHeight: "var(--h-control)",
                    color: "var(--ink)",
                  }}
                  className="box-border flex w-full cursor-pointer items-center justify-between gap-[16px] p-[16px] text-left hover:bg-[var(--mist)]"
                >
                  <div className="space-y-[2px]">
                    <p className="text-[1rem] font-semibold leading-[1.5rem]">
                      {opt.id}
                    </p>
                    <p
                      className="text-[0.875rem] leading-[1.25rem]"
                      style={{ color: "var(--slate)" }}
                    >
                      {opt.subtitle}
                    </p>
                  </div>
                  <span
                    aria-hidden="true"
                    style={{
                      width: 18,
                      height: 18,
                      borderRadius: "50%",
                      border: "1.5px solid var(--ink)",
                      backgroundColor: selected ? "var(--ink)" : "transparent",
                      flexShrink: 0,
                    }}
                  />
                </button>
              );
            })}
          </div>

          <label className="block">
            <span className="sr-only">Add details (optional)</span>
            <textarea
              value={details}
              onChange={(e) => setDetails(e.target.value)}
              placeholder="Add details (optional)"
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

          {submitted && (
            <Card variant="mist" className="space-y-[4px] border-0">
              <p className="text-[1rem] font-semibold leading-[1.5rem]">
                Report submitted
              </p>
              <p
                className="text-[0.875rem] leading-[1.25rem]"
                style={{ color: "var(--slate)" }}
              >
                Our trust team has logged your report ({category}).
              </p>
            </Card>
          )}
        </div>

        {submitted ? (
          <Button variant="sky" onClick={() => router.push("/chats")}>
            Back to chat
          </Button>
        ) : (
          <Button variant="sky" onClick={handleSubmit}>
            Submit report
          </Button>
        )}
      </div>
    </FlowShellV2>
  );
}
