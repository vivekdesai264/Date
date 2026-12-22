"use client";

import React, { useEffect, useState } from "react";
import { CalendarClock, MapPin, X } from "lucide-react";
import type { MeetupPinChatPayload } from "@/services/chat/types";

interface MeetupPinCardProps {
  pin: MeetupPinChatPayload;
  isSelf: boolean;
  vanishOn?: boolean;
}

export function MeetupPinCard({
  pin,
  isSelf,
  vanishOn = false,
}: MeetupPinCardProps) {
  return (
    <div
      className={`w-full max-w-[280px] rounded-[14px] border p-3.5 ${
        vanishOn
          ? "border-[var(--thread-border)] bg-[var(--thread-surface)] text-[var(--thread-text)]"
          : isSelf
            ? "border-[var(--d2-ink-on-lime,var(--ink))]/15 bg-[var(--d2-lime,var(--lime))] text-[var(--d2-ink-on-lime,var(--ink))]"
            : "border-[var(--d2-hairline,var(--line))] bg-[var(--d2-muted-fill,var(--sage))] text-[var(--d2-ink,var(--ink))]"
      }`}
    >
      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.08em] opacity-80">
        <MapPin className="h-3.5 w-3.5 shrink-0" />
        <span>MEETUP PIN</span>
      </div>

      <p className="mt-1.5 text-sm font-bold leading-snug">{pin.venue}</p>

      <p className="mt-1 flex items-center gap-1.5 text-xs font-medium opacity-85">
        <CalendarClock className="h-3.5 w-3.5 shrink-0" />
        <span>{pin.dateTimeLabel}</span>
      </p>

      {pin.note && (
        <p className="mt-2 border-t border-current/15 pt-2 text-xs leading-relaxed opacity-90">
          {pin.note}
        </p>
      )}
    </div>
  );
}

interface MeetupPinComposerModalProps {
  open: boolean;
  partnerName: string;
  vanishOn: boolean;
  onSend: (pin: MeetupPinChatPayload) => void;
  onClose: () => void;
}

export function MeetupPinComposerModal({
  open,
  partnerName,
  vanishOn,
  onSend,
  onClose,
}: MeetupPinComposerModalProps) {
  const [venue, setVenue] = useState("");
  const [dateTimeLabel, setDateTimeLabel] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setVenue("");
    setDateTimeLabel("");
    setNote("");
    setError(null);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanVenue = venue.trim();
    const cleanTime = dateTimeLabel.trim();
    if (!cleanVenue || !cleanTime) {
      setError("Enter both a public venue name and a meeting time.");
      return;
    }
    onSend({
      venue: cleanVenue,
      dateTimeLabel: cleanTime,
      note: note.trim() || undefined,
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="d2-meetup-pin-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--d2-scrim,var(--scrim))] p-4 backdrop-blur-sm sm:items-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md space-y-4 rounded-[24px] border border-[var(--d2-hairline,var(--line))] bg-[var(--d2-card,var(--white))] p-6 text-[var(--d2-ink,var(--ink))] shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--d2-pale-lime,var(--lime-soft))] text-[var(--d2-pale-lime-ink,var(--ink))]">
              <MapPin className="h-4 w-4" />
            </span>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--d2-muted,var(--muted))]">
                PUBLIC MEETUP PIN
              </p>
              <h2 id="d2-meetup-pin-title" className="text-lg font-bold">
                Suggest a spot to {partnerName}
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close meetup pin dialog"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--d2-muted-fill,var(--sage))] text-[var(--d2-ink,var(--ink))] hover:opacity-85"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="text-xs leading-relaxed text-[var(--d2-muted,var(--muted))]">
          Enter a public café, park, or landmark and time manually. Date² does
          not track your GPS location.
          {vanishOn ? " Vanish Mode is active: this pin will not persist." : ""}
        </p>

        {error && (
          <div
            role="alert"
            className="rounded-[12px] border border-[var(--d2-danger,var(--danger))] bg-[var(--d2-danger-soft,var(--danger-soft))] px-3.5 py-2.5 text-xs font-semibold text-[var(--d2-danger,var(--danger))]"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label
              htmlFor="d2-meetup-venue"
              className="mb-1 block text-xs font-semibold text-[var(--d2-ink,var(--ink))]"
            >
              Public venue
            </label>
            <input
              id="d2-meetup-venue"
              type="text"
              maxLength={120}
              value={venue}
              onChange={(e) => {
                setVenue(e.target.value);
                setError(null);
              }}
              placeholder="e.g. Third Wave Coffee, Church Street"
              className="date2-input-base"
            />
          </div>

          <div>
            <label
              htmlFor="d2-meetup-time"
              className="mb-1 block text-xs font-semibold text-[var(--d2-ink,var(--ink))]"
            >
              Date &amp; time
            </label>
            <input
              id="d2-meetup-time"
              type="text"
              maxLength={80}
              value={dateTimeLabel}
              onChange={(e) => {
                setDateTimeLabel(e.target.value);
                setError(null);
              }}
              placeholder="e.g. Saturday, 5:30 PM"
              className="date2-input-base"
            />
          </div>

          <div>
            <label
              htmlFor="d2-meetup-note"
              className="mb-1 block text-xs font-semibold text-[var(--d2-ink,var(--ink))]"
            >
              Note (optional)
            </label>
            <input
              id="d2-meetup-note"
              type="text"
              maxLength={160}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Outdoor seating near the entrance"
              className="date2-input-base"
            />
          </div>

          <div className="flex gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="v2-btn-secondary flex-1"
            >
              Cancel
            </button>
            <button type="submit" className="v2-btn-primary flex-1">
              Send meetup pin
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
