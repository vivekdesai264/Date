"use client";

import React, { useEffect, useRef, useState } from "react";
import { Mic, MicOff, PhoneOff, Volume2, VolumeX } from "lucide-react";
import { chatService } from "@/services/chat/chatService";
import { ProfileAvatar } from "../ProfileAvatar";

interface AudioCallOverlayProps {
  partnerName: string;
  partnerPhotoUrl?: string;
  conversationId?: string;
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
  conversationId,
  onEndCall,
}: AudioCallOverlayProps) {
  const [seconds, setSeconds] = useState(0);
  const [micMuted, setMicMuted] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(true);
  const callIdRef = useRef<string | undefined>(undefined);
  const audioStreamRef = useRef<MediaStream | null>(null);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSeconds((prev) => prev + 1);
    }, 1000);

    let cancelled = false;
    if (conversationId) {
      void chatService
        .sendVcRequest(conversationId, { action: "initiate" })
        .then((res) => {
          if (!cancelled) {
            callIdRef.current = res.callId;
          }
        })
        .catch(() => {});
    }

    if (typeof navigator !== "undefined" && navigator.mediaDevices?.getUserMedia) {
      void navigator.mediaDevices
        .getUserMedia({ audio: true, video: false })
        .then((stream) => {
          if (cancelled) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }
          audioStreamRef.current = stream;
        })
        .catch(() => {
          // Local/demo mode when mic permission is unavailable
        });
    }

    return () => {
      cancelled = true;
      window.clearInterval(timer);
      if (audioStreamRef.current) {
        audioStreamRef.current.getTracks().forEach((t) => t.stop());
        audioStreamRef.current = null;
      }
      if (conversationId) {
        void chatService
          .sendVcRequest(conversationId, {
            action: "end",
            callId: callIdRef.current,
          })
          .catch(() => {});
      }
    };
  }, [conversationId]);

  useEffect(() => {
    if (!audioStreamRef.current) return;
    audioStreamRef.current.getAudioTracks().forEach((track) => {
      track.enabled = !micMuted;
    });
  }, [micMuted]);

  const handleHangUp = () => {
    if (audioStreamRef.current) {
      audioStreamRef.current.getTracks().forEach((t) => t.stop());
      audioStreamRef.current = null;
    }
    onEndCall();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Voice call with ${partnerName}`}
      className="fixed inset-0 z-50 flex h-[100dvh] flex-col items-center justify-between bg-[var(--ink)] px-6 py-10 pt-[max(2.5rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))] font-helvetica text-[var(--white)]"
    >
      <div className="text-center">
        <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1 text-xs font-semibold text-[var(--lime)]">
          <span className="h-2 w-2 animate-pulse rounded-full bg-[var(--lime)]" />
          <span>Voice Call · Audio Only</span>
        </span>
      </div>

      <div className="flex flex-col items-center gap-4 text-center">
        <div className="rounded-full border-4 border-[var(--lime)] p-2">
          <ProfileAvatar
            name={partnerName}
            photoUrl={partnerPhotoUrl}
            size="lg"
          />
        </div>
        <div>
          <h2 className="text-2xl font-bold">{partnerName}</h2>
          <p className="mt-1 text-sm font-medium text-[var(--lime)]">
            {seconds < 2 ? "Ringing..." : formatCallDuration(seconds)}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => setMicMuted((prev) => !prev)}
          aria-pressed={micMuted}
          className={`inline-flex min-h-[48px] items-center gap-2 rounded-2xl border px-5 py-3 text-xs font-bold transition-colors ${
            micMuted
              ? "border-[var(--warning)] bg-[var(--warning-soft)] text-[var(--ink)]"
              : "border-white/20 bg-white/10 text-[var(--white)] hover:bg-white/20"
          }`}
        >
          {micMuted ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
          <span>{micMuted ? "Unmute Mic" : "Mute Mic"}</span>
        </button>

        <button
          type="button"
          onClick={() => setSpeakerOn((prev) => !prev)}
          aria-pressed={speakerOn}
          className={`inline-flex min-h-[48px] items-center gap-2 rounded-2xl border px-5 py-3 text-xs font-bold transition-colors ${
            speakerOn
              ? "border-[var(--lime)] bg-[var(--lime)] text-[var(--ink)]"
              : "border-white/20 bg-white/10 text-[var(--white)] hover:bg-white/20"
          }`}
        >
          {speakerOn ? (
            <Volume2 className="h-4 w-4" />
          ) : (
            <VolumeX className="h-4 w-4" />
          )}
          <span>{speakerOn ? "Speaker On" : "Speaker Off"}</span>
        </button>

        <button
          type="button"
          onClick={handleHangUp}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-2xl bg-[var(--danger)] px-6 py-3 text-xs font-bold text-[var(--white)] shadow-md transition-opacity hover:opacity-90"
        >
          <PhoneOff className="h-4 w-4" />
          <span>End Call</span>
        </button>
      </div>
    </div>
  );
}
