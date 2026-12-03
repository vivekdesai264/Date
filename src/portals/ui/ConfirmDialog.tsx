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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-sm space-y-4 rounded-[24px] border border-[var(--line)] bg-[var(--white)] p-6">
        <div>
          <h3 className="text-lg font-bold text-[var(--ink)]">{title}</h3>
          <p className="mt-1 text-sm text-[var(--muted)]">{body}</p>
        </div>
        <div className="flex justify-end gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="min-h-[48px] rounded-[12px] border border-[var(--line)] bg-[var(--white)] px-4 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--sage)]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="min-h-[48px] rounded-[12px] bg-[var(--lime)] px-4 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--lime-hover)]"
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
