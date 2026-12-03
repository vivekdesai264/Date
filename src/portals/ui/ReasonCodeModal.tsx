"use client";

import React, { useState } from "react";

interface ReasonCodeModalProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  reasonOptions: readonly { code: string; label: string }[];
  onCancel: () => void;
  onConfirm: (reasonCode: string, note: string) => void;
}

export function ReasonCodeModal({
  open,
  title,
  description,
  confirmLabel,
  reasonOptions,
  onCancel,
  onConfirm,
}: ReasonCodeModalProps) {
  const [reasonCode, setReasonCode] = useState("");
  const [note, setNote] = useState("");

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--a-scrim)] p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-md space-y-4 rounded-[20px] border border-[var(--a-line)] bg-[var(--a-surface)] p-6 shadow-[var(--a-shadow)]">
        <div className="rounded-[12px] bg-[var(--a-tint)] px-4 py-3">
          <h3 className="text-lg font-semibold text-[var(--a-ink)]">{title}</h3>
          <p className="mt-1 text-sm text-[var(--a-text-2)]">{description}</p>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="portal-reason-select"
            className="block text-sm font-semibold text-[var(--a-ink)]"
          >
            Mandatory Reason Code
          </label>
          <select
            id="portal-reason-select"
            value={reasonCode}
            onChange={(e) => setReasonCode(e.target.value)}
            className="min-h-[48px] w-full rounded-[8px] border border-[var(--a-line)] bg-[var(--a-tint-2)] px-3 text-sm text-[var(--a-text)]"
          >
            <option value="">Select a reason code...</option>
            {reasonOptions.map((opt) => (
              <option key={opt.code} value={opt.code}>
                {opt.label} ({opt.code})
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1">
          <label
            htmlFor="portal-reason-note"
            className="block text-sm font-semibold text-[var(--a-ink)]"
          >
            Reviewer Note (optional)
          </label>
          <textarea
            id="portal-reason-note"
            rows={2}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Record context for the append-only audit log..."
            className="w-full rounded-[8px] border border-[var(--a-line)] bg-[var(--a-tint-2)] p-3 text-sm text-[var(--a-text)] placeholder:text-[var(--a-text-2)]"
          />
        </div>

        <div className="flex flex-wrap justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={() => {
              setReasonCode("");
              setNote("");
              onCancel();
            }}
            className="min-h-[48px] rounded-[8px] border border-[var(--a-line)] bg-[var(--a-surface)] px-4 text-sm font-semibold text-[var(--a-ink)] hover:bg-[var(--a-tint-2)]"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!reasonCode}
            onClick={() => {
              const selected = reasonCode;
              const cleanNote = note.trim();
              setReasonCode("");
              setNote("");
              onConfirm(selected, cleanNote);
            }}
            className="min-h-[48px] rounded-[8px] bg-[var(--a-ink)] px-4 text-sm font-semibold text-[var(--a-on-ink)] hover:bg-[var(--a-ink-hover)] disabled:cursor-not-allowed disabled:bg-[var(--a-tint)] disabled:text-[var(--a-text-2)]"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
