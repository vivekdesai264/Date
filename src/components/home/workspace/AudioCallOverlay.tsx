"use client";

import React, { useEffect, useState } from "react";
import { ProfileAvatar } from "../ProfileAvatar";

interface AudioCallOverlayProps {
  partnerName: string;
  partnerPhotoUrl?: string;
  onEndCall: () => void;
}

function formatCallDuration(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function AudioCallOverlay({
  partnerName,
  partnerPhotoUrl,
  onEndCall,
}: AudioCallOverlayProps) {
  const [seconds, setSeconds] = useState(0);
  const [micMuted, setMicMuted] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(true);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Audio call with ${partnerName}`}
      className="fixed inset-0 z-50 flex h-[100dvh] flex-col items-center justify-between bg-[var(--ink)] px-6 py-10 pt-[max(2.5rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))] font-helvetica text-white"
    >
      <div className="text-center">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold text-[var(--lime-soft)]">
          <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
          <span>Voice Call</span>
        </span>
      </div>

      <div className="flex flex-col items-center gap-4 text-center">
        <div className="rounded-full border-4 border-white/25 p-2">
          <ProfileAvatar
            name={partnerName}
            photoUrl={partnerPhotoUrl}
            size="lg"
          />
        </div>
        <div>
          <h2 className="text-2xl font-bold">{partnerName}</h2>
          <p className="mt-1 text-sm font-medium text-[var(--lime-soft)]">
            {seconds < 2 ? "Ringing..." : formatCallDuration(seconds)}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => setMicMuted((prev) => !prev)}
          aria-pressed={micMuted}
          className={`min-h-[48px] rounded-2xl border px-5 py-3 text-xs font-bold transition-colors ${
            micMuted
              ? "border-amber-400 bg-amber-500/20 text-amber-100"
              : "border-white/20 bg-white/10 text-white hover:bg-white/20"
          }`}
        >
          {micMuted ? "Unmute Mic" : "Mute Mic"}
        </button>

        <button
          type="button"
          onClick={() => setSpeakerOn((prev) => !prev)}
          aria-pressed={speakerOn}
          className={`min-h-[48px] rounded-2xl border px-5 py-3 text-xs font-bold transition-colors ${
            speakerOn
              ? "border-[var(--lime)] bg-[var(--lime)] text-[var(--ink)]"
              : "border-white/20 bg-white/10 text-white hover:bg-white/20"
          }`}
        >
          {speakerOn ? "Speaker On" : "Speaker Off"}
        </button>

        <button
          type="button"
          onClick={onEndCall}
          className="min-h-[48px] rounded-2xl bg-rose-600 px-6 py-3 text-xs font-bold text-white shadow-md transition-colors hover:bg-rose-700"
        >
          End Call
        </button>
      </div>
    </div>
  );
}
