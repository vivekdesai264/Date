"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, PhoneCall, ShieldAlert, X } from "lucide-react";

interface SosOverlayProps {
  open: boolean;
  partnerName?: string;
  contextLabel?: string;
  onClose: () => void;
}

export function SosOverlay({
  open,
  partnerName,
  contextLabel,
  onClose,
}: SosOverlayProps) {
  const [confirmed, setConfirmed] = useState(false);

  useEffect(() => {
    if (!open) {
      setConfirmed(false);
      return;
    }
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
      aria-labelledby="d2-sos-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--d2-scrim,var(--scrim))] p-4 backdrop-blur-sm sm:items-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md space-y-4 rounded-[24px] border border-[var(--d2-hairline,var(--line))] bg-[var(--d2-card,var(--white))] p-6 text-[var(--d2-ink,var(--ink))] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[var(--d2-danger-soft,var(--danger-soft))] text-[var(--d2-danger,var(--danger))]">
              <ShieldAlert className="h-5 w-5" />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--d2-danger,var(--danger))]">
                EMERGENCY SOS
              </p>
              <h2
                id="d2-sos-title"
                className="text-lg font-bold text-[var(--d2-ink,var(--ink))]"
              >
                {confirmed ? "Call emergency services" : "Open Emergency SOS?"}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close SOS dialog"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--d2-muted-fill,var(--sage))] text-[var(--d2-ink,var(--ink))] hover:opacity-85"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-[14px] border border-[var(--d2-hairline,var(--line))] bg-[var(--d2-muted-fill,var(--sage))] p-4 text-xs leading-relaxed text-[var(--d2-ink,var(--ink))]">
          <p className="font-semibold">
            Date² does not contact emergency services, police, or any person for
            you.
          </p>
          <p className="mt-1 text-[var(--d2-muted,var(--muted))]">
            {confirmed
              ? "Tapping Call 112 opens your device dialer so you can place the call yourself. No automatic alerts or location data are sent by this app."
              : "Confirm first to reveal the direct 112 dial link on your device."}
          </p>
          {(partnerName || contextLabel) && (
            <p className="mt-2 text-[11px] font-medium text-[var(--d2-muted,var(--muted))]">
              Context: {contextLabel ?? `Chat with ${partnerName}`}
            </p>
          )}
        </div>

        {!confirmed ? (
          <div className="space-y-2.5 pt-1">
            <button
              type="button"
              onClick={() => setConfirmed(true)}
              className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[12px] bg-[var(--d2-danger,var(--danger))] px-4 text-sm font-bold text-[var(--d2-on-dark,var(--white))] hover:opacity-90"
            >
              <AlertTriangle className="h-4 w-4" />
              <span>Continue to SOS</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="v2-btn-secondary w-full"
            >
              Cancel
            </button>
          </div>
        ) : (
          <div className="space-y-2.5 pt-1">
            <a
              href="tel:112"
              className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[12px] bg-[var(--d2-danger,var(--danger))] px-4 text-sm font-bold text-[var(--d2-on-dark,var(--white))] hover:opacity-90"
            >
              <PhoneCall className="h-4 w-4" />
              <span>Call 112</span>
            </a>
            <button
              type="button"
              onClick={onClose}
              className="v2-btn-secondary w-full"
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
