"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { StatusBanner } from "@/components/auth/StatusBanner";
import type {
  ChatConnectionStatus,
  ChatConversation,
  ChatMessage,
  DatePlanChatPayload,
} from "@/services/chat/chatService";
import { ProfileAvatar } from "./ProfileAvatar";
import { AiAssistantPanel } from "./workspace/AiAssistantPanel";
import { AudioCallOverlay } from "./workspace/AudioCallOverlay";
import { ChatThemeDrawer } from "./workspace/ChatThemeDrawer";
import { DatePlannerDrawer } from "./workspace/DatePlannerDrawer";
import {
  CHAT_STICKERS,
  compressChatPhoto,
} from "@/lib/chat/chatStickers";
import {
  CHAT_THEMES,
  readChatThemeMap,
  writeChatThemeForConversation,
  type SavedChatTheme,
} from "@/lib/chat/chatThemes";
import {
  clearMockConversationMessages,
  setMockConversationBlocked,
  setMockConversationMuted,
  setMockConversationPinnedMessage,
} from "@/services/chat/mockChatService";

interface ChatSectionProps {
  conversations: ChatConversation[];
  currentUserId: string;
  selectedConversationId: string | null;
  onSelectConversation: (conversationId: string) => void;
  connectionStatus: ChatConnectionStatus;
  typingByConversation: Record<string, string | null>;
  loading: boolean;
  loadError: string | null;
  isMock: boolean;
  onRetryLoad: () => void;
  onSendMessage: (
    conversationId: string,
    content: string,
    options?: {
      isEphemeral?: boolean;
      type?: "text" | "date_plan" | "photo" | "voice" | "sticker";
      datePlan?: DatePlanChatPayload;
      photoDataUrl?: string;
      voiceUrl?: string;
      voiceDurationSec?: number;
      voiceBars?: number[];
      stickerId?: string;
    }
  ) => boolean;
  onRetryMessage?: (conversationId: string, clientMessageId: string) => void;
  onTypingChange: (conversationId: string, isTyping: boolean) => void;
  onPlayGameWithMatch: (conversationId: string) => void;
  onToggleVanishMode: (
    conversationId: string,
    nextEnabled: boolean
  ) => Promise<void>;
  vanishToggling?: boolean;
  vanishError?: string | null;
  onStartVideoCall: (conversation: ChatConversation) => void;
  onSimulateIncomingCall?: (conversation: ChatConversation) => void;
  startingCall?: boolean;
  callError?: string | null;
}

interface EphemeralMessage extends ChatMessage {
  seenAt?: number;
  expiresAt?: number;
}

const TWENTY_FOUR_HOURS_MS = 24 * 60 * 60 * 1000;

function formatMessageTime(iso?: string): string {
  if (!iso) return "";
  try {
    return new Date(iso).toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function formatRemainingHours(expiresAt: number, now: number): string {
  const diffMs = Math.max(0, expiresAt - now);
  const hours = Math.floor(diffMs / (60 * 60 * 1000));
  if (hours >= 1) return `expires in ${hours}h`;
  const mins = Math.max(1, Math.ceil(diffMs / (60 * 1000)));
  return `expires in ${mins}m`;
}

export function ChatSection({
  conversations,
  currentUserId,
  selectedConversationId,
  onSelectConversation,
  connectionStatus,
  typingByConversation,
  loading,
  loadError,
  isMock,
  onRetryLoad,
  onSendMessage,
  onRetryMessage,
  onTypingChange,
  onPlayGameWithMatch,
  onToggleVanishMode,
  vanishToggling = false,
  vanishError = null,
  onStartVideoCall,
  onSimulateIncomingCall,
  startingCall = false,
  callError = null,
}: ChatSectionProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [draft, setDraft] = useState("");
  const [draftError, setDraftError] = useState<string | null>(null);
  const [mobileShowThread, setMobileShowThread] = useState(false);

  // Tools dropdown & unified right-hand drawer
  const [toolsOpen, setToolsOpen] = useState(false);
  const [activeSideDrawer, setActiveSideDrawer] = useState<
    "none" | "ai" | "planner" | "theme"
  >("none");
  const [copyBlockedNotice, setCopyBlockedNotice] = useState(false);
  const [planStatuses, setPlanStatuses] = useState<
    Record<string, "accepted" | "edit_requested">
  >({});
  const [chatThemeMap, setChatThemeMap] = useState<
    Record<string, SavedChatTheme>
  >({});

  // Audio Call, Photo, Voice Message & Sticker Picker states (unconditional top-level hooks)
  const [audioCallOpen, setAudioCallOpen] = useState(false);
  const [pendingPhoto, setPendingPhoto] = useState<string | null>(null);
  const [lightboxPhoto, setLightboxPhoto] = useState<string | null>(null);
  const [stickerTrayOpen, setStickerTrayOpen] = useState(false);
  const [stickerSearch, setStickerSearch] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [playingVoiceId, setPlayingVoiceId] = useState<string | null>(null);

  // Mute, Block, Pin & Clear Chat states (unconditional top-level hooks)
  const [mutedByConv, setMutedByConv] = useState<Record<string, boolean>>({});
  const [blockedByConv, setBlockedByConv] = useState<Record<string, boolean>>({});
  const [pinnedByConv, setPinnedByConv] = useState<Record<string, string | null>>({});
  const [clearedConvIds, setClearedConvIds] = useState<Record<string, boolean>>({});

  // Vanish TTL & WhatsApp-style deletion states (unconditional top-level hooks)
  const [vanishTtl, setVanishTtl] = useState<"30s" | "1m" | "5m">("1m");
  const [deletedForMeIds, setDeletedForMeIds] = useState<Record<string, boolean>>({});
  const [deletedForEveryoneIds, setDeletedForEveryoneIds] = useState<Record<string, boolean>>({});
  const [deleteModalMsg, setDeleteModalMsg] = useState<{ id: string; isMine: boolean } | null>(null);
  const [confirmModal, setConfirmModal] = useState<null | "block" | "clear">(null);

  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingStreamRef = useRef<MediaStream | null>(null);
  const recordingTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);

  // Ephemeral Vanish Mode messages (never persisted to localStorage)
  const [vanishMessages, setVanishMessages] = useState<EphemeralMessage[]>([]);

  // 24h Disappearing Mode state per conversation
  const [disappearing24hByConv, setDisappearing24hByConv] = useState<
    Record<string, boolean>
  >({});
  const [disappearingMeta, setDisappearingMeta] = useState<
    Record<string, { seenAt: number; expiresAt: number }>
  >({});
  const [nowTick, setNowTick] = useState(() => Date.now());

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const composerRef = useRef<HTMLTextAreaElement | null>(null);
  const typingTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyNoticeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toolsMenuRef = useRef<HTMLDivElement | null>(null);

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.participant.name.toLowerCase().includes(q) ||
        (c.lastMessage ?? "").toLowerCase().includes(q)
    );
  }, [conversations, searchQuery]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === selectedConversationId) ?? null,
    [conversations, selectedConversationId]
  );

  const isVanishActive = Boolean(activeConversation?.vanishEnabled);
  const is24hActive = Boolean(
    activeConversation && disappearing24hByConv[activeConversation.id] && !isVanishActive
  );
  const isMuted = Boolean(
    activeConversation && (mutedByConv[activeConversation.id] ?? activeConversation.muted)
  );
  const isBlocked = Boolean(
    activeConversation && (blockedByConv[activeConversation.id] ?? activeConversation.blocked)
  );
  const activePinnedId = activeConversation
    ? pinnedByConv[activeConversation.id] ?? activeConversation.pinnedMessageId ?? null
    : null;

  const activeSavedTheme: SavedChatTheme = useMemo(() => {
    if (!activeConversation) return { id: "classic" };
    return chatThemeMap[activeConversation.id] ?? { id: "classic" };
  }, [activeConversation, chatThemeMap]);

  const activePresetTheme = useMemo(() => {
    return (
      CHAT_THEMES.find((t) => t.id === activeSavedTheme.id) ?? CHAT_THEMES[0]
    );
  }, [activeSavedTheme.id]);

  // Hydrate per-conversation chat themes from localStorage (SSR-safe)
  useEffect(() => {
    setChatThemeMap(readChatThemeMap());
  }, []);

  // Sync persisted muted, blocked, and pinnedMessageId flags from conversations
  useEffect(() => {
    setMutedByConv((prev) => {
      const next = { ...prev };
      for (const c of conversations) {
        if (next[c.id] === undefined && c.muted !== undefined) {
          next[c.id] = Boolean(c.muted);
        }
      }
      return next;
    });
    setBlockedByConv((prev) => {
      const next = { ...prev };
      for (const c of conversations) {
        if (next[c.id] === undefined && c.blocked !== undefined) {
          next[c.id] = Boolean(c.blocked);
        }
      }
      return next;
    });
    setPinnedByConv((prev) => {
      const next = { ...prev };
      for (const c of conversations) {
        if (next[c.id] === undefined && c.pinnedMessageId !== undefined) {
          next[c.id] = c.pinnedMessageId ?? null;
        }
      }
      return next;
    });
  }, [conversations]);

  // Wipe ephemeral vanishMessages when conversation changes or Vanish Mode is turned off
  useEffect(() => {
    setVanishMessages([]);
    setToolsOpen(false);
  }, [selectedConversationId, isVanishActive]);

  // Reset composer height when draft clears
  useEffect(() => {
    if (!draft && composerRef.current) {
      composerRef.current.style.height = "auto";
    }
  }, [draft]);

  // Wipe ephemeral vanishMessages on unmount
  useEffect(() => {
    return () => {
      setVanishMessages([]);
      if (copyNoticeTimerRef.current) clearTimeout(copyNoticeTimerRef.current);
      if (typingTimeoutRef.current) clearTimeout(typingTimeoutRef.current);
      if (recordingTimerRef.current) clearInterval(recordingTimerRef.current);
      if (recordingStreamRef.current) {
        recordingStreamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (audioPlayerRef.current) {
        audioPlayerRef.current.pause();
      }
    };
  }, []);

  // Close Tools dropdown on outside click or Escape
  useEffect(() => {
    if (!toolsOpen) return;
    const handlePointerDown = (e: MouseEvent) => {
      if (
        toolsMenuRef.current &&
        !toolsMenuRef.current.contains(e.target as Node)
      ) {
        setToolsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setToolsOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [toolsOpen]);

  // Background timer for 24h disappearing countdown & purge
  useEffect(() => {
    const timer = setInterval(() => {
      setNowTick(Date.now());
    }, 30_000);
    return () => clearInterval(timer);
  }, []);

  const displayedMessages: EphemeralMessage[] = useMemo(() => {
    if (isVanishActive) {
      return vanishMessages;
    }
    if (activeConversation && clearedConvIds[activeConversation.id]) {
      return [];
    }
    const base = (activeConversation?.messages ?? []).filter((m) => !m.isEphemeral);
    return base.filter((m) => {
      const meta = disappearingMeta[m.id];
      if (!meta) return true;
      return meta.expiresAt > nowTick;
    });
  }, [activeConversation, clearedConvIds, disappearingMeta, isVanishActive, nowTick, vanishMessages]);

  const pinnedMessage = useMemo(() => {
    if (!activePinnedId || isVanishActive) return null;
    return displayedMessages.find((m) => m.id === activePinnedId) ?? null;
  }, [activePinnedId, displayedMessages, isVanishActive]);

  // Attach 24h seenAt/expiresAt timestamps to newly viewed messages when 24h mode is ON
  useEffect(() => {
    if (!is24hActive || !activeConversation) return;
    const msgs = (activeConversation.messages ?? []).filter((m) => !m.isEphemeral);
    const missing = msgs.filter((m) => !disappearingMeta[m.id]);
    if (missing.length === 0) return;

    const seenAt = Date.now();
    const expiresAt = seenAt + TWENTY_FOUR_HOURS_MS;
    setDisappearingMeta((prev) => {
      const next = { ...prev };
      for (const m of missing) {
        if (!next[m.id]) {
          next[m.id] = { seenAt, expiresAt };
        }
      }
      return next;
    });
  }, [activeConversation, disappearingMeta, is24hActive]);

  useEffect(() => {
    if (selectedConversationId) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [selectedConversationId, displayedMessages.length]);

  useEffect(() => {
    if (selectedConversationId) {
      setMobileShowThread(true);
    }
  }, [selectedConversationId]);

  const showCopyRestrictedFeedback = () => {
    setCopyBlockedNotice(true);
    if (copyNoticeTimerRef.current) clearTimeout(copyNoticeTimerRef.current);
    copyNoticeTimerRef.current = setTimeout(() => {
      setCopyBlockedNotice(false);
    }, 2200);
  };

  const handleOpenConversation = (id: string) => {
    setVanishMessages([]);
    onSelectConversation(id);
    setMobileShowThread(true);
    setDraftError(null);
  };

  const handleSend = () => {
    if (!activeConversation || isBlocked) return;
    setClearedConvIds((prev) => ({ ...prev, [activeConversation.id]: false }));

    if (pendingPhoto) {
      const photoMsg: EphemeralMessage = {
        id: `photo-${Date.now()}`,
        conversationId: activeConversation.id,
        senderId: currentUserId,
        content: "Sent a photo",
        type: "photo",
        photoDataUrl: pendingPhoto,
        isEphemeral: isVanishActive,
        createdAt: new Date().toISOString(),
        status: "sent",
      };
      if (isVanishActive) {
        setVanishMessages((prev) => [...prev, photoMsg]);
      } else {
        onSendMessage(activeConversation.id, "Sent a photo", {
          type: "photo",
          photoDataUrl: pendingPhoto,
          isEphemeral: false,
        });
      }
      setPendingPhoto(null);
      setDraftError(null);
      return;
    }

    const trimmed = draft.trim();
    if (!trimmed) {
      setDraftError("Type a message before sending.");
      return;
    }

    // Outbound Safety & Moderation Filter
    const moderationPattern =
      /\b(send\s+nudes|bank\s+pin|share\s+otp|send\s+money|wire\s+transfer|kill\s+yourself|kys)\b/i;
    const unsolicitedPhonePattern = /(?:\+91[\s-]?)?[6-9]\d{9}\b/;
    if (moderationPattern.test(trimmed)) {
      setDraftError(
        "Safety Guard: This message contains restricted or unsafe content and was not sent."
      );
      return;
    }
    if (unsolicitedPhonePattern.test(trimmed)) {
      setDraftError(
        "Safety Tip: Avoid sharing personal phone numbers before completing an in-app Date² check-in."
      );
      return;
    }

    setDraftError(null);

    if (isVanishActive) {
      // Purely ephemeral in-memory state — never written to permanent localStorage
      const ephemeralMsg: EphemeralMessage = {
        id: `vanish-${Date.now()}`,
        conversationId: activeConversation.id,
        senderId: currentUserId,
        content: trimmed,
        type: "text",
        isEphemeral: true,
        createdAt: new Date().toISOString(),
        status: "sent",
      };
      setVanishMessages((prev) => [...prev, ephemeralMsg]);
      setDraft("");
      onTypingChange(activeConversation.id, false);
      return;
    }

    const sent = onSendMessage(activeConversation.id, trimmed, {
      isEphemeral: false,
    });
    if (sent) {
      setDraft("");
      onTypingChange(activeConversation.id, false);
      if (typingTimeoutRef.current) {
        clearTimeout(typingTimeoutRef.current);
      }
    }
  };

  const handleDraftChange = (next: string) => {
    setDraft(next);
    if (draftError && next.trim()) setDraftError(null);

    if (!activeConversation) return;
    onTypingChange(activeConversation.id, next.trim().length > 0);
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    typingTimeoutRef.current = setTimeout(() => {
      onTypingChange(activeConversation.id, false);
    }, 1500);
  };

  const handlePickPhoto = async (file: File | undefined) => {
    if (!file) return;
    setDraftError(null);
    try {
      const dataUrl = await compressChatPhoto(file);
      setPendingPhoto(dataUrl);
      setStickerTrayOpen(false);
    } catch (err) {
      setDraftError(
        err instanceof Error ? err.message : "Could not attach photo."
      );
    }
  };

  const handleSendSticker = (stickerId: string, label: string) => {
    if (!activeConversation) return;
    if (isVanishActive) {
      setVanishMessages((prev) => [
        ...prev,
        {
          id: `stk-${Date.now()}`,
          conversationId: activeConversation.id,
          senderId: currentUserId,
          content: label,
          type: "sticker",
          stickerId,
          isEphemeral: true,
          createdAt: new Date().toISOString(),
          status: "sent",
        },
      ]);
    } else {
      onSendMessage(activeConversation.id, label, {
        type: "sticker",
        stickerId,
        isEphemeral: false,
      });
    }
    setStickerTrayOpen(false);
    setStickerSearch("");
  };

  const stopRecordingResources = () => {
    if (recordingTimerRef.current) {
      clearInterval(recordingTimerRef.current);
      recordingTimerRef.current = null;
    }
    if (recordingStreamRef.current) {
      recordingStreamRef.current.getTracks().forEach((t) => t.stop());
      recordingStreamRef.current = null;
    }
  };

  const handleStartRecording = async () => {
    if (isRecording) return;
    setDraftError(null);
    setStickerTrayOpen(false);
    setRecordingSeconds(0);
    audioChunksRef.current = [];
    setIsRecording(true);

    recordingTimerRef.current = setInterval(() => {
      setRecordingSeconds((prev) => prev + 1);
    }, 1000);

    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        recordingStreamRef.current = stream;
        if (typeof MediaRecorder !== "undefined") {
          const recorder = new MediaRecorder(stream);
          mediaRecorderRef.current = recorder;
          recorder.ondataavailable = (ev) => {
            if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
          };
          recorder.start();
        }
      }
    } catch {
      // Simulated fallback waveform if mic permission is blocked
    }
  };

  const handleCancelRecording = () => {
    try {
      if (mediaRecorderRef.current?.state === "recording") {
        mediaRecorderRef.current.stop();
      }
    } catch {
      // Ignore stop error
    }
    stopRecordingResources();
    setIsRecording(false);
    setRecordingSeconds(0);
    audioChunksRef.current = [];
  };

  const handleSendRecording = () => {
    if (!activeConversation) return;
    const duration = Math.max(1, recordingSeconds);
    const bars = Array.from({ length: 18 }, (_, i) =>
      25 + ((i * 19 + duration * 13) % 70)
    );

    const finalizeSend = (voiceUrl?: string) => {
      const label = `Voice message (${Math.floor(duration / 60)}:${String(
        duration % 60
      ).padStart(2, "0")})`;

      if (isVanishActive) {
        setVanishMessages((prev) => [
          ...prev,
          {
            id: `voice-${Date.now()}`,
            conversationId: activeConversation.id,
            senderId: currentUserId,
            content: label,
            type: "voice",
            voiceUrl,
            voiceDurationSec: duration,
            voiceBars: bars,
            isEphemeral: true,
            createdAt: new Date().toISOString(),
            status: "sent",
          },
        ]);
      } else {
        onSendMessage(activeConversation.id, label, {
          type: "voice",
          voiceUrl,
          voiceDurationSec: duration,
          voiceBars: bars,
          isEphemeral: false,
        });
      }
      stopRecordingResources();
      setIsRecording(false);
      setRecordingSeconds(0);
    };

    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state === "recording") {
      recorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        const reader = new FileReader();
        reader.onload = () => {
          finalizeSend(typeof reader.result === "string" ? reader.result : undefined);
        };
        reader.onerror = () => finalizeSend(undefined);
        reader.readAsDataURL(blob);
      };
      recorder.stop();
    } else {
      finalizeSend(undefined);
    }
  };

  const handleTogglePlayVoice = (msg: EphemeralMessage) => {
    if (playingVoiceId === msg.id) {
      audioPlayerRef.current?.pause();
      setPlayingVoiceId(null);
      return;
    }

    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
    }

    if (msg.voiceUrl) {
      const audio = new Audio(msg.voiceUrl);
      audioPlayerRef.current = audio;
      audio.onended = () => setPlayingVoiceId(null);
      void audio.play().catch(() => setPlayingVoiceId(null));
      setPlayingVoiceId(msg.id);
    } else {
      setPlayingVoiceId(msg.id);
      window.setTimeout(() => {
        setPlayingVoiceId((curr) => (curr === msg.id ? null : curr));
      }, (msg.voiceDurationSec ?? 3) * 1000);
    }
  };

  const filteredStickers = useMemo(() => {
    const q = stickerSearch.trim().toLowerCase();
    if (!q) return CHAT_STICKERS;
    return CHAT_STICKERS.filter(
      (s) =>
        s.label.toLowerCase().includes(q) ||
        s.keywords.some((k) => k.includes(q))
    );
  }, [stickerSearch]);

  const partnerTypingLabel = activeConversation
    ? typingByConversation[activeConversation.id]
    : null;

  return (
    <div className="flex flex-1 min-h-0 flex-col gap-3 font-helvetica">
      {isMock && (
        <div className="mx-auto w-full max-w-xl shrink-0 rounded-xl border border-[#E5E4DF] bg-[#F0F2F8]/80 px-4 py-2 text-center text-xs text-[#5C6066]">
          Local test chat mode active. Connect the Date² backend for live messaging, AI responses, and WebRTC signaling.
        </div>
      )}

      {loadError && (
        <StatusBanner
          variant="error"
          message={loadError}
          action={
            <button
              type="button"
              onClick={onRetryLoad}
              className="text-xs font-semibold underline underline-offset-2"
            >
              Retry
            </button>
          }
        />
      )}

      {vanishError && <StatusBanner variant="error" message={vanishError} />}
      {callError && <StatusBanner variant="error" message={callError} />}

      {(connectionStatus === "reconnecting" || connectionStatus === "error") && (
        <StatusBanner
          variant="warning"
          message={
            connectionStatus === "reconnecting"
              ? "Chat connection interrupted. Reconnecting automatically..."
              : "Real-time chat connection encountered an issue."
          }
        />
      )}

      {/* Full-Width Two-Column Chat Workspace */}
      <div className="mx-auto flex w-full max-w-6xl flex-1 min-h-0 overflow-hidden rounded-3xl border border-[#E5E4DF] bg-white shadow-sm">
        {/* LEFT: Conversation Sidebar (always clean light #FFFFFF) */}
        <aside
          className={`w-full min-h-0 flex-col border-r border-[#E5E4DF] bg-white md:w-[270px] md:shrink-0 lg:w-[320px] ${
            mobileShowThread ? "hidden md:flex" : "flex"
          }`}
        >
          <div className="space-y-3 border-b border-[#E5E4DF] p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[#18191B]">Messages</h2>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F0F2F8] px-2.5 py-1 text-[11px] font-semibold text-[#18191B]">
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 rounded-full ${
                    connectionStatus === "connected"
                      ? "bg-emerald-500"
                      : connectionStatus === "connecting" ||
                          connectionStatus === "reconnecting"
                        ? "animate-pulse bg-amber-500"
                        : "bg-rose-500"
                  }`}
                />
                {connectionStatus === "connected"
                  ? "Live"
                  : connectionStatus === "reconnecting"
                    ? "Reconnecting"
                    : connectionStatus === "connecting"
                      ? "Connecting"
                      : "Offline"}
              </span>
            </div>

            <div className="relative">
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search conversations..."
                aria-label="Search conversations"
                className="w-full rounded-full bg-[#F5F4F0] px-4 py-2 text-sm text-[#18191B] placeholder:text-[#5C6066] focus:outline-none focus:ring-2 focus:ring-[#1E2246]/25"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full px-2 py-0.5 text-[11px] font-semibold text-[#1E2246] hover:bg-white"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          <div className="flex-1 space-y-1.5 overflow-y-auto p-2.5">
            {loading ? (
              <div className="space-y-3 p-2">
                {[1, 2, 3].map((n) => (
                  <div key={n} className="flex items-center gap-3">
                    <div className="h-11 w-11 animate-pulse rounded-full bg-[#F0F2F8]" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3.5 w-24 animate-pulse rounded bg-[#F0F2F8]" />
                      <div className="h-3 w-40 animate-pulse rounded bg-[#F5F4F0]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredConversations.length === 0 ? (
              <div className="p-6 text-center text-xs text-[#5C6066]">
                {searchQuery
                  ? "No conversations match your search."
                  : "No matches yet. Like profiles in Match to start a conversation."}
              </div>
            ) : (
              filteredConversations.map((conv) => {
                const isSelected = conv.id === selectedConversationId;
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => handleOpenConversation(conv.id)}
                    className={`flex w-full items-center gap-3 rounded-2xl border px-3.5 py-3 text-left transition-colors ${
                      isSelected
                        ? "border-[#E5E4DF] bg-[#F8F9FC]"
                        : "border-transparent bg-white hover:bg-[#F8F9FC]/70"
                    }`}
                  >
                    <div className="relative shrink-0">
                      <ProfileAvatar
                        name={conv.participant.name}
                        photoUrl={conv.participant.photoUrl}
                        size="md"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full border-2 border-white bg-emerald-500"
                      />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex items-center gap-1.5 truncate text-sm font-bold text-[#18191B]">
                          <span className="truncate">{conv.participant.name}</span>
                          {(mutedByConv[conv.id] ?? conv.muted) && (
                            <span
                              title="Muted"
                              className="rounded bg-[#F0F2F8] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#5C6066]"
                            >
                              Muted
                            </span>
                          )}
                        </span>
                        {conv.lastMessageAt && (
                          <span className="shrink-0 text-[11px] text-[#5C6066]">
                            {formatMessageTime(conv.lastMessageAt)}
                          </span>
                        )}
                      </div>

                      <div className="mt-0.5 flex items-center justify-between gap-2">
                        <p className="truncate text-xs text-[#5C6066]">
                          {conv.vanishEnabled
                            ? "Vanish Mode Active"
                            : conv.lastMessage ?? "Say hello!"}
                        </p>
                        {conv.unreadCount > 0 && (
                          <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#1E2246] px-1.5 text-[10px] font-bold text-white">
                            {conv.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        {/* RIGHT: Active Thread + Optional Collapsible AI Panel */}
        <div
          className={`relative flex min-w-0 min-h-0 flex-1 flex-row ${
            mobileShowThread ? "flex" : "hidden md:flex"
          }`}
        >
          {!activeConversation ? (
            <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#F0F2F8] text-[#1E2246]">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  className="h-7 w-7"
                >
                  <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                </svg>
              </div>
              <h3 className="mt-3 text-base font-bold text-[#18191B]">
                Select a conversation
              </h3>
              <p className="mt-1 max-w-xs text-xs text-[#5C6066]">
                Choose a match from the left to message, plan a date, turn on Vanish Mode, or start a video call.
              </p>
            </div>
          ) : (
            <>
              <section
                className={`relative flex min-w-0 min-h-0 flex-1 flex-col transition-colors duration-300 ${
                  isVanishActive
                    ? "border-[#26282E] bg-[#111215] text-white"
                    : "bg-white text-[#18191B]"
                }`}
              >
                {/* Thread Header: Only Partner Info + Video Call + Consolidated Tools/More */}
                <header
                  className={`flex items-center justify-between gap-3 border-b px-5 py-3.5 ${
                    isVanishActive
                      ? "border-[#26282E] bg-[#111215]"
                      : "border-[#E5E4DF] bg-white"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setMobileShowThread(false)}
                      aria-label="Back to conversations"
                      className={`rounded-lg border p-1.5 md:hidden ${
                        isVanishActive
                          ? "border-[#26282E] text-white hover:bg-[#26282E]"
                          : "border-[#E5E4DF] text-[#18191B] hover:bg-[#F5F4F0]"
                      }`}
                    >
                      <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4">
                        <path
                          fillRule="evenodd"
                          d="M17 10a.75.75 0 0 1-.75.75H5.612l4.158 3.96a.75.75 0 1 1-1.04 1.08l-5.5-5.25a.75.75 0 0 1 0-1.08l5.5-5.25a.75.75 0 1 1 1.04 1.08L5.612 9.25H16.25A.75.75 0 0 1 17 10Z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </button>

                    <ProfileAvatar
                      name={activeConversation.participant.name}
                      photoUrl={activeConversation.participant.photoUrl}
                      size="sm"
                    />

                    <div className="min-w-0">
                      <p
                        className={`flex items-center gap-1.5 truncate text-sm font-bold ${
                          isVanishActive ? "text-white" : "text-[#18191B]"
                        }`}
                      >
                        <span className="truncate">
                          {activeConversation.participant.name}
                          {activeConversation.participant.age !== undefined
                            ? `, ${activeConversation.participant.age}`
                            : ""}
                        </span>
                        {isMuted && (
                          <span className="shrink-0 rounded-full bg-[#F0F2F8] px-2 py-0.5 text-[10px] font-bold text-[#5C6066]">
                            Muted
                          </span>
                        )}
                      </p>
                      <p
                        className={`truncate text-xs ${
                          isVanishActive ? "text-white/70" : "text-[#5C6066]"
                        }`}
                      >
                        {activeConversation.participant.location ?? "Nearby"} • Online
                      </p>
                    </div>
                  </div>

                  {/* Right Controls: Voice Call + Video Call + Consolidated Tools/More */}
                  <div className="relative flex items-center gap-2" ref={toolsMenuRef}>
                    <button
                      type="button"
                      onClick={() => setAudioCallOpen(true)}
                      aria-label="Start Voice Call"
                      title="Start Voice Call"
                      className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                        isVanishActive
                          ? "border-[#26282E] bg-[#22242A] text-white hover:bg-[#32353D]"
                          : "border-[#E5E4DF] bg-[#F5F4F0] text-[#18191B] hover:bg-[#E5F0F8]"
                      }`}
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        className="h-4 w-4"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.362 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.338 1.85.573 2.81.7A2 2 0 0 1 22 16.92Z"
                        />
                      </svg>
                    </button>

                    <button
                      type="button"
                      disabled={startingCall}
                      onClick={() => onStartVideoCall(activeConversation)}
                      aria-label="Start Video Call"
                      title="Start Video Call"
                      className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors disabled:opacity-50 ${
                        isVanishActive
                          ? "border-[#26282E] bg-[#22242A] text-white hover:bg-[#32353D]"
                          : "border-[#E5E4DF] bg-[#F5F4F0] text-[#18191B] hover:bg-[#E5F0F8]"
                      }`}
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        className="h-4 w-4"
                      >
                        <rect x="2" y="6" width="14" height="12" rx="2" />
                        <path d="m16 10 6-3v10l-6-3z" />
                      </svg>
                    </button>

                    <button
                      type="button"
                      aria-expanded={toolsOpen}
                      aria-haspopup="menu"
                      aria-label="More options"
                      title="More options"
                      onClick={() => setToolsOpen((prev) => !prev)}
                      className={`flex h-9 w-9 items-center justify-center rounded-full border transition-colors ${
                        isVanishActive
                          ? "border-[#26282E] bg-[#22242A] text-white hover:bg-[#32353D]"
                          : "border-[#E5E4DF] bg-[#F5F4F0] text-[#18191B] hover:bg-[#E5F0F8]"
                      }`}
                    >
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        fill="currentColor"
                        className="h-4 w-4"
                      >
                        <circle cx="12" cy="5" r="1.75" />
                        <circle cx="12" cy="12" r="1.75" />
                        <circle cx="12" cy="19" r="1.75" />
                      </svg>
                    </button>

                    {toolsOpen && (
                      <div
                        role="menu"
                        aria-label="Chat options"
                        className={`absolute right-0 top-12 z-30 w-64 rounded-2xl border p-2 shadow-xl ${
                          isVanishActive
                            ? "border-[#26282E] bg-[#1A1C22] text-white"
                            : "border-[#E5E4DF] bg-white text-[#18191B]"
                        }`}
                      >
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setActiveSideDrawer((prev) =>
                              prev === "ai" ? "none" : "ai"
                            );
                            setToolsOpen(false);
                          }}
                          className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                            isVanishActive
                              ? "hover:bg-[#26282E]"
                              : "hover:bg-[#F5F4F0]"
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4 shrink-0">
                              <path strokeLinecap="round" strokeLinejoin="round" d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z" />
                            </svg>
                            <span>AI Chat Wingman</span>
                          </span>
                          <span className="text-[11px] text-[#5C6066]">
                            {activeSideDrawer === "ai" ? "Close" : "Open →"}
                          </span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setActiveSideDrawer((prev) =>
                              prev === "planner" ? "none" : "planner"
                            );
                            setToolsOpen(false);
                          }}
                          className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                            isVanishActive
                              ? "hover:bg-[#26282E]"
                              : "hover:bg-[#F5F4F0]"
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4 shrink-0">
                              <rect x="3" y="4" width="18" height="18" rx="2" />
                              <path d="M16 2v4M8 2v4M3 10h18" />
                            </svg>
                            <span>Date Planner</span>
                          </span>
                          <span className="text-[11px] text-[#5C6066]">
                            {activeSideDrawer === "planner" ? "Close" : "Plan →"}
                          </span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          disabled={vanishToggling}
                          onClick={() => {
                            setToolsOpen(false);
                            void onToggleVanishMode(
                              activeConversation.id,
                              !isVanishActive
                            );
                          }}
                          className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                            isVanishActive
                              ? "hover:bg-[#26282E]"
                              : "hover:bg-[#F5F4F0]"
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4 shrink-0">
                              <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19" />
                              <line x1="1" y1="1" x2="23" y2="23" />
                            </svg>
                            <span>Vanish Mode</span>
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              isVanishActive
                                ? "bg-[#4F46E5] text-white"
                                : "bg-[#F0F2F8] text-[#1E2246]"
                            }`}
                          >
                            {isVanishActive ? "ON" : "OFF"}
                          </span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setDisappearing24hByConv((prev) => ({
                              ...prev,
                              [activeConversation.id]: !prev[activeConversation.id],
                            }));
                            setToolsOpen(false);
                          }}
                          className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                            isVanishActive
                              ? "hover:bg-[#26282E]"
                              : "hover:bg-[#F5F4F0]"
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4 shrink-0">
                              <circle cx="12" cy="12" r="9" />
                              <path d="M12 7v5l3 2" />
                            </svg>
                            <span>24h Disappearing</span>
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              is24hActive
                                ? "bg-[#1E2246] text-white"
                                : "bg-[#F0F2F8] text-[#1E2246]"
                            }`}
                          >
                            {is24hActive ? "ON" : "OFF"}
                          </span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setActiveSideDrawer((prev) =>
                              prev === "theme" ? "none" : "theme"
                            );
                            setToolsOpen(false);
                          }}
                          className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                            isVanishActive
                              ? "hover:bg-[#26282E]"
                              : "hover:bg-[#F5F4F0]"
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4 shrink-0">
                              <circle cx="13.5" cy="6.5" r=".5" fill="currentColor" />
                              <circle cx="17.5" cy="10.5" r=".5" fill="currentColor" />
                              <circle cx="8.5" cy="7.5" r=".5" fill="currentColor" />
                              <circle cx="6.5" cy="12.5" r=".5" fill="currentColor" />
                              <path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.9 0 1.6-.7 1.6-1.6 0-.4-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6H16c3.3 0 6-2.7 6-6 0-5.2-4.5-8.6-10-8.6Z" />
                            </svg>
                            <span>Chat Theme</span>
                          </span>
                          <span className="text-[11px] text-[#5C6066]">
                            {activeSideDrawer === "theme" ? "Close" : "Style →"}
                          </span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setToolsOpen(false);
                            onPlayGameWithMatch(activeConversation.id);
                          }}
                          className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                            isVanishActive
                              ? "hover:bg-[#26282E]"
                              : "hover:bg-[#F5F4F0]"
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4 shrink-0">
                              <line x1="6" y1="12" x2="10" y2="12" />
                              <line x1="8" y1="10" x2="8" y2="14" />
                              <line x1="15" y1="13" x2="15.01" y2="13" />
                              <line x1="18" y1="11" x2="18.01" y2="11" />
                              <rect x="2" y="6" width="20" height="12" rx="4" />
                            </svg>
                            <span>Play Mini-Game</span>
                          </span>
                          <span className="text-[11px] text-[#5C6066]">Play →</span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            const nextMuted = !isMuted;
                            setMutedByConv((prev) => ({
                              ...prev,
                              [activeConversation.id]: nextMuted,
                            }));
                            setMockConversationMuted(activeConversation.id, nextMuted);
                            setToolsOpen(false);
                          }}
                          className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                            isVanishActive
                              ? "hover:bg-[#26282E]"
                              : "hover:bg-[#F5F4F0]"
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4 shrink-0">
                              <path d="M13.73 21a2 2 0 0 1-3.46 0" />
                              <path d="M18.63 13A17.89 17.89 0 0 1 18 8M6.26 6.26A5.86 5.86 0 0 0 6 8c0 7-3 9-3 9h14" />
                              <line x1="1" y1="1" x2="23" y2="23" />
                            </svg>
                            <span>{isMuted ? "Unmute Notifications" : "Mute Notifications"}</span>
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              isMuted
                                ? "bg-[#1E2246] text-white"
                                : "bg-[#F0F2F8] text-[#1E2246]"
                            }`}
                          >
                            {isMuted ? "MUTED" : "ON"}
                          </span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setToolsOpen(false);
                            setConfirmModal("clear");
                          }}
                          className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                            isVanishActive
                              ? "hover:bg-[#26282E]"
                              : "hover:bg-[#F5F4F0]"
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4 shrink-0">
                              <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                            </svg>
                            <span>Clear Chat</span>
                          </span>
                          <span className="text-[11px] text-[#5C6066]">Reset</span>
                        </button>

                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setToolsOpen(false);
                            if (isBlocked) {
                              setBlockedByConv((prev) => ({
                                ...prev,
                                [activeConversation.id]: false,
                              }));
                              setMockConversationBlocked(activeConversation.id, false);
                            } else {
                              setConfirmModal("block");
                            }
                          }}
                          className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-semibold transition-colors ${
                            isBlocked
                              ? "text-[#1E2246] hover:bg-[#F5F4F0]"
                              : "text-[#DC2626] hover:bg-rose-50"
                          }`}
                        >
                          <span className="flex items-center gap-2.5">
                            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4 shrink-0">
                              <circle cx="12" cy="12" r="9" />
                              <line x1="4.93" y1="4.93" x2="19.07" y2="19.07" />
                            </svg>
                            <span>
                              {isBlocked
                                ? `Unblock ${activeConversation.participant.name}`
                                : `Block ${activeConversation.participant.name}`}
                            </span>
                          </span>
                        </button>

                        {onSimulateIncomingCall && (
                          <button
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setToolsOpen(false);
                              onSimulateIncomingCall(activeConversation);
                            }}
                            className={`flex w-full items-center justify-between gap-2.5 rounded-xl px-3 py-2.5 text-left text-xs font-medium transition-colors ${
                              isVanishActive
                                ? "hover:bg-[#26282E]"
                                : "hover:bg-[#F5F4F0]"
                            }`}
                          >
                            <span className="flex items-center gap-2.5">
                              <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4 shrink-0">
                                <path d="M16 2v6h6M22 2l-6 6" />
                                <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.127.96.362 1.903.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.907.338 1.85.573 2.81.7A2 2 0 0 1 22 16.92Z" />
                              </svg>
                              <span>Simulate Incoming Call</span>
                            </span>
                            <span className="text-[11px] text-[#5C6066]">Test</span>
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </header>

                {/* Vanish Mode Banner OR 24h Disappearing Banner */}
                {isVanishActive && (
                  <div className="flex flex-col items-center gap-2 border-b border-[#2A304A] bg-[#0E1018] px-4 py-3 text-center">
                    <div className="flex flex-wrap items-center justify-center gap-2">
                      <button
                        type="button"
                        disabled={vanishToggling}
                        onClick={() =>
                          void onToggleVanishMode(activeConversation.id, false)
                        }
                        className="rounded-full border border-[#2A304A] bg-[#22283F] px-4 py-1 text-xs font-semibold text-white transition-colors hover:bg-[#2A304A]"
                      >
                        Turn off vanish mode
                      </button>
                      <div className="flex items-center gap-1 rounded-full border border-[#2A304A] bg-[#16182A] p-0.5">
                        {(["30s", "1m", "5m"] as const).map((ttl) => (
                          <button
                            key={ttl}
                            type="button"
                            onClick={() => setVanishTtl(ttl)}
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold transition-colors ${
                              vanishTtl === ttl
                                ? "bg-[#2ED8C8] text-[#0E1018]"
                                : "text-white/75 hover:text-white"
                            }`}
                          >
                            {ttl}
                          </button>
                        ))}
                      </div>
                    </div>
                    <p className="text-[11px] text-[#7DE8E8]">
                      Messages disappear after viewing ({vanishTtl}). Screenshots restricted.
                    </p>
                  </div>
                )}

                {!isVanishActive && is24hActive && (
                  <div className="border-b border-[#E5E4DF] bg-[#E5F0F8] px-4 py-2 text-center text-xs font-medium text-[#18191B]">
                    Disappearing messages are on. Seen messages disappear 24 hours after viewing.
                  </div>
                )}

                {pinnedMessage && (
                  <div className="flex items-center justify-between gap-3 border-b border-[#E5E4DF] bg-[#F8F9FC] px-4 py-2 text-xs">
                    <button
                      type="button"
                      onClick={() =>
                        document
                          .getElementById(`msg-${pinnedMessage.id}`)
                          ?.scrollIntoView({ behavior: "smooth", block: "center" })
                      }
                      className="min-w-0 flex-1 text-left"
                    >
                      <span className="font-bold text-[#1E2246]">Pinned: </span>
                      <span className="truncate text-[#5C6066]">
                        {pinnedMessage.content}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPinnedByConv((prev) => ({
                          ...prev,
                          [activeConversation.id]: null,
                        }));
                        setMockConversationPinnedMessage(
                          activeConversation.id,
                          null
                        );
                      }}
                      className="shrink-0 rounded-md px-2 py-0.5 text-[11px] font-bold text-[#1E2246] hover:bg-[#E5F0F8]"
                    >
                      Unpin
                    </button>
                  </div>
                )}

                {copyBlockedNotice && (
                  <div
                    role="status"
                    className="border-b border-amber-400/30 bg-amber-950/60 px-4 py-1.5 text-center text-[11px] font-medium text-amber-200"
                  >
                    Copying temporary Vanish Mode messages is restricted.
                  </div>
                )}

                {/* Message History */}
                <div
                  onCopy={
                    isVanishActive
                      ? (e) => {
                          e.preventDefault();
                          showCopyRestrictedFeedback();
                        }
                      : undefined
                  }
                  onContextMenu={
                    isVanishActive
                      ? (e) => {
                          e.preventDefault();
                          showCopyRestrictedFeedback();
                        }
                      : undefined
                  }
                  style={
                    isVanishActive
                      ? undefined
                      : activeSavedTheme.id === "custom" &&
                          activeSavedTheme.customWallpaperDataUrl
                        ? {
                            backgroundImage: `url("${activeSavedTheme.customWallpaperDataUrl}")`,
                          }
                        : {
                            backgroundColor: activePresetTheme.canvasBgColor,
                            backgroundImage: activePresetTheme.patternDataUri,
                            backgroundRepeat: "repeat",
                          }
                  }
                  className={`relative flex-1 min-h-0 space-y-3 overflow-y-auto px-4 py-3 ${
                    isVanishActive
                      ? "select-none bg-[#111215]"
                      : activeSavedTheme.id === "custom" &&
                          activeSavedTheme.customWallpaperDataUrl
                        ? "bg-cover bg-center bg-no-repeat"
                        : ""
                  }`}
                >
                  {!isVanishActive &&
                    activeSavedTheme.id === "custom" &&
                    activeSavedTheme.customWallpaperDataUrl &&
                    activeSavedTheme.dimOverlay && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none sticky inset-0 -mx-4 -my-3 h-full w-[calc(100%+2rem)] bg-black/20"
                      />
                    )}
                  {displayedMessages.length === 0 ? (
                    <div
                      className={`flex h-full min-h-[240px] items-center justify-center text-center text-xs ${
                        isVanishActive ? "text-white/65" : "text-[#5C6066]"
                      }`}
                    >
                      {isVanishActive
                        ? `Vanish mode is active. Messages with ${activeConversation.participant.name} disappear when closed.`
                        : `No messages yet. Say hello to ${activeConversation.participant.name}!`}
                    </div>
                  ) : (
                    displayedMessages.map((msg) => {
                      const isMine = msg.senderId === currentUserId;
                      const expMeta = disappearingMeta[msg.id];

                      if (msg.type === "game_result" && msg.gameResult) {
                        return (
                          <div
                            key={msg.id}
                            className="mx-auto max-w-sm rounded-2xl border border-[#E5E4DF] bg-[#F0F2F8] p-3.5 text-center text-[#18191B] shadow-sm"
                          >
                            <p className="text-[11px] font-bold uppercase tracking-wider text-[#1E2246]">
                              {msg.gameResult.gameName} Result
                            </p>
                            {msg.gameResult.scoreLabel && (
                              <p className="mt-1 text-base font-bold text-[#18191B]">
                                {msg.gameResult.scoreLabel}
                              </p>
                            )}
                            <p className="mt-1 text-xs text-[#5C6066]">
                              {msg.gameResult.summary}
                            </p>
                          </div>
                        );
                      }

                      if (msg.type === "date_plan" && msg.datePlan) {
                        return (
                          <div
                            key={msg.id}
                            className={`max-w-md space-y-2.5 rounded-2xl border p-4 shadow-sm ${
                              isMine ? "ml-auto" : "mr-auto"
                            } border-[#E5E4DF] bg-[#F0F2F8] text-[#18191B]`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-[#1E2246]">
                                Date Plan · {msg.datePlan.vibe}
                              </span>
                              <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-[#5C6066]">
                                {msg.datePlan.budget}
                              </span>
                            </div>
                            <p className="text-sm font-bold text-[#18191B]">
                              {msg.datePlan.planTitle}
                            </p>
                            <p className="text-xs text-[#5C6066]">
                              {msg.datePlan.location} · {msg.datePlan.schedule}
                            </p>
                            <ul className="space-y-1.5 pt-1">
                              {msg.datePlan.items.map((stop) => (
                                <li
                                  key={stop.id}
                                  className="rounded-xl border border-[#E5E4DF] bg-white px-3 py-2 text-xs"
                                >
                                  <p className="font-semibold text-[#18191B]">
                                    {stop.activityName}
                                  </p>
                                  <p className="text-[11px] text-[#5C6066]">
                                    {stop.location} · {stop.suggestedTime}
                                  </p>
                                </li>
                              ))}
                            </ul>
                            <div className="flex items-center gap-2 pt-1">
                              <button
                                type="button"
                                onClick={() =>
                                  setPlanStatuses((prev) => ({
                                    ...prev,
                                    [msg.id]: "accepted",
                                  }))
                                }
                                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                                  planStatuses[msg.id] === "accepted"
                                    ? "bg-emerald-600 text-white"
                                    : "bg-[#1E2246] text-white hover:bg-[#151833]"
                                }`}
                              >
                                {planStatuses[msg.id] === "accepted"
                                  ? "Accepted ✓"
                                  : "Accept"}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setPlanStatuses((prev) => ({
                                    ...prev,
                                    [msg.id]: "edit_requested",
                                  }));
                                  setActiveSideDrawer("planner");
                                }}
                                className="rounded-lg border border-[#E5E4DF] bg-white px-3 py-1.5 text-xs font-semibold text-[#18191B] hover:bg-[#F5F4F0]"
                              >
                                {planStatuses[msg.id] === "edit_requested"
                                  ? "Editing..."
                                  : "Suggest Edit"}
                              </button>
                            </div>
                          </div>
                        );
                      }

                      if (msg.type === "sticker" && msg.stickerId) {
                        const sticker =
                          CHAT_STICKERS.find((s) => s.id === msg.stickerId) ??
                          CHAT_STICKERS[0];
                        return (
                          <div
                            key={msg.id}
                            className={`flex flex-col ${
                              isMine ? "items-end" : "items-start"
                            }`}
                          >
                            <div
                              style={{ backgroundColor: sticker.bg }}
                              className="flex h-24 w-24 flex-col items-center justify-center rounded-3xl p-2 shadow-sm"
                            >
                              <span className="text-4xl" aria-hidden="true">
                                {sticker.emoji}
                              </span>
                              <span
                                style={{ color: sticker.accent }}
                                className="mt-1 text-[10px] font-bold"
                              >
                                {sticker.label}
                              </span>
                            </div>
                            <span className="mt-1 px-1 text-[10px] text-[#5C6066]">
                              {formatMessageTime(msg.createdAt)}
                            </span>
                          </div>
                        );
                      }

                      if (msg.type === "photo" && msg.photoDataUrl) {
                        return (
                          <div
                            key={msg.id}
                            className={`flex flex-col ${
                              isMine ? "items-end" : "items-start"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => setLightboxPhoto(msg.photoDataUrl!)}
                              className="overflow-hidden rounded-2xl border border-[#E5E4DF] shadow-sm transition-transform hover:scale-[1.01]"
                            >
                              {/* eslint-disable-next-line @next/next/no-img-element */}
                              <img
                                src={msg.photoDataUrl}
                                alt="Shared chat photo"
                                className="max-h-64 max-w-[240px] rounded-2xl object-cover"
                              />
                            </button>
                            <span className="mt-1 px-1 text-[10px] text-[#5C6066]">
                              {formatMessageTime(msg.createdAt)}
                            </span>
                          </div>
                        );
                      }

                      if (msg.type === "voice") {
                        const isPlaying = playingVoiceId === msg.id;
                        const bars = msg.voiceBars ?? [40, 75, 55, 90, 45, 80, 60, 85, 50, 70, 40, 65];
                        const dur = msg.voiceDurationSec ?? 3;
                        const durLabel = `${Math.floor(dur / 60)}:${String(dur % 60).padStart(2, "0")}`;
                        const isLoveTheme = activeSavedTheme.id === "love_hearts";
                        return (
                          <div
                            id={`msg-${msg.id}`}
                            key={msg.id}
                            className={`group flex flex-col ${
                              isMine ? "items-end" : "items-start"
                            }`}
                          >
                            <div
                              className={`flex items-center gap-3 rounded-full px-3.5 py-2 shadow-sm ${
                                isVanishActive
                                  ? isMine
                                    ? "border border-white/25 bg-[#4F46E5] text-white"
                                    : "border border-white/15 bg-[#22242A] text-white"
                                  : isMine
                                    ? isLoveTheme
                                      ? "border border-white/30 bg-[#831843] text-white"
                                      : "border border-white/30 bg-[#2E305F] text-white"
                                    : isLoveTheme
                                      ? "border border-[#F472B6]/50 bg-white text-[#040515]"
                                      : "border border-[#E2E5EF] bg-white text-[#040515]"
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => handleTogglePlayVoice(msg)}
                                aria-label={isPlaying ? "Pause voice message" : "Play voice message"}
                                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                                  isMine || isVanishActive
                                    ? "bg-white/20 text-white"
                                    : isLoveTheme
                                      ? "bg-[#BE185D] text-white"
                                      : "bg-[#2E305F] text-white"
                                }`}
                              >
                                {isPlaying ? "❚❚" : "▶"}
                              </button>
                              <div className="flex h-6 items-center gap-0.5" aria-hidden="true">
                                {bars.map((h, idx) => (
                                  <span
                                    key={idx}
                                    style={{ height: `${Math.max(20, h)}%` }}
                                    className={`w-1 rounded-full ${
                                      isMine || isVanishActive
                                        ? isPlaying
                                          ? "animate-pulse bg-white"
                                          : "bg-white/90"
                                        : isLoveTheme
                                          ? isPlaying
                                            ? "animate-pulse bg-[#BE185D]"
                                            : "bg-[#BE185D]/80"
                                          : isPlaying
                                            ? "animate-pulse bg-[#2E305F]"
                                            : "bg-[#2E305F]/80"
                                    }`}
                                  />
                                ))}
                              </div>
                              <span
                                className={`text-[11px] font-bold ${
                                  isMine || isVanishActive
                                    ? "text-white"
                                    : "text-[#040515]"
                                }`}
                              >
                                {durLabel}
                              </span>
                            </div>
                            <div className="mt-1 flex items-center gap-2 px-1 text-[10px] text-[#5C6066]">
                              <span>{formatMessageTime(msg.createdAt)}</span>
                              {!isVanishActive && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const nextPin =
                                      activePinnedId === msg.id ? null : msg.id;
                                    setPinnedByConv((prev) => ({
                                      ...prev,
                                      [activeConversation.id]: nextPin,
                                    }));
                                    setMockConversationPinnedMessage(
                                      activeConversation.id,
                                      nextPin
                                    );
                                  }}
                                  className="opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 hover:underline"
                                >
                                  {activePinnedId === msg.id ? "Unpin" : "Pin"}
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      }

                      if (deletedForMeIds[msg.id]) {
                        return null;
                      }

                      const isDeletedForEveryone = Boolean(
                        deletedForEveryoneIds[msg.id]
                      );

                      return (
                        <div
                          id={`msg-${msg.id}`}
                          key={msg.id}
                          className={`group flex flex-col ${
                            isMine ? "items-end" : "items-start"
                          }`}
                        >
                          <div
                            style={
                              !isDeletedForEveryone && !isVanishActive && isMine
                                ? {
                                    backgroundColor:
                                      activeSavedTheme.id === "love_hearts"
                                        ? "#BE185D"
                                        : activeSavedTheme.id === "cute_cats"
                                          ? "#334155"
                                          : activeSavedTheme.id === "midnight_sky"
                                            ? "#2563EB"
                                            : activeSavedTheme.id === "mint_breeze"
                                              ? "#0F766E"
                                              : activeSavedTheme.id === "sunset_peach"
                                                ? "#C2410C"
                                                : "#1C2134",
                                    color: "#FFFFFF",
                                  }
                                : undefined
                            }
                            className={`max-w-[82%] whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-sm leading-relaxed shadow-sm sm:max-w-[70%] ${
                              isDeletedForEveryone
                                ? "rounded-br-sm border border-[#E2E5EF] bg-[#F4F3F0] italic text-[#545A67]"
                                : isVanishActive
                                  ? isMine
                                    ? "rounded-br-sm bg-[#22283F] text-white"
                                    : "rounded-bl-sm bg-[#16182A] text-white"
                                  : isMine
                                    ? "rounded-br-sm border border-black/10 text-white"
                                    : activeSavedTheme.id === "midnight_sky"
                                      ? "rounded-bl-sm border border-white/10 bg-[#1E293B] text-white"
                                      : "rounded-bl-sm border border-[#E2E5EF] bg-white text-[#1C2134]"
                            }`}
                          >
                            {isDeletedForEveryone
                              ? "🚫 This message was deleted"
                              : msg.content}
                          </div>
                          <div
                            className={`mt-1 flex items-center gap-1.5 px-1 text-[10px] ${
                              isVanishActive
                                ? "text-white/60"
                                : activeSavedTheme.id === "custom"
                                  ? "rounded bg-white/75 px-1.5 text-[#1C2134]"
                                  : activePresetTheme.timestampClass
                            }`}
                          >
                            {msg.createdAt && (
                              <span>{formatMessageTime(msg.createdAt)}</span>
                            )}
                            {!isVanishActive && !isDeletedForEveryone && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const nextPin =
                                      activePinnedId === msg.id ? null : msg.id;
                                    setPinnedByConv((prev) => ({
                                      ...prev,
                                      [activeConversation.id]: nextPin,
                                    }));
                                    setMockConversationPinnedMessage(
                                      activeConversation.id,
                                      nextPin
                                    );
                                  }}
                                  className="opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 hover:underline"
                                >
                                  {activePinnedId === msg.id ? "· Unpin" : "· Pin"}
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDeleteModalMsg({ id: msg.id, isMine })
                                  }
                                  className="opacity-0 transition-opacity group-hover:opacity-100 focus:opacity-100 hover:text-rose-600 hover:underline"
                                >
                                  · Delete
                                </button>
                              </>
                            )}
                            {isVanishActive && <span>· Ephemeral</span>}
                            {!isVanishActive && is24hActive && expMeta && (
                              <span>· {formatRemainingHours(expMeta.expiresAt, nowTick)}</span>
                            )}
                            {isMine && (
                              <span
                                className={
                                  msg.status === "failed"
                                    ? "font-bold text-rose-500"
                                    : msg.status === "sending"
                                      ? "text-[#7C8493]"
                                      : "font-bold text-[#2ED8C8]"
                                }
                              >
                                {msg.status === "sending"
                                  ? "· Sending..."
                                  : msg.status === "failed"
                                    ? "· Failed"
                                    : "✓✓"}
                              </span>
                            )}
                            {isMine &&
                              msg.status === "failed" &&
                              msg.clientMessageId &&
                              onRetryMessage && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onRetryMessage(
                                      activeConversation.id,
                                      msg.clientMessageId!
                                    )
                                  }
                                  className="font-semibold underline underline-offset-2"
                                >
                                  Retry
                                </button>
                              )}
                          </div>
                        </div>
                      );
                    })
                  )}

                  {partnerTypingLabel && (
                    <div
                      aria-live="polite"
                      className="inline-flex items-center gap-2 rounded-full border border-[#E5E4DF] bg-white px-3 py-1.5 text-xs text-[#5C6066] shadow-sm"
                    >
                      <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#1E2246]" />
                      <span>{partnerTypingLabel} is typing...</span>
                    </div>
                  )}

                  <div ref={messagesEndRef} />
                </div>

                {/* Clean Bottom Composer with Photo, Voice & Sticker */}
                <div
                  className={`relative shrink-0 border-t px-3.5 py-2.5 pb-[max(0.625rem,env(safe-area-inset-bottom))] ${
                    isVanishActive
                      ? "border-[#26282E] bg-[#111215]"
                      : "border-[#E5E4DF] bg-white"
                  }`}
                >
                  {/* Floating Sticker Tray */}
                  {stickerTrayOpen && (
                    <div className="absolute bottom-full left-3 right-3 z-30 mb-2 max-w-sm rounded-2xl border border-[#E5E4DF] bg-white p-3 shadow-xl">
                      <input
                        type="search"
                        value={stickerSearch}
                        onChange={(e) => setStickerSearch(e.target.value)}
                        placeholder="Search stickers (love, hug, cute, kiss...)"
                        aria-label="Search stickers"
                        className="mb-2.5 w-full rounded-xl border border-[#E5E4DF] bg-[#F5F4F0] px-3 py-1.5 text-xs text-[#18191B] focus:border-[#1E2246] focus:bg-white focus:outline-none"
                      />
                      <div className="grid h-56 grid-cols-4 gap-2 overflow-y-auto pr-1">
                        {filteredStickers.map((stk) => (
                          <button
                            key={stk.id}
                            type="button"
                            onClick={() => handleSendSticker(stk.id, stk.label)}
                            style={{ backgroundColor: stk.bg }}
                            className="flex flex-col items-center justify-center rounded-xl p-2 transition-transform hover:scale-105"
                          >
                            <span className="text-2xl" aria-hidden="true">
                              {stk.emoji}
                            </span>
                            <span className="mt-0.5 truncate text-[10px] font-bold text-[#18191B]">
                              {stk.label}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Pending Photo Preview */}
                  {pendingPhoto && (
                    <div className="mb-2 flex items-center gap-3 rounded-2xl border border-[#E5E4DF] bg-[#F5F4F0] p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={pendingPhoto}
                        alt="Pending attachment preview"
                        className="h-14 w-14 rounded-xl object-cover"
                      />
                      <p className="flex-1 text-xs font-bold text-[#18191B]">
                        Photo ready to send
                      </p>
                      <button
                        type="button"
                        onClick={() => setPendingPhoto(null)}
                        className="rounded-lg px-2.5 py-1 text-xs font-bold text-rose-600 hover:bg-rose-50"
                      >
                        Remove
                      </button>
                    </div>
                  )}

                  {draftError && (
                    <p
                      role="alert"
                      className="mb-2 text-xs font-medium text-rose-500"
                    >
                      {draftError}
                    </p>
                  )}

                  <input
                    ref={photoInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    className="hidden"
                    onChange={(e) => {
                      void handlePickPhoto(e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />

                  {isBlocked ? (
                    <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[#E5E4DF] bg-[#F5F4F0] px-4 py-2.5 text-xs">
                      <span className="font-bold text-[#18191B]">
                        You blocked {activeConversation.participant.name}.
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setBlockedByConv((prev) => ({
                            ...prev,
                            [activeConversation.id]: false,
                          }));
                          setMockConversationBlocked(
                            activeConversation.id,
                            false
                          );
                        }}
                        className="rounded-lg bg-[#1E2246] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#151833]"
                      >
                        Unblock
                      </button>
                    </div>
                  ) : isRecording ? (
                    <div className="flex items-center justify-between gap-3 rounded-2xl border border-rose-300 bg-rose-50 px-4 py-2">
                      <div className="flex items-center gap-2.5">
                        <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-rose-600" />
                        <span className="text-xs font-bold text-rose-700">
                          Recording {Math.floor(recordingSeconds / 60)}:
                          {String(recordingSeconds % 60).padStart(2, "0")}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleCancelRecording}
                          aria-label="Cancel recording"
                          className="flex h-9 w-9 items-center justify-center rounded-full border border-rose-200 bg-white text-sm font-bold text-rose-700 hover:bg-rose-100"
                        >
                          ×
                        </button>
                        <button
                          type="button"
                          onClick={handleSendRecording}
                          aria-label="Send voice message"
                          className="flex h-9 w-9 items-center justify-center rounded-full bg-[#1E2246] text-sm font-bold text-white hover:bg-[#151833]"
                        >
                          ↑
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                      <button
                        type="button"
                        onClick={() => photoInputRef.current?.click()}
                        aria-label="Send photo"
                        title="Send photo"
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors ${
                          isVanishActive
                            ? "bg-[#22242A] text-white hover:bg-[#32353D]"
                            : "bg-[#F5F4F0] text-[#18191B] hover:bg-[#E5F0F8]"
                        }`}
                      >
                        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                          <rect x="3" y="3" width="18" height="18" rx="3" />
                          <circle cx="8.5" cy="8.5" r="1.5" />
                          <path d="m21 15-5-5L5 21" />
                        </svg>
                      </button>

                      <button
                        type="button"
                        onClick={() => setStickerTrayOpen((prev) => !prev)}
                        aria-label="Open sticker picker"
                        title="Stickers"
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors ${
                          stickerTrayOpen
                            ? "bg-[#1E2246] text-white"
                            : isVanishActive
                              ? "bg-[#22242A] text-white hover:bg-[#32353D]"
                              : "bg-[#F5F4F0] text-[#18191B] hover:bg-[#E5F0F8]"
                        }`}
                      >
                        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                          <circle cx="12" cy="12" r="9" />
                          <path d="M8 14s1.5 2 4 2 4-2 4-2" />
                          <line x1="9" y1="9" x2="9.01" y2="9" />
                          <line x1="15" y1="9" x2="15.01" y2="9" />
                        </svg>
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleStartRecording()}
                        aria-label="Record voice message"
                        title="Voice message"
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors ${
                          isVanishActive
                            ? "bg-[#22242A] text-white hover:bg-[#32353D]"
                            : "bg-[#F5F4F0] text-[#18191B] hover:bg-[#E5F0F8]"
                        }`}
                      >
                        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="h-4 w-4">
                          <rect x="9" y="2" width="6" height="12" rx="3" />
                          <path d="M5 10a7 7 0 0 0 14 0M12 17v5M8 22h8" />
                        </svg>
                      </button>

                      <div
                        className={`flex min-w-0 min-h-[44px] max-h-28 flex-1 items-center rounded-2xl border px-3.5 py-2 transition-colors ${
                          isVanishActive
                            ? "border-[#26282E] bg-[#22242A] focus-within:border-[#4F46E5]"
                            : "border-[#1E2246]/30 bg-white focus-within:border-[#1E2246]"
                        }`}
                      >
                        <textarea
                          ref={composerRef}
                          rows={1}
                          value={draft}
                          onChange={(e) => {
                            handleDraftChange(e.target.value);
                            e.currentTarget.style.height = "auto";
                            e.currentTarget.style.height = `${Math.min(
                              e.currentTarget.scrollHeight,
                              96
                            )}px`;
                          }}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" && !e.shiftKey) {
                              e.preventDefault();
                              handleSend();
                            }
                          }}
                          placeholder={
                            isVanishActive
                              ? `Message ${activeConversation.participant.name} (Vanish)...`
                              : `Message ${activeConversation.participant.name}...`
                          }
                          aria-label="Message input"
                          className={`min-w-0 flex-1 max-h-24 w-full resize-none overflow-y-auto bg-transparent text-sm leading-5 focus:outline-none ${
                            isVanishActive
                              ? "text-white placeholder:text-white/50"
                              : "text-[#18191B] placeholder:text-[#5C6066]"
                          }`}
                        />
                      </div>

                      <button
                        type="button"
                        onClick={handleSend}
                        className={`h-10 shrink-0 rounded-full px-4 sm:px-5 text-sm font-semibold transition-colors ${
                          isVanishActive
                            ? "bg-white text-[#111215] hover:bg-white/90"
                            : "bg-[#1E2246] text-white hover:bg-[#151833]"
                        }`}
                      >
                        Send
                      </button>
                    </div>
                  )}
                </div>
              </section>

              {/* Unified Right-Hand Side Drawer: AI Assistant, Date Planner, or Chat Theme */}
              {activeSideDrawer !== "none" && (
                <div className="fixed inset-x-0 bottom-0 z-40 max-h-[80dvh] overflow-y-auto rounded-t-2xl border-t border-[#E5E4DF] bg-white pb-[env(safe-area-inset-bottom)] shadow-2xl md:static md:inset-auto md:z-auto md:h-full md:max-h-none md:w-[300px] md:shrink-0 md:rounded-none md:border-l md:border-t-0 md:pb-0 md:shadow-none lg:w-[330px]">
                  {activeSideDrawer === "ai" ? (
                    <AiAssistantPanel
                      conversation={activeConversation}
                      currentUserId={currentUserId}
                      onInsertSuggestion={(text) => {
                        setDraft(text);
                        setDraftError(null);
                      }}
                      onClose={() => setActiveSideDrawer("none")}
                    />
                  ) : activeSideDrawer === "planner" ? (
                    <DatePlannerDrawer
                      conversationId={activeConversation.id}
                      matchName={activeConversation.participant.name}
                      initialLocation={activeConversation.participant.location}
                      onSharePlan={(plan) => {
                        onSendMessage(
                          activeConversation.id,
                          `Date Plan: ${plan.planTitle} (${plan.schedule})`,
                          {
                            type: "date_plan",
                            datePlan: plan,
                            isEphemeral: isVanishActive,
                          }
                        );
                      }}
                      onClose={() => setActiveSideDrawer("none")}
                    />
                  ) : (
                    <ChatThemeDrawer
                      matchName={activeConversation.participant.name}
                      currentTheme={activeSavedTheme}
                      onSelectTheme={(nextTheme) => {
                        setChatThemeMap(
                          writeChatThemeForConversation(
                            activeConversation.id,
                            nextTheme
                          )
                        );
                      }}
                      onClose={() => setActiveSideDrawer("none")}
                    />
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {audioCallOpen && activeConversation && (
        <AudioCallOverlay
          partnerName={activeConversation.participant.name}
          partnerPhotoUrl={activeConversation.participant.photoUrl}
          onEndCall={() => setAudioCallOpen(false)}
        />
      )}

      {/* WhatsApp-Style Delete Message Modal */}
      {deleteModalMsg && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Delete message"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0E1018]/60 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-xs space-y-3 rounded-3xl border border-[#B8DDF0] bg-white p-5 shadow-2xl">
            <h3 className="text-base font-bold text-[#1C2134]">
              Delete message?
            </h3>
            <div className="space-y-2">
              <button
                type="button"
                onClick={() => {
                  setDeletedForMeIds((prev) => ({
                    ...prev,
                    [deleteModalMsg.id]: true,
                  }));
                  setDeleteModalMsg(null);
                }}
                className="w-full rounded-xl border border-[#E2E5EF] bg-[#FBFBFB] px-4 py-2.5 text-left text-xs font-semibold text-[#1C2134] hover:bg-[#E8F4F8]"
              >
                Delete for me
              </button>
              {deleteModalMsg.isMine && (
                <button
                  type="button"
                  onClick={() => {
                    setDeletedForEveryoneIds((prev) => ({
                      ...prev,
                      [deleteModalMsg.id]: true,
                    }));
                    setDeleteModalMsg(null);
                  }}
                  className="w-full rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-left text-xs font-semibold text-rose-700 hover:bg-rose-100"
                >
                  Delete for everyone
                </button>
              )}
              <button
                type="button"
                onClick={() => setDeleteModalMsg(null)}
                className="w-full rounded-xl px-4 py-2 text-center text-xs font-semibold text-[#545A67] hover:bg-[#F4F3F0]"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {lightboxPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Photo preview"
          onClick={() => setLightboxPhoto(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxPhoto}
            alt="Full size chat photo"
            className="max-h-[85dvh] max-w-full rounded-2xl object-contain"
          />
        </div>
      )}

      {confirmModal && activeConversation && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            confirmModal === "block"
              ? `Block ${activeConversation.participant.name}`
              : "Clear chat"
          }
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4"
        >
          <div className="w-full max-w-sm rounded-3xl border border-[#E5E4DF] bg-white p-6 shadow-xl">
            <h3 className="text-base font-bold text-[#18191B]">
              {confirmModal === "block"
                ? `Block ${activeConversation.participant.name}?`
                : "Clear all messages in this chat?"}
            </h3>
            <p className="mt-1.5 text-xs text-[#5C6066]">
              {confirmModal === "block"
                ? "They won't be able to message you in this thread until you unblock them."
                : "This removes all messages and pinned notes in this conversation."}
            </p>
            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmModal(null)}
                className="min-h-[40px] rounded-xl border border-[#E5E4DF] bg-[#F5F4F0] px-4 text-xs font-bold text-[#18191B] hover:bg-[#E5F0F8]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  if (confirmModal === "block") {
                    setBlockedByConv((prev) => ({
                      ...prev,
                      [activeConversation.id]: true,
                    }));
                    setMockConversationBlocked(activeConversation.id, true);
                  } else {
                    setClearedConvIds((prev) => ({
                      ...prev,
                      [activeConversation.id]: true,
                    }));
                    setPinnedByConv((prev) => ({
                      ...prev,
                      [activeConversation.id]: null,
                    }));
                    clearMockConversationMessages(activeConversation.id);
                  }
                  setConfirmModal(null);
                }}
                className="min-h-[40px] rounded-xl bg-rose-600 px-4 text-xs font-bold text-white hover:bg-rose-700"
              >
                {confirmModal === "block" ? "Confirm Block" : "Clear Chat"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
