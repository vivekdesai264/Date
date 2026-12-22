"use client";

import React, { useEffect } from "react";
import { UserX, X } from "lucide-react";

interface UnmatchDialogProps {
  open: boolean;
  partnerName: string;
  onConfirm: () => void;
  onClose: () => void;
}

export function UnmatchDialog({
  open,
  partnerName,
  onConfirm,
  onClose,
}: UnmatchDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="d2-unmatch-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--d2-scrim,var(--scrim))] p-4 backdrop-blur-sm sm:items-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md space-y-4 rounded-[24px] border border-[var(--d2-hairline,var(--line))] bg-[var(--d2-card,var(--white))] p-6 text-[var(--d2-ink,var(--ink))] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--d2-danger-soft,var(--danger-soft))] text-[var(--d2-danger,var(--danger))]">
              <UserX className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--d2-muted,var(--muted))]">
                CONFIRM UNMATCH
              </p>
              <h2 id="d2-unmatch-title" className="text-lg font-bold">
                Unmatch {partnerName}?
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close unmatch dialog"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--d2-muted-fill,var(--sage))] text-[var(--d2-ink,var(--ink))] hover:opacity-85"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-sm leading-relaxed text-[var(--d2-muted,var(--muted))]">
          This removes your conversation with {partnerName} from Chats and
          removes them from your Video Call selector. This persists across
          refreshes.
        </p>

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={onConfirm}
            className="flex min-h-[48px] w-full items-center justify-center rounded-[12px] bg-[var(--d2-danger,var(--danger))] px-4 text-sm font-bold text-[var(--d2-on-dark,var(--white))] hover:opacity-90"
          >
            Unmatch {partnerName}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="v2-btn-secondary w-full"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
