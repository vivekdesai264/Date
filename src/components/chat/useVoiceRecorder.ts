"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface RecordedVoiceNote {
  voiceUrl: string;
  voiceDurationSec: number;
  voiceBars: number[];
  isSimulated: boolean;
}

const DEFAULT_WAVEFORM_BARS = [
  32, 58, 44, 86, 62, 74, 38, 92, 54, 68, 46, 80, 56, 40,
];

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Failed to read audio blob"));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error("FileReader error"));
    reader.readAsDataURL(blob);
  });
}

function generateWaveformBars(seed: number): number[] {
  return DEFAULT_WAVEFORM_BARS.map((base, idx) => {
    const delta = ((seed + idx * 17) % 24) - 12;
    return Math.max(24, Math.min(96, base + delta));
  });
}

export function useVoiceRecorder() {
  const [isRecording, setIsRecording] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [isSimulated, setIsSimulated] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const timerRef = useRef<number | null>(null);
  const startTimeRef = useRef<number>(0);

  const cleanupMedia = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    mediaRecorderRef.current = null;
  }, []);

  useEffect(() => {
    return () => {
      cleanupMedia();
    };
  }, [cleanupMedia]);

  const startTimer = useCallback(() => {
    startTimeRef.current = Date.now();
    setElapsedSec(0);
    if (timerRef.current !== null) {
      window.clearInterval(timerRef.current);
    }
    timerRef.current = window.setInterval(() => {
      const secs = Math.floor((Date.now() - startTimeRef.current) / 1000);
      setElapsedSec(secs);
    }, 250);
  }, []);

  const startRecording = useCallback(async () => {
    if (isRecording) return;

    if (
      typeof window !== "undefined" &&
      navigator.mediaDevices?.getUserMedia &&
      typeof MediaRecorder !== "undefined"
    ) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;
        chunksRef.current = [];
        const recorder = new MediaRecorder(stream);
        mediaRecorderRef.current = recorder;

        recorder.ondataavailable = (event) => {
          if (event.data && event.data.size > 0) {
            chunksRef.current.push(event.data);
          }
        };

        recorder.start();
        setIsSimulated(false);
        setIsRecording(true);
        startTimer();
        return;
      } catch {
        // Microphone unavailable or permission denied: cleanly fall back to simulated mode
      }
    }

    setIsSimulated(true);
    setIsRecording(true);
    startTimer();
  }, [isRecording, startTimer]);

  const cancelRecording = useCallback(() => {
    if (
      mediaRecorderRef.current &&
      mediaRecorderRef.current.state !== "inactive"
    ) {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore stop errors
      }
    }
    chunksRef.current = [];
    cleanupMedia();
    setIsRecording(false);
    setElapsedSec(0);
    setIsSimulated(false);
  }, [cleanupMedia]);

  const finishRecording = useCallback(async (): Promise<RecordedVoiceNote | null> => {
    if (!isRecording) return null;

    const durationSec = Math.max(
      1,
      Math.round((Date.now() - startTimeRef.current) / 1000) || elapsedSec || 1
    );
    const bars = generateWaveformBars(durationSec + Date.now());
    const recorder = mediaRecorderRef.current;

    if (recorder && recorder.state !== "inactive" && !isSimulated) {
      const blob = await new Promise<Blob | null>((resolve) => {
        recorder.onstop = () => {
          const mime = recorder.mimeType || "audio/webm";
          resolve(
            chunksRef.current.length > 0
              ? new Blob(chunksRef.current, { type: mime })
              : null
          );
        };
        try {
          recorder.stop();
        } catch {
          resolve(null);
        }
      });

      chunksRef.current = [];
      cleanupMedia();
      setIsRecording(false);
      setElapsedSec(0);
      setIsSimulated(false);

      if (blob && blob.size > 0) {
        try {
          const dataUrl = await blobToDataUrl(blob);
          return {
            voiceUrl: dataUrl,
            voiceDurationSec: durationSec,
            voiceBars: bars,
            isSimulated: false,
          };
        } catch {
          // Fall through to simulated note if data URL conversion fails
        }
      }
    } else {
      cleanupMedia();
      setIsRecording(false);
      setElapsedSec(0);
      setIsSimulated(false);
    }

    return {
      voiceUrl: `simulated://voice-note-${Date.now()}`,
      voiceDurationSec: durationSec,
      voiceBars: bars,
      isSimulated: true,
    };
  }, [cleanupMedia, elapsedSec, isRecording, isSimulated]);

  return {
    isRecording,
    elapsedSec,
    isSimulated,
    startRecording,
    cancelRecording,
    finishRecording,
  };
}
