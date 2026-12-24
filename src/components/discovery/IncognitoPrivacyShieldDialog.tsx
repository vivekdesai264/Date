"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { Info, Lock, Shield, ShieldCheck, X } from "lucide-react";

interface IncognitoPrivacyShieldDialogProps {
  open: boolean;
  enabled: boolean;
  hasProAccess: boolean;
  onToggle: (next: boolean) => void;
  onClose: () => void;
}

export function IncognitoPrivacyShieldDialog({
  open,
  enabled,
  hasProAccess,
  onToggle,
  onClose,
}: IncognitoPrivacyShieldDialogProps) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="d2-incognito-dialog-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--d2-scrim)] p-4 backdrop-blur-sm sm:items-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md space-y-4 rounded-[24px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5 text-[var(--d2-ink)] shadow-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[var(--d2-pale-lime)] text-[var(--d2-blue)]">
              {enabled ? (
                <ShieldCheck className="h-5 w-5" />
              ) : (
                <Shield className="h-5 w-5" />
              )}
            </span>
            <div>
              <h2
                id="d2-incognito-dialog-title"
                className="text-base font-bold"
              >
                Incognito Privacy Shield
              </h2>
              <span
                className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${
                  enabled
                    ? "bg-[var(--d2-lime)] text-[var(--d2-ink-on-lime)]"
                    : "bg-[var(--d2-muted-fill)] text-[var(--d2-muted)]"
                }`}
              >
                {enabled ? "SHIELD ACTIVE" : "SHIELD INACTIVE"}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Incognito Shield dialog"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--d2-muted-fill)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] p-4">
          <p className="flex items-center gap-1.5 text-xs font-bold text-[var(--d2-ink)]">
            <Lock className="h-4 w-4 text-[var(--d2-blue)]" />
            <span>Stack Isolation</span>
          </p>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--d2-muted)]">
            When activated, your discovery queue filters out hetero-only
            profiles and isolates your visibility to affirming community
            matches.
          </p>
        </div>

        <div className="flex items-start gap-2 rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-warning-soft)] p-3.5 text-xs text-[var(--d2-warning)]">
          <Info className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            Demo Mode: Filters the local mock candidate queue on this device
            until backend discovery isolation APIs are connected.
          </span>
        </div>

        {!hasProAccess ? (
          <div className="space-y-3 rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] p-4">
            <p className="text-xs font-semibold text-[var(--d2-pale-lime-ink)]">
              Incognito Privacy Shield is included in{" "}
              <strong>Pro (₹100/mo · Demo)</strong>. Select Pro in Subscription
              &amp; Billing to unlock this shield.
            </p>
            <Link
              href="/plans"
              onClick={onClose}
              className="flex min-h-[48px] w-full items-center justify-center rounded-[12px] bg-[var(--d2-lime)] px-4 text-xs font-bold text-[var(--d2-ink-on-lime)] hover:bg-[var(--d2-lime-hover)]"
            >
              Open Subscription &amp; Billing
            </Link>
          </div>
        ) : (
          <button
            type="button"
            role="switch"
            aria-checked={enabled}
            onClick={() => onToggle(!enabled)}
            className={`flex min-h-[48px] w-full items-center justify-center rounded-[12px] px-4 text-sm font-bold transition-colors ${
              enabled
                ? "border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] text-[var(--d2-ink)]"
                : "bg-[var(--d2-lime)] text-[var(--d2-ink-on-lime)] hover:bg-[var(--d2-lime-hover)]"
            }`}
          >
            {enabled
              ? "Turn Off Incognito Shield"
              : "Activate Incognito Shield"}
          </button>
        )}

        <button
          type="button"
          onClick={onClose}
          className="flex min-h-[48px] w-full items-center justify-center rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] text-xs font-semibold text-[var(--d2-ink)] hover:bg-[var(--d2-muted-fill)]"
        >
          Done
        </button>
      </div>
    </div>
  );
}
