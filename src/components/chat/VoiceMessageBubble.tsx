"use client";

import React, { useEffect, useRef, useState } from "react";
import { Pause, Play } from "lucide-react";

interface VoiceMessageBubbleProps {
  voiceUrl?: string;
  durationSec?: number;
  bars?: number[];
  isLightBubbleText?: boolean;
}

const FALLBACK_BARS = [38, 66, 48, 86, 60, 74, 42, 90, 56, 70, 44, 78, 52, 36];

export function formatVoiceDuration(totalSeconds: number): string {
  const safe = Math.max(1, Math.round(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function VoiceMessageBubble({
  voiceUrl,
  durationSec = 4,
  bars,
  isLightBubbleText = false,
}: VoiceMessageBubbleProps) {
  const waveform = bars && bars.length > 0 ? bars : FALLBACK_BARS;
  const totalSec = Math.max(1, Math.round(durationSec));
  const [playing, setPlaying] = useState(false);
  const [progressRatio, setProgressRatio] = useState(0);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const simTimerRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  const stopPlayback = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    if (simTimerRef.current !== null) {
      window.clearInterval(simTimerRef.current);
      simTimerRef.current = null;
    }
    if (audioCtxRef.current) {
      void audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setPlaying(false);
    setProgressRatio(0);
  };

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
        audioRef.current = null;
      }
      if (simTimerRef.current !== null) {
        window.clearInterval(simTimerRef.current);
      }
      if (audioCtxRef.current) {
        void audioCtxRef.current.close().catch(() => {});
      }
    };
  }, []);

  const startSimulatedPlayback = () => {
    // Gentle soft tone cue when Web Audio is available
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (Ctx) {
        const ctx = new Ctx();
        audioCtxRef.current = ctx;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(440, ctx.currentTime);
        gain.gain.setValueAtTime(0.02, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.35);
      }
    } catch {
      // AudioContext unavailable in restricted environments
    }

    const startMs = Date.now();
    const durationMs = totalSec * 1000;
    setPlaying(true);
    setProgressRatio(0.05);

    simTimerRef.current = window.setInterval(() => {
      const elapsed = Date.now() - startMs;
      const ratio = Math.min(1, elapsed / durationMs);
      setProgressRatio(ratio);
      if (ratio >= 1) {
        stopPlayback();
      }
    }, 100);
  };

  const handleTogglePlay = async () => {
    if (playing) {
      stopPlayback();
      return;
    }

    const hasPlayableUrl =
      Boolean(voiceUrl) && !voiceUrl?.startsWith("simulated://");

    if (hasPlayableUrl && voiceUrl) {
      try {
        const audio = new Audio(voiceUrl);
        audioRef.current = audio;
        audio.ontimeupdate = () => {
          const dur =
            Number.isFinite(audio.duration) && audio.duration > 0
              ? audio.duration
              : totalSec;
          setProgressRatio(Math.min(1, audio.currentTime / dur));
        };
        audio.onended = () => stopPlayback();
        audio.onerror = () => {
          stopPlayback();
          startSimulatedPlayback();
        };
        setPlaying(true);
        await audio.play();
        return;
      } catch {
        stopPlayback();
      }
    }

    startSimulatedPlayback();
  };

  const playedBars = Math.round(progressRatio * waveform.length);
  const displayRemainingSec = playing
    ? Math.max(1, Math.ceil(totalSec * (1 - progressRatio)))
    : totalSec;

  return (
    <div className="flex min-w-[205px] max-w-[270px] items-center gap-3">
      <button
        type="button"
        onClick={() => void handleTogglePlay()}
        aria-label={playing ? "Pause voice message" : "Play voice message"}
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition-transform active:scale-95 ${
          isLightBubbleText
            ? "bg-[var(--white)] text-[var(--ink)]"
            : "bg-[var(--ink)] text-[var(--white)]"
        }`}
      >
        {playing ? (
          <Pause className="h-4 w-4 fill-current" />
        ) : (
          <Play className="ml-0.5 h-4 w-4 fill-current" />
        )}
      </button>

      <div className="flex flex-1 items-center gap-[3px]" aria-hidden="true">
        {waveform.map((heightPct, idx) => {
          const active = idx < playedBars;
          return (
            <span
              key={idx}
              style={{ height: `${Math.max(22, Math.round(heightPct * 0.28))}px` }}
              className={`w-[3px] rounded-full transition-opacity ${
                isLightBubbleText
                  ? active
                    ? "bg-[var(--white)]"
                    : "bg-white/40"
                  : active
                    ? "bg-[var(--ink)]"
                    : "bg-black/25"
              }`}
            />
          );
        })}
      </div>

      <span className="shrink-0 font-mono text-[11px] font-semibold tabular-nums">
        {formatVoiceDuration(displayRemainingSec)}
      </span>
    </div>
  );
}
