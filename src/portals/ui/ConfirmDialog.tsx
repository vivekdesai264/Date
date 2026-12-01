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
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1C2134]/60 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-sm space-y-4 rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-white)] p-6">
        <div>
          <h3 className="text-lg font-bold text-[var(--p-ink)]">{title}</h3>
          <p className="mt-1 text-sm text-[var(--p-slate)]">{body}</p>
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[48px] rounded-[8px] border border-[var(--p-sky-border)] bg-[var(--p-paper)] px-4 text-sm font-semibold text-[var(--p-ink)]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-[48px] rounded-[8px] bg-[var(--p-ink)] px-4 text-sm font-semibold text-[var(--p-white)]"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
