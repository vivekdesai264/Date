"use client";

import React from "react";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  onCancel,
  onConfirm,
}: ConfirmDialogProps) {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--a-scrim)] p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-sm space-y-4 rounded-[20px] border border-[var(--a-line)] bg-[var(--a-surface)] p-6 shadow-[var(--a-shadow)]">
        <div className="rounded-[12px] bg-[var(--a-tint)] px-3.5 py-2.5">
          <h3 className="text-lg font-semibold text-[var(--a-ink)]">{title}</h3>
          <p className="mt-1 text-sm text-[var(--a-text-2)]">{body}</p>
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[48px] rounded-[8px] border border-[var(--a-line)] bg-[var(--a-surface)] px-4 text-sm font-semibold text-[var(--a-ink)] hover:bg-[var(--a-tint-2)]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-[48px] rounded-[8px] bg-[var(--a-ink)] px-4 text-sm font-semibold text-[var(--a-on-ink)] hover:bg-[var(--a-ink-hover)]"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
