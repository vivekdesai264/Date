"use client";

import React, { useEffect, useRef, useState } from "react";
import { Check, Flag, X } from "lucide-react";
import {
  addSafetyReportV2,
  type SafetyReportReasonV2,
} from "@/lib/v2/date2V2State";

const REPORT_REASONS: readonly {
  value: SafetyReportReasonV2;
  description: string;
}[] = [
  {
    value: "Harassment",
    description: "Abusive, threatening, or unwanted persistent messages.",
  },
  {
    value: "Inappropriate content",
    description: "Explicit, disturbing, or non-consensual photos or text.",
  },
  {
    value: "Spam or scam",
    description: "Requests for money, links, or promotional spam.",
  },
  {
    value: "Fake profile",
    description: "Impersonation or misleading identity details.",
  },
  {
    value: "Safety concern",
    description: "Offline or in-person safety concern.",
  },
  {
    value: "Other",
    description: "Another issue you want to record.",
  },
];

interface ReportDialogProps {
  open: boolean;
  partnerId: string;
  partnerName: string;
  conversationId: string;
  onClose: () => void;
}

export function ReportDialog({
  open,
  partnerId,
  partnerName,
  conversationId,
  onClose,
}: ReportDialogProps) {
  const [reason, setReason] = useState<SafetyReportReasonV2>("Harassment");
  const [details, setDetails] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const reportIdRef = useRef<string>("");

  useEffect(() => {
    if (!open) return;
    reportIdRef.current = `rep-${Date.now()}-${Math.random()
      .toString(36)
      .slice(2, 7)}`;
    setReason("Harassment");
    setDetails("");
    setSubmitted(false);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (submitted) return;
    addSafetyReportV2({
      id: reportIdRef.current || `rep-${Date.now()}`,
      partnerId,
      partnerName,
      conversationId,
      category: reason,
      details: details.trim(),
      createdAt: new Date().toISOString(),
    });
    setSubmitted(true);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="d2-report-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--d2-scrim,var(--scrim))] p-4 backdrop-blur-sm sm:items-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-[24px] border border-[var(--d2-hairline,var(--line))] bg-[var(--d2-card,var(--white))] p-6 text-[var(--d2-ink,var(--ink))] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--d2-danger-soft,var(--danger-soft))] text-[var(--d2-danger,var(--danger))]">
              <Flag className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--d2-muted,var(--muted))]">
                SAFETY REPORT
              </p>
              <h2 id="d2-report-title" className="text-lg font-bold">
                {submitted ? "Report saved" : `Report ${partnerName}`}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close report dialog"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--d2-muted-fill,var(--sage))] text-[var(--d2-ink,var(--ink))] hover:opacity-85"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {submitted ? (
          <div className="mt-5 space-y-4">
            <div className="flex items-start gap-3 rounded-[14px] bg-[var(--d2-pale-lime,var(--lime-soft))] p-4 text-xs leading-relaxed text-[var(--d2-pale-lime-ink,var(--ink))]">
              <Check className="mt-0.5 h-4 w-4 shrink-0 text-[var(--d2-blue,var(--blue))]" />
              <div>
                <p className="font-semibold">
                  Your report about {partnerName} was saved on this device.
                </p>
                <p className="mt-1 text-[var(--d2-pale-lime-muted,var(--muted))]">
                  Demo mode: no report is sent to a remote moderation server.
                  You can also block or unmatch from Chat Options.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="v2-btn-primary w-full"
            >
              Done
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div className="space-y-2" role="radiogroup" aria-label="Report reason">
              {REPORT_REASONS.map((item) => {
                const selected = reason === item.value;
                return (
                  <button
                    key={item.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setReason(item.value)}
                    className={`flex min-h-[54px] w-full items-center justify-between gap-3 rounded-[12px] border px-3.5 py-2.5 text-left transition-colors ${
                      selected
                        ? "border-[var(--d2-ink,var(--ink))] bg-[var(--d2-pale-lime,var(--lime-soft))] text-[var(--d2-pale-lime-ink,var(--ink))]"
                        : "border-[var(--d2-hairline,var(--line))] bg-[var(--d2-card,var(--white))] hover:bg-[var(--d2-muted-fill,var(--sage))]"
                    }`}
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-bold">{item.value}</p>
                      <p className="mt-0.5 text-[11px] text-[var(--d2-muted,var(--muted))]">
                        {item.description}
                      </p>
                    </div>
                    <span
                      className={`h-4 w-4 shrink-0 rounded-full border-2 ${
                        selected
                          ? "border-[var(--d2-blue,var(--blue))] bg-[var(--d2-blue,var(--blue))]"
                          : "border-[var(--d2-muted,var(--muted))]"
                      }`}
                    />
                  </button>
                );
              })}
            </div>

            <div>
              <label
                htmlFor="d2-report-details"
                className="mb-1 block text-xs font-semibold text-[var(--d2-ink,var(--ink))]"
              >
                Details (optional)
              </label>
              <textarea
                id="d2-report-details"
                rows={3}
                maxLength={500}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder="Describe what happened..."
                className="date2-input-base min-h-[84px] resize-y"
              />
            </div>

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="v2-btn-secondary flex-1"
              >
                Cancel
              </button>
              <button type="submit" className="v2-btn-primary flex-1">
                Save report
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
