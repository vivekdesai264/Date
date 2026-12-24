"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ArrowUp,
  ArrowUpRight,
  BellOff,
  CalendarHeart,
  Check,
  ChevronRight,
  Copy,
  CornerUpLeft,
  CreditCard,
  EyeOff,
  Flag,
  Gamepad2,
  Heart,
  ImagePlus,
  MapPin,
  Mic,
  MoreVertical,
  Music,
  Palette,
  Phone,
  Plus,
  ShieldAlert,
  ShieldBan,
  ShieldCheck,
  Sparkles,
  Timer,
  Trash2,
  UserX,
  Video,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { AiCoachPanel } from "@/components/chat/AiCoachPanel";
import {
  MeetupPinCard,
  MeetupPinComposerModal,
} from "@/components/chat/MeetupPinCard";
import {
  PhotoAttachmentPreviewModal,
  prepareResizedChatPhoto,
  type PreparedPhotoAttachment,
} from "@/components/chat/PhotoAttachment";
import {
  VoiceMessageBubble,
  formatVoiceDuration,
} from "@/components/chat/VoiceMessageBubble";
import { useVoiceRecorder } from "@/components/chat/useVoiceRecorder";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { AudioCallOverlay } from "@/components/home/workspace/AudioCallOverlay";
import { ChatThemeDrawer } from "@/components/home/workspace/ChatThemeDrawer";
import { ReportDialog } from "@/components/safety/ReportDialog";
import { SosOverlay } from "@/components/safety/SosOverlay";
import { UnmatchDialog } from "@/components/safety/UnmatchDialog";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import { useBillingStatus } from "@/components/v2/SubscriptionLinkPill";
import {
  readChatThemeMap,
  writeChatThemeForConversation,
  type SavedChatTheme,
} from "@/lib/chat/chatThemes";
import { registerDevFixturesOnWindow } from "@/lib/dev/testFixtures";
import {
  addClearedChatIdV2,
  addDeletedForMeMessageIdsV2,
  addUnmatchedRecordV2,
  blockUserV2,
  isConversationUnmatchedV2,
  readBlockedUsersV2,
  readClearedChatIdsV2,
  readDatePlansV2,
  readDeletedForMeMessageIdsV2,
  readExpiredConversationsV2,
  readGameSummariesV2,
  readMutedChatIdsV2,
  readPendingChatDraftV2,
  readUnmatchedRecordsV2,
  removeClearedChatIdV2,
  toggleMutedChatIdV2,
  unblockUserV2,
  writeDatePlanV2,
  writeExpiredConversationsV2,
  writePendingChatDraftV2,
  type BlockedUserV2,
  type DatePlanRecordV2,
  type ExpiredConversationV2,
  type GameRoundSummaryV2,
} from "@/lib/v2/date2V2State";
import {
  chatService,
  type ChatConversation,
  type ChatMessage,
  type ChatMessageReplyPayload,
  type ChatSocketConnection,
  type MeetupPinChatPayload,
} from "@/services/chat/chatService";
import {
  addMockConversationFromMatch,
  deleteMockMessagesForEveryone,
  unmatchMockConversation,
} from "@/services/chat/mockChatService";

type ChatSheetMode =
  | "none"
  | "tools"
  | "ai_coach"
  | "vanish_confirm"
  | "capture_limits"
  | "delete_confirm"
  | "theme"
  | "mute_confirm"
  | "clear_confirm"
  | "block_confirm";

const VANISH_EPHEMERAL_STORAGE_KEY = "date2_vanish_ephemeral_buffer";

function formatMessageTime(iso?: string): string {
  if (!iso) return "Just now";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "Just now";
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function ChatsViewV2() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedId = searchParams.get("id");
  const requestedFirstMove = searchParams.get("firstMove") === "1";

  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [expiredList, setExpiredList] = useState<ExpiredConversationV2[]>([]);
  const [selectedConvId, setSelectedConvId] = useState<string | null>(
    requestedId
  );
  const [mobileShowThread, setMobileShowThread] = useState<boolean>(
    Boolean(requestedId)
  );
  const [selectedExpiredId, setSelectedExpiredId] = useState<string | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [chatSearch, setChatSearch] = useState("");
  const [sheetMode, setSheetMode] = useState<ChatSheetMode>("none");
  const [chatThemeMap, setChatThemeMap] = useState<
    Record<string, SavedChatTheme>
  >({});
  const [mutedIds, setMutedIds] = useState<string[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<BlockedUserV2[]>([]);
  const { summaryLabel } = useBillingStatus();

  const [firstMoveOpen, setFirstMoveOpen] = useState(requestedFirstMove);
  const [vanishOn, setVanishOn] = useState(false);
  const [vanishExpired, setVanishExpired] = useState(false);
  const [screenshotDetected, setScreenshotDetected] = useState(false);
  const [copyBlockedNotice, setCopyBlockedNotice] = useState(false);
  const [vanishMessages, setVanishMessages] = useState<
    {
      id: string;
      fromSelf: boolean;
      text: string;
      createdAt: string;
      type?: "text" | "voice" | "photo" | "meetup_pin";
      voiceUrl?: string;
      voiceDurationSec?: number;
      voiceBars?: number[];
      photoDataUrl?: string;
      meetupPin?: MeetupPinChatPayload;
    }[]
  >([]);

  const [simulateOffline, setSimulateOffline] = useState(false);
  const [failedMessages, setFailedMessages] = useState<
    Record<string, { id: string; text: string }[]>
  >({});

  const [datePlan, setDatePlan] = useState<DatePlanRecordV2 | null>(null);
  const [latestGame, setLatestGame] = useState<GameRoundSummaryV2 | null>(null);
  const [showAllGameAnswers, setShowAllGameAnswers] = useState(false);
  const [deletedForMeIds, setDeletedForMeIds] = useState<string[]>([]);
  const [selectedMsgIds, setSelectedMsgIds] = useState<string[]>([]);
  const [replyToMsg, setReplyToMsg] = useState<ChatMessageReplyPayload | null>(
    null
  );
  const [vanishTtlSec, setVanishTtlSec] = useState<10 | 30 | 60>(30);
  const [copyToast, setCopyToast] = useState<string | null>(null);
  const [voiceCallOpen, setVoiceCallOpen] = useState(false);
  const [sosOpen, setSosOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [unmatchOpen, setUnmatchOpen] = useState(false);
  const [meetupPinOpen, setMeetupPinOpen] = useState(false);
  const [pendingPhoto, setPendingPhoto] =
    useState<PreparedPhotoAttachment | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [sendingPhoto, setSendingPhoto] = useState(false);
  const [lightboxPhoto, setLightboxPhoto] = useState<string | null>(null);
  const {
    isRecording,
    elapsedSec: recordingSec,
    isSimulated: isSimulatedMic,
    startRecording,
    cancelRecording,
    finishRecording,
  } = useVoiceRecorder();
  const streamRef = useRef<ChatSocketConnection | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const messageScrollRef = useRef<HTMLDivElement | null>(null);
  const composerInputRef = useRef<HTMLInputElement | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const clearEphemeralVanishData = useCallback(() => {
    setVanishMessages([]);
    setVanishExpired(false);
    setScreenshotDetected(false);
    setCopyBlockedNotice(false);
    if (typeof window !== "undefined") {
      try {
        window.sessionStorage.removeItem(VANISH_EPHEMERAL_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
    }
  }, []);

  const exitVanishMode = useCallback(() => {
    setVanishOn(false);
    clearEphemeralVanishData();
  }, [clearEphemeralVanishData]);

  const enterVanishMode = useCallback(() => {
    setVanishOn(true);
    setVanishExpired(false);
    setScreenshotDetected(false);
    setCopyBlockedNotice(false);
    setVanishMessages([
      {
        id: "vm-seed-1",
        fromSelf: false,
        text: "Want to surprise them with the plan?",
        createdAt: new Date().toISOString(),
      },
      {
        id: "vm-seed-2",
        fromSelf: true,
        text: "Yes, let’s keep it between us.",
        createdAt: new Date().toISOString(),
      },
    ]);
  }, []);

  const loadConversations = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setLoadError(null);
      try {
        const res = await chatService.getConversations(signal);
        const unmatched = readUnmatchedRecordsV2();
        const list = (res.conversations ?? []).filter(
          (c) => !isConversationUnmatchedV2(c, unmatched)
        );
        const clearedIds = readClearedChatIdsV2();
        const hydratedList = list.map((c) =>
          clearedIds.includes(c.id)
            ? { ...c, messages: [], lastMessage: "Chat cleared", unreadCount: 0 }
            : c
        );
        setConversations(hydratedList);
        setExpiredList(readExpiredConversationsV2());
        setChatThemeMap(readChatThemeMap());
        setMutedIds(readMutedChatIdsV2());
        setBlockedUsers(readBlockedUsersV2());
        setDeletedForMeIds(readDeletedForMeMessageIdsV2());

        setSelectedConvId((prev) => {
          if (requestedId && list.some((c) => c.id === requestedId)) {
            return requestedId;
          }
          if (prev && list.some((c) => c.id === prev)) return prev;
          return list[0]?.id ?? null;
        });
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setLoadError("Unable to load conversations right now.");
      } finally {
        setLoading(false);
      }
    },
    [requestedId]
  );

  useEffect(() => {
    registerDevFixturesOnWindow();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadConversations(controller.signal);

    const conn = chatService.connectStream({
      onStatusChange: () => {
        // Stream lifecycle handled silently
      },
      onEvent: (event) => {
        if (event.type === "message") {
          setConversations((prev) =>
            prev.map((c) => {
              if (c.id !== event.message.conversationId) return c;
              const exists = (c.messages ?? []).some(
                (m) => m.id === event.message.id
              );
              if (exists) return c;
              return {
                ...c,
                messages: [...(c.messages ?? []), event.message],
                lastMessage: event.message.content,
                lastMessageAt: event.message.createdAt,
              };
            })
          );
        } else if (event.type === "message_ack") {
          setConversations((prev) =>
            prev.map((c) => ({
              ...c,
              messages: (c.messages ?? []).map((m) =>
                m.clientMessageId === event.clientMessageId
                  ? { ...m, id: event.messageId, status: "sent" }
                  : m
              ),
            }))
          );
        }
      },
    });
    streamRef.current = conn;

    return () => {
      controller.abort();
      conn.close();
      streamRef.current = null;
      clearEphemeralVanishData();
    };
  }, [loadConversations, clearEphemeralVanishData]);

  useEffect(() => {
    if (requestedId) {
      setSelectedConvId(requestedId);
      setMobileShowThread(true);
      setSelectedExpiredId(null);
    }
    setFirstMoveOpen(requestedFirstMove);
  }, [requestedId, requestedFirstMove]);

  useEffect(() => {
    const pending = readPendingChatDraftV2();
    if (
      pending &&
      (!pending.conversationId || pending.conversationId === selectedConvId)
    ) {
      setDraft(pending.text);
      writePendingChatDraftV2(null);
    }

    if (selectedConvId) {
      const plans = readDatePlansV2();
      setDatePlan(plans[selectedConvId] ?? null);
    }

    const games = readGameSummariesV2();
    setLatestGame(games[0] ?? null);
  }, [selectedConvId]);

  // Clear Vanish Mode messages and active recording whenever switching threads
  useEffect(() => {
    exitVanishMode();
    cancelRecording();
    setSelectedMsgIds([]);
    setReplyToMsg(null);
  }, [selectedConvId, exitVanishMode, cancelRecording]);

  // Auto-expire Vanish Mode messages after selected TTL
  useEffect(() => {
    if (!vanishOn || vanishExpired || vanishMessages.length === 0) return;
    const timer = setTimeout(() => {
      setVanishExpired(true);
    }, vanishTtlSec * 1000);
    return () => clearTimeout(timer);
  }, [vanishOn, vanishExpired, vanishMessages.length, vanishTtlSec]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === selectedConvId) ?? null,
    [conversations, selectedConvId]
  );

  const activeExpired = useMemo(
    () => expiredList.find((e) => e.id === selectedExpiredId) ?? null,
    [expiredList, selectedExpiredId]
  );

  const activeFailedCount = activeConversation
    ? (failedMessages[activeConversation.id] ?? []).length
    : 0;

  // Keep message list smoothly scrolled to latest message
  useEffect(() => {
    const el = messageScrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [
    selectedConvId,
    activeConversation?.messages?.length,
    vanishMessages.length,
    vanishOn,
    datePlan?.id,
    latestGame?.id,
    activeFailedCount,
    showAllGameAnswers,
  ]);

  // Best-effort client-side deterrence for PrintScreen when Vanish Mode is active.
  useEffect(() => {
    if (!vanishOn) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "PrintScreen") {
        setScreenshotDetected(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [vanishOn]);

  const partner = activeConversation?.participant;
  const isMuted = activeConversation
    ? mutedIds.includes(activeConversation.id)
    : false;
  const isBlocked = partner
    ? blockedUsers.some((u) => u.id === partner.id)
    : false;

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend ?? draft).trim();
    if (!text || !activeConversation || isBlocked) return;

    if (vanishOn) {
      setVanishExpired(false);
      setVanishMessages((prev) => [
        ...prev,
        {
          id: `vm-${Date.now()}`,
          fromSelf: true,
          text,
          createdAt: new Date().toISOString(),
        },
      ]);
      setDraft("");
      return;
    }

    if (simulateOffline) {
      const failedId = `fail-${Date.now()}`;
      setFailedMessages((prev) => ({
        ...prev,
        [activeConversation.id]: [
          ...(prev[activeConversation.id] ?? []),
          { id: failedId, text },
        ],
      }));
      setDraft("");
      return;
    }

    setDraft("");
    setFirstMoveOpen(false);
    removeClearedChatIdV2(activeConversation.id);

    const activeReply = replyToMsg ?? undefined;
    setReplyToMsg(null);

    const clientMessageId = `cli-${Date.now()}`;
    const optimistic: ChatMessage = {
      id: clientMessageId,
      clientMessageId,
      conversationId: activeConversation.id,
      senderId: "current-user",
      content: text,
      replyTo: activeReply,
      createdAt: new Date().toISOString(),
      status: "sending",
    };

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              messages: [...(c.messages ?? []), optimistic],
              lastMessage: text,
              lastMessageAt: optimistic.createdAt,
            }
          : c
      )
    );

    const dispatched = streamRef.current?.sendMessage({
      conversationId: activeConversation.id,
      content: text,
      clientMessageId,
      type: "text",
      replyTo: activeReply,
    });

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              messages: (c.messages ?? []).map((m) =>
                m.id === clientMessageId
                  ? { ...m, status: dispatched ? "sent" : "sending" }
                  : m
              ),
            }
          : c
      )
    );
  };

  const handleSendVoiceNote = async () => {
    const recorded = await finishRecording();
    if (!recorded || !activeConversation || isBlocked) return;

    const now = new Date().toISOString();
    const voiceLabel = `Voice message (${recorded.voiceDurationSec}s)`;

    if (vanishOn) {
      setVanishExpired(false);
      setVanishMessages((prev) => [
        ...prev,
        {
          id: `vm-voice-${Date.now()}`,
          fromSelf: true,
          text: voiceLabel,
          createdAt: now,
          type: "voice",
          voiceUrl: recorded.voiceUrl,
          voiceDurationSec: recorded.voiceDurationSec,
          voiceBars: recorded.voiceBars,
        },
      ]);
      return;
    }

    if (simulateOffline) {
      const failedId = `fail-${Date.now()}`;
      setFailedMessages((prev) => ({
        ...prev,
        [activeConversation.id]: [
          ...(prev[activeConversation.id] ?? []),
          { id: failedId, text: voiceLabel },
        ],
      }));
      return;
    }

    setFirstMoveOpen(false);
    removeClearedChatIdV2(activeConversation.id);

    const clientMessageId = `cli-voice-${Date.now()}`;
    const optimistic: ChatMessage = {
      id: clientMessageId,
      clientMessageId,
      conversationId: activeConversation.id,
      senderId: "current-user",
      content: voiceLabel,
      type: "voice",
      voiceUrl: recorded.voiceUrl,
      voiceDurationSec: recorded.voiceDurationSec,
      voiceBars: recorded.voiceBars,
      createdAt: now,
      status: "sending",
    };

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              messages: [...(c.messages ?? []), optimistic],
              lastMessage: voiceLabel,
              lastMessageAt: now,
            }
          : c
      )
    );

    const dispatched = streamRef.current?.sendMessage({
      conversationId: activeConversation.id,
      content: voiceLabel,
      clientMessageId,
      type: "voice",
      voiceUrl: recorded.voiceUrl,
      voiceDurationSec: recorded.voiceDurationSec,
      voiceBars: recorded.voiceBars,
    });

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              messages: (c.messages ?? []).map((m) =>
                m.id === clientMessageId
                  ? { ...m, status: dispatched ? "sent" : "sending" }
                  : m
              ),
            }
          : c
      )
    );
  };

  const handleRetryFailed = async (failedId: string, text: string) => {
    if (!activeConversation) return;
    setSimulateOffline(false);
    setFailedMessages((prev) => ({
      ...prev,
      [activeConversation.id]: (prev[activeConversation.id] ?? []).filter(
        (f) => f.id !== failedId
      ),
    }));
    await handleSend(text);
  };

  const handleVoteStop = (stopId: string) => {
    if (!datePlan) return;
    const updated: DatePlanRecordV2 = {
      ...datePlan,
      stops: datePlan.stops.map((s) => {
        if (s.id !== stopId) return s;
        const alreadyVoted = s.votes.includes("you");
        return {
          ...s,
          votes: alreadyVoted
            ? s.votes.filter((v) => v !== "you")
            : [...s.votes, "you"],
        };
      }),
    };
    setDatePlan(updated);
    writeDatePlanV2(updated);
  };

  const handleAcceptPlan = () => {
    if (!datePlan || !activeConversation) return;
    const updated: DatePlanRecordV2 = {
      ...datePlan,
      status: "accepted",
      updatedAt: new Date().toISOString(),
    };
    setDatePlan(updated);
    writeDatePlanV2(updated);
    router.push(
      `/date-planner?convId=${encodeURIComponent(
        activeConversation.id
      )}&mode=confirmed`
    );
  };

  const handleRequestRematch = (item: ExpiredConversationV2) => {
    const updated = expiredList.map((e) =>
      e.id === item.id ? { ...e, rematchRequested: true } : e
    );
    setExpiredList(updated);
    writeExpiredConversationsV2(updated);

    const reopened = addMockConversationFromMatch({
      participantId: item.partnerId,
      name: item.partnerName,
      age: 25,
      location: "Indiranagar, Bengaluru",
      interests: [item.sharedInterest],
    });
    setConversations((prev) =>
      prev.some((c) => c.id === reopened.id) ? prev : [reopened, ...prev]
    );
    setSelectedExpiredId(null);
    setSelectedConvId(reopened.id);
    setMobileShowThread(true);
    setFirstMoveOpen(true);
  };

  const handleSelectPhotoFile = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file || !activeConversation || isBlocked) return;

    setPhotoError(null);
    try {
      const prepared = await prepareResizedChatPhoto(file);
      setPendingPhoto(prepared);
    } catch (err) {
      setPendingPhoto(null);
      setPhotoError(
        err instanceof Error ? err.message : "Could not load selected photo."
      );
    }
  };

  const handleConfirmSendPhoto = () => {
    if (!pendingPhoto || !activeConversation || isBlocked || sendingPhoto) {
      return;
    }

    const now = new Date().toISOString();
    const attachment = pendingPhoto;

    if (vanishOn) {
      setVanishExpired(false);
      setVanishMessages((prev) => [
        ...prev,
        {
          id: `vm-photo-${Date.now()}`,
          fromSelf: true,
          text: "Photo",
          createdAt: now,
          type: "photo",
          photoDataUrl: attachment.dataUrl,
        },
      ]);
      setPendingPhoto(null);
      setPhotoError(null);
      return;
    }

    if (simulateOffline) {
      setPhotoError(
        "You are currently offline. Turn off offline mode before sending photos."
      );
      return;
    }

    setSendingPhoto(true);
    setPhotoError(null);
    setFirstMoveOpen(false);
    removeClearedChatIdV2(activeConversation.id);

    const prevLastMessage = activeConversation.lastMessage;
    const prevLastMessageAt = activeConversation.lastMessageAt;
    const clientMessageId = `cli-photo-${Date.now()}`;
    const optimistic: ChatMessage = {
      id: clientMessageId,
      clientMessageId,
      conversationId: activeConversation.id,
      senderId: "current-user",
      content: attachment.dataUrl,
      type: "photo",
      createdAt: now,
      status: "sending",
    };

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              messages: [...(c.messages ?? []), optimistic],
              lastMessage: "Photo",
              lastMessageAt: now,
            }
          : c
      )
    );

    const dispatched = streamRef.current?.sendMessage({
      conversationId: activeConversation.id,
      content: attachment.dataUrl,
      clientMessageId,
      type: "photo",
    });

    if (dispatched === false) {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversation.id
            ? {
                ...c,
                messages: (c.messages ?? []).filter(
                  (m) => m.id !== clientMessageId
                ),
                lastMessage: prevLastMessage,
                lastMessageAt: prevLastMessageAt,
              }
            : c
        )
      );
      setPhotoError(
        "Storage is full on this device. Clear an old chat to free space before sending another photo."
      );
      setSendingPhoto(false);
      return;
    }

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              messages: (c.messages ?? []).map((m) =>
                m.id === clientMessageId
                  ? { ...m, status: dispatched ? "sent" : "sending" }
                  : m
              ),
            }
          : c
      )
    );
    setPendingPhoto(null);
    setSendingPhoto(false);
  };

  const handleSendMeetupPin = (pin: MeetupPinChatPayload) => {
    if (!activeConversation || isBlocked) return;

    const now = new Date().toISOString();
    const summaryText = `Meetup pin: ${pin.venue} (${pin.dateTimeLabel})`;

    if (vanishOn) {
      setVanishExpired(false);
      setVanishMessages((prev) => [
        ...prev,
        {
          id: `vm-pin-${Date.now()}`,
          fromSelf: true,
          text: summaryText,
          createdAt: now,
          type: "meetup_pin",
          meetupPin: pin,
        },
      ]);
      return;
    }

    if (simulateOffline) {
      const failedId = `fail-${Date.now()}`;
      setFailedMessages((prev) => ({
        ...prev,
        [activeConversation.id]: [
          ...(prev[activeConversation.id] ?? []),
          { id: failedId, text: summaryText },
        ],
      }));
      return;
    }

    setFirstMoveOpen(false);
    removeClearedChatIdV2(activeConversation.id);

    const prevLastMessage = activeConversation.lastMessage;
    const prevLastMessageAt = activeConversation.lastMessageAt;
    const clientMessageId = `cli-pin-${Date.now()}`;
    const optimistic: ChatMessage = {
      id: clientMessageId,
      clientMessageId,
      conversationId: activeConversation.id,
      senderId: "current-user",
      content: summaryText,
      type: "meetup_pin",
      meetupPin: pin,
      createdAt: now,
      status: "sending",
    };

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              messages: [...(c.messages ?? []), optimistic],
              lastMessage: `Meetup pin: ${pin.venue}`,
              lastMessageAt: now,
            }
          : c
      )
    );

    const dispatched = streamRef.current?.sendMessage({
      conversationId: activeConversation.id,
      content: summaryText,
      clientMessageId,
      type: "meetup_pin",
      meetupPin: pin,
    });

    if (dispatched === false) {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversation.id
            ? {
                ...c,
                messages: (c.messages ?? []).filter(
                  (m) => m.id !== clientMessageId
                ),
                lastMessage: prevLastMessage,
                lastMessageAt: prevLastMessageAt,
              }
            : c
        )
      );
      return;
    }

    setConversations((prev) =>
      prev.map((c) =>
        c.id === activeConversation.id
          ? {
              ...c,
              messages: (c.messages ?? []).map((m) =>
                m.id === clientMessageId
                  ? { ...m, status: dispatched ? "sent" : "sending" }
                  : m
              ),
            }
          : c
      )
    );
  };

  const handleConfirmUnmatch = () => {
    if (!activeConversation || !partner) return;
    const targetConvId = activeConversation.id;
    addUnmatchedRecordV2({
      conversationId: targetConvId,
      partnerId: partner.id,
      partnerName: partner.name,
      unmatchedAt: new Date().toISOString(),
    });
    unmatchMockConversation(targetConvId);

    const remaining = conversations.filter((c) => c.id !== targetConvId);
    setConversations(remaining);
    setSelectedConvId(remaining[0]?.id ?? null);
    setMobileShowThread(false);
    setUnmatchOpen(false);
    setSheetMode("none");
    if (vanishOn) {
      exitVanishMode();
    }
  };

  // Best-effort client deterrence: blocks copy/cut/contextmenu inside the Vanish message thread only.
  // The composer input outside this container intentionally keeps normal copy & paste working.
  const handleThreadDeterrence = (
    e: React.SyntheticEvent<HTMLDivElement>
  ) => {
    if (!vanishOn) return;
    e.preventDefault();
    setCopyBlockedNotice(true);
    setScreenshotDetected(true);
  };

  if (activeExpired) {
    return (
      <OnboardingGuard requiredStage="completed">
        <AppShellV2
          activeNav="chats"
          eyebrow="EXPIRED CONVERSATION"
          title="Pick it back up?"
          subtitle="Your old conversation has expired."
          onBack={() => setSelectedExpiredId(null)}
        >
          <div className="mx-auto max-w-lg space-y-5">
            <div className="rounded-[24px] border border-[var(--ink)] bg-[var(--lime-soft)] p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--blue)]">
                    REMATCH REQUEST
                  </p>
                  <h2 className="mt-1.5 text-2xl font-semibold text-[var(--ink)]">
                    Say hi again.
                  </h2>
                  <p className="mt-1.5 text-sm text-[var(--muted)]">
                    A new chat opens if {activeExpired.partnerName} accepts.
                  </p>
                </div>
                <ArrowUpRight className="h-6 w-6 shrink-0 text-[var(--blue)]" />
              </div>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => handleRequestRematch(activeExpired)}
                className="flex min-h-[48px] w-full items-center justify-center rounded-[12px] bg-[var(--lime)] px-6 text-sm font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--lime-hover)]"
              >
                Request rematch
              </button>
              <button
                type="button"
                onClick={() => setSelectedExpiredId(null)}
                className="v2-btn-secondary w-full"
              >
                Back to chats
              </button>
            </div>
          </div>
        </AppShellV2>
      </OnboardingGuard>
    );
  }

  if (firstMoveOpen && activeConversation) {
    const partnerName = activeConversation.participant.name;
    const shared =
      activeConversation.participant.interests?.slice(0, 2).join(" & ") ||
      "live music";

    return (
      <OnboardingGuard requiredStage="completed">
        <AppShellV2
          activeNav="chats"
          eyebrow="NEW MATCH"
          title="Make the first move."
          subtitle={`You and ${partnerName} both saved ${shared.toLowerCase()}.`}
          onBack={() => setFirstMoveOpen(false)}
        >
          <div className="mx-auto max-w-lg space-y-5">
            <div className="rounded-[24px] border border-[var(--ink)] bg-[var(--lime)] p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--ink)]">
                    SHARED INTEREST
                  </p>
                  <h2 className="mt-1.5 text-2xl font-semibold text-[var(--ink)]">
                    Start with a gig.
                  </h2>
                  <p className="mt-1.5 text-sm text-[var(--ink)]">
                    Ask about the last show they went to.
                  </p>
                </div>
                <Music className="h-5 w-5 shrink-0 text-[var(--ink)]" />
              </div>
            </div>

            <div className="space-y-3">
              {[
                "What’s your best gig memory?",
                "Small venue or big festival?",
              ].map((starter) => (
                <button
                  key={starter}
                  type="button"
                  onClick={() => setDraft(starter)}
                  className="flex min-h-[72px] w-full items-center justify-between rounded-[16px] border border-[var(--line)] bg-[var(--d2-card)] px-5 py-4 text-left hover:bg-[var(--sage)]"
                >
                  <div>
                    <p className="text-sm font-semibold text-[var(--ink)]">
                      {starter}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--muted)]">
                      Tap to add to your message.
                    </p>
                  </div>
                  <Plus className="h-5 w-5 shrink-0 text-[var(--blue)]" />
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSend();
              }}
              className="flex items-center gap-2 rounded-[16px] border border-[var(--line)] bg-[var(--d2-card)] p-2"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Write a message…"
                className="min-h-[48px] flex-1 bg-transparent px-3 text-base text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Send message"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--ink)] text-white hover:bg-[var(--ink-hover)]"
              >
                <ArrowUp className="h-5 w-5" />
              </button>
            </form>
          </div>
        </AppShellV2>
      </OnboardingGuard>
    );
  }

  if (loadError && !loading && conversations.length === 0) {
    return (
      <OnboardingGuard requiredStage="completed">
        <AppShellV2
          activeNav="chats"
          topBarTitle="Chats"
          eyebrow="KEEP IN TOUCH"
          title="Chat"
          subtitle="Pick up where you left off."
        >
          <div className="mx-auto max-w-lg space-y-4 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-6 text-center">
            <p className="text-base font-bold text-[var(--d2-ink)]">
              Unable to load conversations
            </p>
            <p className="text-sm text-[var(--d2-muted)]">{loadError}</p>
            <button
              type="button"
              onClick={() => void loadConversations()}
              className="v2-btn-primary"
            >
              Try again
            </button>
          </div>
        </AppShellV2>
      </OnboardingGuard>
    );
  }

  if (!loading && conversations.length === 0 && expiredList.length === 0) {
    return (
      <OnboardingGuard requiredStage="completed">
        <AppShellV2
          activeNav="chats"
          eyebrow="CHATS"
          title="Quiet in here."
          subtitle="New matches and conversations live here."
        >
          <div className="mx-auto max-w-lg space-y-5">
            <div className="rounded-[24px] border border-[var(--ink)] bg-[var(--lime)] p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--blue)]">
                    MATCH FIRST
                  </p>
                  <h2 className="mt-1.5 text-2xl font-semibold text-[var(--ink)]">
                    Start with Explore.
                  </h2>
                  <p className="mt-1.5 text-sm text-[var(--muted)]">
                    When you both like each other, you’ll be able to message.
                  </p>
                </div>
                <Heart className="h-5 w-5 shrink-0 text-[var(--blue)]" />
              </div>
            </div>

            <Link
              href="/explore"
              className="flex min-h-[48px] w-full items-center justify-center rounded-[12px] bg-[var(--lime)] px-6 text-sm font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--lime-hover)]"
            >
              Explore profiles
            </Link>
          </div>
        </AppShellV2>
      </OnboardingGuard>
    );
  }

  const partnerInitial = partner?.name.slice(0, 1).toUpperCase() ?? "M";
  const partnerInterests =
    partner?.interests?.slice(0, 2).join(" & ") || "Coffee & live music";
  const activeSavedTheme: SavedChatTheme =
    (activeConversation && chatThemeMap[activeConversation.id]) || {
      id: "classic",
    };
  const activeFailed = activeConversation
    ? failedMessages[activeConversation.id] ?? []
    : [];
  const standardMessages = (activeConversation?.messages ?? []).filter(
    (m) => !deletedForMeIds.includes(m.id)
  );
  const selectedMessages = standardMessages.filter((m) =>
    selectedMsgIds.includes(m.id)
  );
  const canDeleteForEveryone =
    selectedMessages.length > 0 &&
    selectedMessages.every((m) => {
      if (m.senderId !== "current-user" || m.deletedForEveryone) return false;
      if (!m.createdAt) return true;
      const ms = new Date(m.createdAt).getTime();
      return Number.isNaN(ms) || Date.now() - ms <= 15 * 60 * 1000;
    });

  const toggleSelectMessage = (msgId: string) => {
    setSelectedMsgIds((prev) =>
      prev.includes(msgId) ? prev.filter((id) => id !== msgId) : [...prev, msgId]
    );
  };

  const handleCopySelected = () => {
    if (vanishOn) {
      setCopyBlockedNotice(true);
      return;
    }
    const text = selectedMessages
      .filter((m) => !m.deletedForEveryone && m.type !== "photo")
      .map((m) => m.content)
      .join("\n");
    if (text && typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(text);
      setCopyToast("Copied to clipboard");
      setTimeout(() => setCopyToast(null), 2000);
    }
    setSelectedMsgIds([]);
  };

  const handleReplySelected = () => {
    if (selectedMessages.length !== 1) return;
    const msg = selectedMessages[0];
    if (msg.deletedForEveryone) return;
    setReplyToMsg({
      messageId: msg.id,
      senderName:
        msg.senderId === "current-user" ? "You" : partner?.name ?? "Match",
      preview:
        msg.type === "photo"
          ? "Photo attachment"
          : msg.type === "voice"
            ? "Voice message"
            : msg.content.slice(0, 90),
    });
    setSelectedMsgIds([]);
    composerInputRef.current?.focus();
  };

  const handleDeleteForMe = () => {
    if (selectedMsgIds.length === 0) return;
    setDeletedForMeIds(addDeletedForMeMessageIdsV2(selectedMsgIds));
    setSelectedMsgIds([]);
    setSheetMode("none");
  };

  const handleDeleteForEveryone = () => {
    if (!activeConversation || !canDeleteForEveryone) return;
    const deleted = deleteMockMessagesForEveryone(
      activeConversation.id,
      selectedMsgIds
    );
    if (deleted.length > 0) {
      const delSet = new Set(deleted);
      setConversations((prev) =>
        prev.map((c) =>
          c.id === activeConversation.id
            ? {
                ...c,
                messages: (c.messages ?? []).map((m) =>
                  delSet.has(m.id)
                    ? {
                        ...m,
                        content: "You deleted this message",
                        type: "text",
                        photoDataUrl: undefined,
                        voiceUrl: undefined,
                        voiceDurationSec: undefined,
                        voiceBars: undefined,
                        meetupPin: undefined,
                        deletedForEveryone: true,
                      }
                    : m
                ),
              }
            : c
        )
      );
    }
    setSelectedMsgIds([]);
    setSheetMode("none");
  };

  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="chats"
        topBarTitle="Chats"
        fixedViewport
        eyebrow={!mobileShowThread ? "KEEP IN TOUCH" : undefined}
        title={!mobileShowThread ? "Chat" : undefined}
        subtitle={!mobileShowThread ? "Pick up where you left off." : undefined}
        searchValue={chatSearch}
        onSearchChange={setChatSearch}
        searchPlaceholder="Search messages"
      >
        <div className="grid h-full min-h-0 flex-1 grid-cols-1 gap-4 overflow-hidden lg:grid-cols-12">
          {/* Left Conversations Rail (unaffected by Vanish Mode) */}
          <aside
            className={`${
              mobileShowThread ? "hidden lg:flex" : "flex"
            } h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-3.5 lg:col-span-4`}
          >
            <div className="shrink-0 space-y-2.5 pb-3">
              <div className="flex min-w-0 items-center justify-between gap-2">
                <h1 className="truncate text-lg font-semibold text-[var(--ink)]">
                  Conversations
                </h1>
                {activeConversation && (
                  <button
                    type="button"
                    onClick={() => setFirstMoveOpen(true)}
                    className="min-h-[40px] shrink-0 rounded-[8px] px-2 text-xs font-semibold text-[var(--blue)] hover:bg-[var(--sage)]"
                  >
                    First move
                  </button>
                )}
              </div>

              <input
                type="text"
                value={chatSearch}
                onChange={(e) => setChatSearch(e.target.value)}
                placeholder="Search matches & messages..."
                aria-label="Search conversations"
                className="min-h-[48px] w-full rounded-[12px] border border-[var(--line)] bg-[var(--white)] px-3.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--ink)] focus:outline-none"
              />

              {conversations.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
                    New Matches
                  </p>
                  <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                    {conversations.map((conv) => (
                      <button
                        key={`new-${conv.id}`}
                        type="button"
                        onClick={() => {
                          setSelectedConvId(conv.id);
                          setMobileShowThread(true);
                          setSelectedExpiredId(null);
                        }}
                        className="flex min-h-[48px] shrink-0 flex-col items-center gap-1"
                      >
                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--lime-soft)] text-xs font-bold text-[var(--ink)] ring-2 ring-[var(--blue)]">
                          {conv.participant.name.slice(0, 1).toUpperCase()}
                        </span>
                        <span className="max-w-[56px] truncate text-[10px] font-semibold text-[var(--ink)]">
                          {conv.participant.name}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="min-h-0 flex-1 space-y-2 overflow-y-auto pr-0.5">
              {conversations
                .filter((conv) => {
                  const q = chatSearch.trim().toLowerCase();
                  if (!q) return true;
                  return (
                    conv.participant.name.toLowerCase().includes(q) ||
                    (conv.lastMessage ?? "").toLowerCase().includes(q)
                  );
                })
                .map((conv) => {
                  const selected = conv.id === activeConversation?.id;
                  const initial = conv.participant.name
                    .slice(0, 1)
                    .toUpperCase();
                  const convMuted = mutedIds.includes(conv.id);
                  const convBlocked = blockedUsers.some(
                    (u) => u.id === conv.participant.id
                  );

                  return (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => {
                        setSelectedConvId(conv.id);
                        setMobileShowThread(true);
                        setSelectedExpiredId(null);
                        setSheetMode("none");
                      }}
                      className={`flex min-h-[68px] w-full items-center gap-3 rounded-[16px] border p-3 text-left transition-all ${
                        selected
                          ? "border-[var(--ink)] bg-[var(--sage)]"
                          : "border-[var(--line)] bg-[var(--d2-card)] hover:bg-[var(--sage)]"
                      }`}
                    >
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--magenta-soft)] text-sm font-semibold text-[var(--ink)]">
                        {initial}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-semibold text-[var(--ink)]">
                            {conv.participant.name}
                          </p>
                          <div className="flex items-center gap-1.5">
                            {convMuted && (
                              <BellOff
                                aria-label="Muted"
                                className="h-3.5 w-3.5 text-[var(--muted)]"
                              />
                            )}
                            {convBlocked && (
                              <ShieldBan
                                aria-label="Blocked"
                                className="h-3.5 w-3.5 text-[var(--magenta)]"
                              />
                            )}
                            {!convMuted && conv.unreadCount > 0 && (
                              <span
                                aria-label={`${conv.unreadCount} unread messages`}
                                className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[var(--blue)] px-1.5 text-[10px] font-bold text-white"
                              >
                                {conv.unreadCount}
                              </span>
                            )}
                          </div>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-[var(--muted)]">
                          {conv.lastMessage ?? "Say hello"}
                        </p>
                      </div>
                    </button>
                  );
                })}

              {expiredList.map((exp) => (
                <button
                  key={exp.id}
                  type="button"
                  onClick={() => setSelectedExpiredId(exp.id)}
                  className="flex min-h-[68px] w-full items-center justify-between gap-3 rounded-[16px] border border-[var(--line)] bg-[var(--lime-soft)] p-3 text-left text-[var(--ink)] transition-all hover:bg-[var(--lime-soft)]"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">
                      {exp.partnerName} · Expired
                    </p>
                    <p className="mt-0.5 text-xs opacity-80">
                      Pick it back up?
                    </p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0" />
                </button>
              ))}
            </div>
          </aside>

          {/* Active Thread Container — Vanish Mode tokens are strictly scoped to this element */}
          <section
            data-vanish={vanishOn ? "true" : "false"}
            className={`${
              mobileShowThread ? "flex" : "hidden lg:flex"
            } h-full min-h-0 min-w-0 flex-col overflow-hidden rounded-[24px] border transition-colors duration-200 lg:col-span-8 ${
              vanishOn
                ? "border-[var(--ink-hover)] bg-[var(--thread-bg)] text-[var(--thread-text)]"
                : "border-[var(--d2-hairline)] bg-[var(--d2-card)] text-[var(--d2-ink)]"
            }`}
          >
            {activeConversation && partner && (
              <>
                {/* Pinned Thread Header */}
                <div
                  className={`shrink-0 flex min-w-0 items-center justify-between gap-2 border-b px-3 py-2.5 sm:px-4 ${
                    vanishOn
                      ? "border-[var(--ink-hover)] bg-[var(--thread-surface)]"
                      : "border-[var(--sage)] bg-[var(--d2-card)]"
                  }`}
                >
                  <div className="flex min-w-0 flex-1 items-center gap-2 sm:gap-2.5">
                    <button
                      type="button"
                      onClick={() => setMobileShowThread(false)}
                      aria-label="Back to conversations"
                      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full lg:hidden sm:h-12 sm:w-12 ${
                        vanishOn
                          ? "bg-[var(--ink)] text-white hover:bg-[var(--ink-hover)]"
                          : "bg-[var(--sage)] text-[var(--ink)] hover:bg-[var(--lime-soft)]"
                      }`}
                    >
                      <ArrowLeft className="h-5 w-5" />
                    </button>
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--magenta-soft)] text-sm font-semibold text-[var(--ink)] sm:h-11 sm:w-11">
                      {partnerInitial}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <p
                          className={`truncate text-base font-semibold ${
                            vanishOn ? "text-white" : "text-[var(--ink)]"
                          }`}
                        >
                          {partner.name}
                        </p>
                        {isMuted && (
                          <span className="shrink-0 rounded-full bg-[var(--sage)] px-2 py-0.5 text-[10px] font-semibold text-[var(--muted)]">
                            Muted
                          </span>
                        )}
                        {isBlocked && (
                          <span className="shrink-0 rounded-full bg-[var(--magenta-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--ink)]">
                            Blocked
                          </span>
                        )}
                        {simulateOffline && (
                          <span className="shrink-0 rounded-full bg-[var(--danger-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--danger)]">
                            Offline
                          </span>
                        )}
                      </div>
                      <p
                        className={`truncate text-xs ${
                          vanishOn ? "text-white/75" : "text-[var(--muted)]"
                        }`}
                      >
                        {vanishOn
                          ? "Vanish Mode · Ephemeral thread"
                          : `Online · ${partnerInterests}`}
                      </p>
                    </div>
                  </div>

                  {/* Header Quick Actions (SOS, Call, Video Call, 3-dot Menu) */}
                  <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
                    <button
                      type="button"
                      onClick={() => setSosOpen(true)}
                      aria-label="Emergency SOS"
                      title="Emergency SOS"
                      className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] border border-[var(--d2-danger,var(--danger))]/40 bg-[var(--d2-danger-soft,var(--danger-soft))] text-[var(--d2-danger,var(--danger))] transition-colors hover:opacity-90 sm:h-12 sm:w-12"
                    >
                      <ShieldAlert className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      disabled={isBlocked}
                      onClick={() => setVoiceCallOpen(true)}
                      aria-label={`Voice call ${partner.name}`}
                      title={
                        isBlocked
                          ? "Unblock user to start calls"
                          : "Voice call"
                      }
                      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] transition-colors disabled:cursor-not-allowed disabled:opacity-45 sm:h-12 sm:w-12 ${
                        vanishOn
                          ? "bg-[var(--ink)] text-[var(--lime)] hover:bg-[var(--ink-hover)]"
                          : "bg-[var(--sage)] text-[var(--ink)] hover:bg-[var(--lime-soft)]"
                      }`}
                    >
                      <Phone className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      disabled={isBlocked}
                      onClick={() =>
                        router.push(
                          `/video-call?convId=${encodeURIComponent(
                            activeConversation.id
                          )}&name=${encodeURIComponent(
                            partner.name
                          )}&stage=requested`
                        )
                      }
                      aria-label={`Video call ${partner.name}`}
                      title={
                        isBlocked
                          ? "Unblock user to start calls"
                          : "Video call"
                      }
                      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] transition-colors disabled:cursor-not-allowed disabled:opacity-45 sm:h-12 sm:w-12 ${
                        vanishOn
                          ? "bg-[var(--ink)] text-[var(--lime)] hover:bg-[var(--ink-hover)]"
                          : "bg-[var(--sage)] text-[var(--ink)] hover:bg-[var(--lime-soft)]"
                      }`}
                    >
                      <Video className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setSheetMode((m) => (m === "tools" ? "none" : "tools"))
                      }
                      aria-label="More chat options"
                      aria-expanded={sheetMode === "tools"}
                      title="More options"
                      className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] transition-colors sm:h-12 sm:w-12 ${
                        vanishOn
                          ? "bg-[var(--ink)] text-white hover:bg-[var(--ink-hover)]"
                          : "border border-[var(--line)] bg-[var(--d2-card)] text-[var(--ink)] hover:bg-[var(--sage)]"
                      }`}
                    >
                      <MoreVertical className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {/* Scoped Vanish Banner */}
                {vanishOn && (
                  <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--ink-hover)] bg-[var(--ink-hover)] px-4 py-2 text-xs text-white">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-[var(--lime)]">
                        Vanish Mode ({vanishTtlSec}s) · Clears on exit
                      </span>
                      <div className="inline-flex items-center gap-1 rounded-full bg-[var(--ink)] p-0.5">
                        {([10, 30, 60] as const).map((sec) => (
                          <button
                            key={sec}
                            type="button"
                            onClick={() => setVanishTtlSec(sec)}
                            className={`min-h-[26px] rounded-full px-2 text-[11px] font-semibold transition-colors ${
                              vanishTtlSec === sec
                                ? "bg-[var(--lime)] text-[var(--ink)]"
                                : "text-white/80 hover:text-white"
                            }`}
                          >
                            {sec}s
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setSheetMode("capture_limits")}
                        className="inline-flex items-center gap-1 font-semibold text-white/90 hover:underline"
                      >
                        <Timer className="h-3.5 w-3.5" />
                        Capture Limits
                      </button>
                      <button
                        type="button"
                        onClick={() => setScreenshotDetected(true)}
                        className="font-semibold text-[var(--danger-soft)] hover:underline"
                      >
                        Simulate screenshot
                      </button>
                      <button
                        type="button"
                        onClick={() => setVanishExpired(true)}
                        className="font-semibold text-[var(--lime)] hover:underline"
                      >
                        Expire messages
                      </button>
                      <button
                        type="button"
                        onClick={exitVanishMode}
                        className="font-semibold text-white hover:underline"
                      >
                        Turn off
                      </button>
                    </div>
                  </div>
                )}

                {!vanishOn && selectedMsgIds.length > 0 && (
                  <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] bg-[var(--d2-pale-lime)] px-4 py-2.5 text-xs">
                    <span className="font-semibold text-[var(--ink)]">
                      {selectedMsgIds.length} selected
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {selectedMessages.length === 1 &&
                        !selectedMessages[0].deletedForEveryone && (
                          <button
                            type="button"
                            onClick={handleReplySelected}
                            className="inline-flex min-h-[36px] items-center gap-1 rounded-[10px] border border-[var(--line)] bg-[var(--d2-card)] px-3 font-semibold text-[var(--ink)] hover:bg-[var(--sage)]"
                          >
                            <CornerUpLeft className="h-3.5 w-3.5" />
                            Reply
                          </button>
                        )}
                      <button
                        type="button"
                        onClick={handleCopySelected}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-[10px] border border-[var(--line)] bg-[var(--d2-card)] px-3 font-semibold text-[var(--ink)] hover:bg-[var(--sage)]"
                      >
                        <Copy className="h-3.5 w-3.5" />
                        Copy
                      </button>
                      <button
                        type="button"
                        onClick={() => setSheetMode("delete_confirm")}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-[10px] border border-[var(--danger)]/40 bg-[var(--danger-soft)] px-3 font-semibold text-[var(--danger)] hover:opacity-90"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Delete
                      </button>
                      <button
                        type="button"
                        onClick={() => setSelectedMsgIds([])}
                        className="inline-flex min-h-[36px] items-center px-2 font-semibold text-[var(--muted)] hover:underline"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}

                {copyToast && (
                  <div className="shrink-0 border-b border-[var(--line)] bg-[var(--d2-pale-lime)] px-4 py-1.5 text-center text-xs font-semibold text-[var(--ink)]">
                    {copyToast}
                  </div>
                )}

                {/* Scrollable Message List (Solid bubbles, no wallpaper) */}
                <div
                  ref={messageScrollRef}
                  onCopy={handleThreadDeterrence}
                  onCut={handleThreadDeterrence}
                  onContextMenu={handleThreadDeterrence}
                  className={`min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5 ${
                    vanishOn
                      ? "select-none bg-[var(--thread-bg)]"
                      : "bg-[var(--d2-card)]"
                  }`}
                >
                  {vanishOn ? (
                    <div className="space-y-2.5">
                      {copyBlockedNotice && (
                        <div className="rounded-[12px] border border-[var(--magenta)] bg-[var(--magenta-soft)] px-3.5 py-2 text-xs font-semibold text-[var(--magenta)]">
                          Copy and context menu are restricted inside Vanish Mode
                          (best-effort deterrence).
                        </div>
                      )}

                      {vanishExpired ? (
                        <div className="flex min-h-[220px] flex-col items-center justify-center text-center">
                          <p className="text-base font-semibold text-white">
                            Messages expired
                          </p>
                          <p className="mt-1 text-xs text-white/75">
                            You can send a new disappearing message.
                          </p>
                        </div>
                      ) : (
                        <>
                          {vanishMessages.map((vm, index) => {
                            const prev = vanishMessages[index - 1];
                            const isGroupStart =
                              !prev || prev.fromSelf !== vm.fromSelf;
                            return (
                              <div
                                key={vm.id}
                                className={`flex flex-col ${
                                  vm.fromSelf ? "items-end" : "items-start"
                                } ${isGroupStart ? "mt-3.5" : "mt-1"}`}
                              >
                                {isGroupStart && (
                                  <span className="mb-1 px-1 text-[11px] font-semibold text-white/75">
                                    {vm.fromSelf ? "You" : partner.name} ·{" "}
                                    {formatMessageTime(vm.createdAt)}
                                  </span>
                                )}
                                <div
                                  className={`max-w-[85%] sm:max-w-[78%] rounded-[18px] px-4 py-3 text-[15px] sm:text-base leading-[1.55] ${
                                    vm.fromSelf
                                      ? "bg-[var(--thread-bubble-self)] text-[var(--thread-bubble-self-text)]"
                                      : "bg-[var(--thread-bubble-other)] text-[var(--thread-bubble-other-text)]"
                                  }`}
                                >
                                  {vm.type === "voice" ? (
                                    <VoiceMessageBubble
                                      voiceUrl={vm.voiceUrl}
                                      durationSec={vm.voiceDurationSec}
                                      bars={vm.voiceBars}
                                      isLightBubbleText={!vm.fromSelf}
                                    />
                                  ) : vm.type === "photo" && vm.photoDataUrl ? (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setLightboxPhoto(vm.photoDataUrl ?? null)
                                      }
                                      className="block overflow-hidden rounded-[12px] text-left focus:outline-none focus:ring-2 focus:ring-[var(--lime)]"
                                    >
                                      <img
                                        src={vm.photoDataUrl}
                                        alt="Vanish photo attachment"
                                        className="max-h-60 w-full max-w-[240px] rounded-[12px] object-cover"
                                      />
                                    </button>
                                  ) : vm.type === "meetup_pin" && vm.meetupPin ? (
                                    <MeetupPinCard
                                      pin={vm.meetupPin}
                                      isSelf={vm.fromSelf}
                                      vanishOn
                                    />
                                  ) : (
                                    vm.text
                                  )}
                                </div>
                              </div>
                            );
                          })}

                          {screenshotDetected && (
                            <div className="pt-4 text-center">
                              <p className="text-xs font-semibold text-[var(--magenta)]">
                                Screenshot / copy detected
                              </p>
                              <p className="mt-1 text-xs text-white/75">
                                Viewed messages disappear when you leave this
                                thread or turn Vanish Mode off.
                              </p>
                            </div>
                          )}
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {partner.interests && partner.interests.length > 0 && (
                        <div className="rounded-[12px] bg-[var(--d2-pale-lime)] px-4 py-2.5 text-center">
                          <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--d2-pale-lime-muted)]">
                            YOU MATCHED WITH {partner.name.toUpperCase()}
                          </p>
                          <p className="mt-0.5 text-xs font-semibold text-[var(--d2-pale-lime-ink)]">
                            You both like {partnerInterests.toLowerCase()}.
                          </p>
                        </div>
                      )}

                      <div className="flex items-center justify-between">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--d2-muted)]">
                          TODAY {isMuted ? "· MUTED" : ""}
                        </p>
                        {isBlocked && (
                          <button
                            type="button"
                            onClick={() =>
                              setBlockedUsers(unblockUserV2(partner.id))
                            }
                            className="min-h-[36px] rounded-full bg-[var(--magenta-soft)] px-3 py-1 text-[11px] font-semibold text-[var(--ink)] hover:bg-[var(--magenta)] hover:text-white"
                          >
                            Blocked · Tap to unblock
                          </button>
                        )}
                      </div>

                      {standardMessages.length === 0 && !latestGame ? (
                        <div className="rounded-[16px] border border-dashed border-[var(--line)] bg-[var(--white)] p-6 text-center">
                          <p className="text-sm font-semibold text-[var(--ink)]">
                            No messages yet
                          </p>
                          <p className="mt-1 text-xs text-[var(--muted)]">
                            Say hello or open Tools for AI Coach suggestions.
                          </p>
                        </div>
                      ) : (
                        (() => {
                          type TimelineEntry =
                            | { kind: "message"; msg: ChatMessage; ts: number }
                            | { kind: "game"; game: GameRoundSummaryV2; ts: number };

                          const entries: TimelineEntry[] = standardMessages.map(
                            (msg) => ({
                              kind: "message" as const,
                              msg,
                              ts: msg.createdAt
                                ? new Date(msg.createdAt).getTime() || 0
                                : 0,
                            })
                          );

                          if (latestGame) {
                            entries.push({
                              kind: "game" as const,
                              game: latestGame,
                              ts: latestGame.completedAt
                                ? new Date(latestGame.completedAt).getTime() || 0
                                : 0,
                            });
                          }

                          entries.sort((a, b) => a.ts - b.ts);

                          return (
                            <div className="space-y-4">
                              <div>
                                {entries.map((entry, index) => {
                                  if (entry.kind === "game") {
                                    const g = entry.game;
                                    return (
                                      <div
                                        key={`game-${g.id}`}
                                        className="my-5 space-y-3 border-y border-[var(--line)] py-4 first:mt-0 last:mb-0"
                                      >
                                        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
                                          GAME RESULT
                                        </p>
                                        <div className="rounded-[20px] border border-[var(--ink)] bg-[var(--lime)] p-5">
                                          <div className="flex items-start justify-between gap-3">
                                            <div>
                                              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--blue)]">
                                                {g.gameTitle.toUpperCase()}
                                              </p>
                                              <h3 className="mt-1 text-xl font-semibold text-[var(--ink)]">
                                                {g.score} out of {g.total}. In
                                                sync.
                                              </h3>
                                              <p className="mt-1 text-xs text-[var(--muted)]">
                                                You both picked coffee and a
                                                bookstore.
                                              </p>
                                            </div>
                                            <Check className="h-5 w-5 text-[var(--blue)]" />
                                          </div>
                                        </div>

                                        <button
                                          type="button"
                                          onClick={() =>
                                            setShowAllGameAnswers(
                                              (prev) => !prev
                                            )
                                          }
                                          className="flex min-h-[64px] w-full items-center justify-between rounded-[16px] border border-[var(--line)] bg-[var(--d2-card)] px-4 py-3 text-left hover:bg-[var(--sage)]"
                                        >
                                          <div>
                                            <p className="text-sm font-semibold text-[var(--ink)]">
                                              View all answers
                                            </p>
                                            <p className="text-xs text-[var(--muted)]">
                                              Your {g.total} picks with{" "}
                                              {partner.name}
                                            </p>
                                          </div>
                                          <ChevronRight
                                            className={`h-5 w-5 text-[var(--blue)] transition-transform ${
                                              showAllGameAnswers
                                                ? "rotate-90"
                                                : ""
                                            }`}
                                          />
                                        </button>

                                        {showAllGameAnswers && (
                                          <div className="space-y-2 rounded-[16px] bg-[var(--sage)] p-4 text-xs">
                                            {g.items.map((item, idx) => (
                                              <div
                                                key={idx}
                                                className="flex items-center justify-between gap-3 border-b border-[var(--line)] pb-2 last:border-none last:pb-0"
                                              >
                                                <div>
                                                  <p className="font-semibold text-[var(--ink)]">
                                                    {item.question}
                                                  </p>
                                                  <p className="text-[var(--muted)]">
                                                    You: {item.yourPick} ·{" "}
                                                    {partner.name}:{" "}
                                                    {item.partnerPick}
                                                  </p>
                                                </div>
                                                <span className="font-semibold text-[var(--ink)]">
                                                  {item.matched ? "✓" : "↔"}
                                                </span>
                                              </div>
                                            ))}
                                          </div>
                                        )}

                                        <Link
                                          href={`/icebreakers?convId=${encodeURIComponent(
                                            activeConversation.id
                                          )}`}
                                          className="v2-btn-secondary w-full"
                                        >
                                          Play another icebreaker
                                        </Link>
                                      </div>
                                    );
                                  }

                                  const msg = entry.msg;
                                  const isSelf =
                                    msg.senderId === "current-user";
                                  const prev = entries[index - 1];
                                  const next = entries[index + 1];
                                  const isGroupStart =
                                    !prev ||
                                    prev.kind !== "message" ||
                                    (prev.msg.senderId === "current-user") !==
                                      isSelf;
                                  const isGroupEnd =
                                    !next ||
                                    next.kind !== "message" ||
                                    (next.msg.senderId === "current-user") !==
                                      isSelf;

                                  return (
                                    <div
                                      key={msg.id}
                                      className={`flex flex-col ${
                                        isSelf ? "items-end" : "items-start"
                                      } ${
                                        isGroupStart ? "mt-4 first:mt-0" : "mt-1.5"
                                      }`}
                                    >
                                      {isGroupStart && (
                                        <span className="mb-1 px-1 text-[11px] font-semibold text-[var(--d2-muted)]">
                                          {isSelf ? "You" : partner.name}
                                        </span>
                                      )}
                                      <div
                                        role="button"
                                        tabIndex={0}
                                        onClick={() => toggleSelectMessage(msg.id)}
                                        onKeyDown={(e) => {
                                          if (e.key === "Enter" || e.key === " ") {
                                            e.preventDefault();
                                            toggleSelectMessage(msg.id);
                                          }
                                        }}
                                        aria-pressed={selectedMsgIds.includes(
                                          msg.id
                                        )}
                                        title="Tap to select for Reply, Copy, or Delete"
                                        className={`max-w-[85%] sm:max-w-[78%] cursor-pointer rounded-[18px] px-4 py-3 text-[15px] sm:text-base leading-[1.55] transition-shadow focus:outline-none focus:ring-2 focus:ring-[var(--blue)] ${
                                          selectedMsgIds.includes(msg.id)
                                            ? "ring-2 ring-[var(--blue)] ring-offset-2"
                                            : ""
                                        } ${
                                          msg.deletedForEveryone
                                            ? "border border-dashed border-[var(--line)] bg-[var(--sage)] text-[var(--muted)] italic"
                                            : isSelf
                                              ? "bg-[var(--d2-lime)] text-[var(--d2-ink-on-lime)]"
                                              : "bg-[var(--d2-muted-fill)] text-[var(--d2-ink)]"
                                        }`}
                                      >
                                        {msg.replyTo && !msg.deletedForEveryone && (
                                          <div className="mb-2 rounded-[10px] border-l-2 border-[var(--blue)] bg-[var(--d2-card)]/65 px-2.5 py-1.5 text-xs">
                                            <p className="font-semibold text-[var(--ink)]">
                                              {msg.replyTo.senderName}
                                            </p>
                                            <p className="truncate text-[var(--muted)]">
                                              {msg.replyTo.preview}
                                            </p>
                                          </div>
                                        )}
                                        {msg.deletedForEveryone ? (
                                          <span>{msg.content}</span>
                                        ) : msg.type === "voice" ? (
                                          <VoiceMessageBubble
                                            voiceUrl={msg.voiceUrl}
                                            durationSec={msg.voiceDurationSec}
                                            bars={msg.voiceBars}
                                            isLightBubbleText={false}
                                          />
                                        ) : msg.type === "photo" &&
                                          msg.content ? (
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              setLightboxPhoto(msg.content);
                                            }}
                                            className="block overflow-hidden rounded-[12px] text-left focus:outline-none focus:ring-2 focus:ring-[var(--d2-ink)]"
                                          >
                                            <img
                                              src={msg.content}
                                              alt={`Photo shared in chat with ${partner.name}`}
                                              className="max-h-64 w-full max-w-[260px] rounded-[12px] object-cover"
                                            />
                                          </button>
                                        ) : msg.type === "meetup_pin" &&
                                          msg.meetupPin ? (
                                          <MeetupPinCard
                                            pin={msg.meetupPin}
                                            isSelf={isSelf}
                                          />
                                        ) : (
                                          msg.content
                                        )}
                                      </div>
                                      {isGroupEnd && (
                                        <span className="mt-1 inline-flex items-center gap-1 px-1 text-[11px] text-[var(--d2-muted)]">
                                          <span>
                                            {formatMessageTime(msg.createdAt)}
                                          </span>
                                          {isSelf && msg.status && (
                                            <span className="inline-flex items-center gap-0.5">
                                              <span>·</span>
                                              {msg.status === "sent" ? (
                                                <Check
                                                  aria-label="Sent"
                                                  className="h-3 w-3 text-[var(--blue)]"
                                                />
                                              ) : (
                                                <span>{msg.status}</span>
                                              )}
                                            </span>
                                          )}
                                        </span>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })()
                      )}

                      {activeFailed.map((f) => (
                        <div key={f.id} className="space-y-3">
                          <div className="flex flex-col items-end gap-1">
                            <div className="max-w-[85%] sm:max-w-[78%] rounded-[18px] bg-[var(--lime)] px-4 py-3 text-[15px] sm:text-base leading-[1.55] text-[var(--ink)]">
                              {f.text}
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleRetryFailed(f.id, f.text)}
                              className="text-xs font-semibold text-[var(--danger)] hover:underline"
                            >
                              Couldn’t send · Retry
                            </button>
                          </div>

                          <div className="rounded-[16px] bg-[var(--lime-soft)] p-4">
                            <p className="text-sm font-semibold text-[var(--ink)]">
                              Connection dropped
                            </p>
                            <p className="mt-0.5 text-xs text-[var(--muted)]">
                              Your message is still here. Retry when you’re back
                              online.
                            </p>
                          </div>
                        </div>
                      ))}

                      {/* Inline Date Plan Card with Voting */}
                      {datePlan && (
                        <div className="space-y-3 border-t border-[var(--sage)] pt-4">
                          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--blue)]">
                            DATE PLAN ·{" "}
                            {datePlan.status === "accepted"
                              ? "CONFIRMED"
                              : `AWAITING ${partner.name.toUpperCase()}`}
                          </p>

                          <div className="rounded-[16px] bg-[var(--lime-soft)] p-4">
                            <p className="text-sm font-semibold text-[var(--ink)]">
                              {datePlan.title}
                            </p>
                            <p className="mt-0.5 text-xs text-[var(--muted)]">
                              {datePlan.dateTimeLabel} ·{" "}
                              {datePlan.neighborhood.split(",")[0]} · Estimated ₹
                              {datePlan.estimatedTotalEach} per person
                            </p>
                          </div>

                          <div className="space-y-2">
                            {datePlan.stops.map((stop) => (
                              <div
                                key={stop.id}
                                className="flex items-center justify-between gap-3 rounded-[16px] border border-[var(--line)] bg-[var(--d2-card)] p-3.5"
                              >
                                <div>
                                  <p className="text-sm font-semibold text-[var(--ink)]">
                                    {stop.title} · {stop.time}
                                  </p>
                                  <p className="text-xs text-[var(--muted)]">
                                    {stop.votes.length === 0
                                      ? "No votes yet"
                                      : `${stop.votes.length} vote · ${
                                          stop.votes.includes("you")
                                            ? "You"
                                            : partner.name
                                        }`}
                                  </p>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleVoteStop(stop.id)}
                                  className="min-h-[48px] rounded-[8px] px-3 text-xs font-semibold text-[var(--blue)] hover:bg-[var(--sage)]"
                                >
                                  {stop.votes.includes("you") ? "Voted" : "Vote"}
                                </button>
                              </div>
                            ))}
                          </div>

                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                            {datePlan.status === "accepted" ? (
                              <Link
                                href={`/vouchers?planId=${encodeURIComponent(
                                  datePlan.id
                                )}`}
                                className="flex min-h-[48px] items-center justify-center rounded-[12px] bg-[var(--d2-lime)] px-4 text-xs font-bold text-[var(--d2-ink-on-lime)] hover:bg-[var(--d2-lime-hover)]"
                              >
                                10% Demo Voucher
                              </Link>
                            ) : (
                              <button
                                type="button"
                                onClick={handleAcceptPlan}
                                className="flex min-h-[48px] items-center justify-center rounded-[12px] bg-[var(--ink)] px-4 text-xs font-semibold text-white hover:bg-[var(--ink-hover)]"
                              >
                                Accept plan
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() =>
                                router.push(
                                  `/date-planner?convId=${encodeURIComponent(
                                    activeConversation.id
                                  )}&mode=refine`
                                )
                              }
                              className="flex min-h-[48px] items-center justify-center rounded-[12px] border border-[var(--line)] bg-[var(--sage)] px-4 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--lime-soft)]"
                            >
                              Refine
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                router.push(
                                  `/date-planner?convId=${encodeURIComponent(
                                    activeConversation.id
                                  )}&mode=rain-check`
                                )
                              }
                              className="flex min-h-[48px] items-center justify-center rounded-[12px] border border-[var(--line)] bg-[var(--d2-card)] px-4 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--sage)]"
                            >
                              Rain check
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Pinned Composer (copy/paste always enabled here) */}
                <div
                  className={`shrink-0 border-t px-3.5 py-2.5 sm:px-4 ${
                    vanishOn
                      ? "border-[var(--ink-hover)] bg-[var(--thread-surface)]"
                      : "border-[var(--sage)] bg-[var(--d2-card)]"
                  }`}
                >
                  {isBlocked ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[var(--magenta)] bg-[var(--magenta-soft)] px-4 py-2.5 text-xs font-semibold text-[var(--ink)]">
                      <span>
                        You blocked {partner.name}. Messages and calls are
                        disabled.
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setBlockedUsers(unblockUserV2(partner.id))
                        }
                        className="min-h-[48px] rounded-[10px] bg-[var(--ink)] px-4 text-xs font-semibold text-white"
                      >
                        Unblock
                      </button>
                    </div>
                  ) : isRecording ? (
                    <div
                      className={`flex items-center justify-between gap-2 rounded-[16px] border p-1.5 ${
                        vanishOn
                          ? "border-[var(--ink-hover)] bg-[var(--thread-input-bg)]"
                          : "border-[var(--ink)] bg-[var(--lime-soft)]"
                      }`}
                    >
                      <div className="flex min-h-[48px] flex-1 items-center gap-2.5 px-3">
                        <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-[var(--danger)]" />
                        <span
                          className={`text-sm font-semibold tabular-nums ${
                            vanishOn ? "text-[var(--white)]" : "text-[var(--ink)]"
                          }`}
                        >
                          Recording {formatVoiceDuration(recordingSec)}
                        </span>
                        {isSimulatedMic && (
                          <span className="rounded-full bg-[var(--white)] px-2 py-0.5 text-[10px] font-semibold text-[var(--muted)]">
                            Demo mic
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={cancelRecording}
                        aria-label="Cancel voice recording"
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-[var(--line)] bg-[var(--white)] text-[var(--danger)] hover:bg-[var(--danger-soft)]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSendVoiceNote()}
                        aria-label="Send voice message"
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--lime)] text-[var(--ink)] border border-[var(--ink)] hover:bg-[var(--lime-hover)]"
                      >
                        <ArrowUp className="h-5 w-5" />
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-2.5">
                      {/* "KEEP IT GOING" only renders with a shared interest, only fills an empty composer, and never auto-sends */}
                      {partner.interests && partner.interests.length > 0 && (() => {
                        const sharedInterest = partner.interests[0];
                        const suggestedText = `Hey ${partner.name}, what do you love most about ${sharedInterest.toLowerCase()}?`;
                        const composerEmpty = draft.trim().length === 0;

                        return (
                          <button
                            type="button"
                            disabled={!composerEmpty}
                            onClick={() => {
                              if (draft.trim().length > 0) return;
                              setDraft(suggestedText);
                              composerInputRef.current?.focus();
                            }}
                            className={`w-full rounded-[14px] px-4 py-2.5 text-left transition-colors disabled:opacity-60 ${
                              vanishOn
                                ? "border border-[var(--ink-hover)] bg-[var(--ink)] text-white hover:bg-[var(--ink-hover)]"
                                : "border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] text-[var(--d2-ink)] hover:bg-[var(--d2-pale-lime)]"
                            }`}
                          >
                            <p
                              className={`text-[10px] font-bold uppercase tracking-[0.08em] ${
                                vanishOn
                                  ? "text-[var(--lime)]"
                                  : "text-[var(--d2-muted)]"
                              }`}
                            >
                              KEEP IT GOING
                            </p>
                            <p
                              className={`mt-0.5 text-xs font-medium sm:text-sm ${
                                vanishOn ? "text-white" : "text-[var(--d2-ink)]"
                              }`}
                            >
                              Ask {partner.name} about {sharedInterest.toLowerCase()}.
                            </p>
                          </button>
                        );
                      })()}

                      {!vanishOn && replyToMsg && (
                        <div className="flex items-center justify-between gap-2 rounded-[12px] border border-[var(--line)] bg-[var(--sage)] px-3.5 py-2 text-xs">
                          <div className="min-w-0 border-l-2 border-[var(--blue)] pl-2.5">
                            <p className="font-semibold text-[var(--ink)]">
                              Replying to {replyToMsg.senderName}
                            </p>
                            <p className="truncate text-[var(--muted)]">
                              {replyToMsg.preview}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setReplyToMsg(null)}
                            aria-label="Cancel reply"
                            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[var(--muted)] hover:bg-[var(--d2-card)]"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      )}

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          void handleSend();
                        }}
                        className={`flex items-center gap-1 rounded-[16px] border p-1 sm:gap-1.5 sm:p-1.5 ${
                          vanishOn
                            ? "border-[var(--ink-hover)] bg-[var(--thread-input-bg)]"
                            : "border-[var(--line)] bg-[var(--white)]"
                        }`}
                      >
                        <input
                          ref={photoInputRef}
                          type="file"
                          accept="image/*"
                          onChange={(e) => void handleSelectPhotoFile(e)}
                          className="hidden"
                          aria-label="Choose image attachment"
                        />
                        <button
                          type="button"
                          onClick={() => photoInputRef.current?.click()}
                          aria-label="Attach photo"
                          title="Attach photo"
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors ${
                            vanishOn
                              ? "bg-[var(--ink)] text-[var(--lime)] hover:bg-[var(--ink-hover)]"
                              : "bg-[var(--sage)] text-[var(--ink)] hover:bg-[var(--lime-soft)]"
                          }`}
                        >
                          <ImagePlus className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setMeetupPinOpen(true)}
                          aria-label="Send meetup pin"
                          title="Send meetup pin"
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors ${
                            vanishOn
                              ? "bg-[var(--ink)] text-[var(--lime)] hover:bg-[var(--ink-hover)]"
                              : "bg-[var(--sage)] text-[var(--ink)] hover:bg-[var(--lime-soft)]"
                          }`}
                        >
                          <MapPin className="h-4 w-4" />
                        </button>
                        <input
                          ref={composerInputRef}
                          type="text"
                          value={draft}
                          onChange={(e) => setDraft(e.target.value)}
                          placeholder={
                            vanishOn
                              ? `Message ${partner.name} (Vanish Mode)…`
                              : "Write a message…"
                          }
                          className={`min-h-[48px] min-w-0 flex-1 bg-transparent px-2 text-[15px] focus:outline-none sm:px-3 sm:text-base ${
                            vanishOn
                              ? "text-white placeholder:text-white/75"
                              : "text-[var(--ink)] placeholder:text-[var(--muted)]"
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => void startRecording()}
                          aria-label="Record voice message"
                          title="Record voice message"
                          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors ${
                            vanishOn
                              ? "bg-[var(--ink)] text-[var(--lime)] hover:bg-[var(--ink-hover)]"
                              : "bg-[var(--sage)] text-[var(--ink)] hover:bg-[var(--lime-soft)]"
                          }`}
                        >
                          <Mic className="h-4 w-4" />
                        </button>
                        <button
                          type="submit"
                          aria-label="Send message"
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--d2-lime)] text-[var(--d2-ink-on-lime)] hover:bg-[var(--d2-lime-hover)] sm:h-12 sm:w-12"
                        >
                          <ArrowUp className="h-5 w-5" />
                        </button>
                      </form>
                    </div>
                  )}
                </div>

                {/* Chat Tools & Confirmation Dialogs */}
                {sheetMode !== "none" && (
                  <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Chat tools"
                    onClick={() => setSheetMode("none")}
                    className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--scrim)] p-4 backdrop-blur-sm sm:items-center"
                  >
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-[24px] border border-[var(--line)] bg-[var(--d2-card)] text-[var(--ink)] shadow-2xl"
                    >
                      {sheetMode === "tools" && (
                        <div className="space-y-3 p-6">
                          <div className="flex items-center justify-between">
                            <h2 className="text-xl font-semibold text-[var(--ink)]">
                              Chat Options
                            </h2>
                            <button
                              type="button"
                              onClick={() => setSheetMode("none")}
                              className="min-h-[40px] px-2 text-xs font-semibold text-[var(--muted)] hover:underline"
                            >
                              Close
                            </button>
                          </div>

                          <div className="space-y-2.5">
                            <button
                              type="button"
                              onClick={() => setSheetMode("ai_coach")}
                              className="flex min-h-[60px] w-full items-center justify-between gap-3 rounded-[16px] border border-[var(--ink)] bg-[var(--lime)] px-4 py-3 text-left hover:bg-[var(--lime-hover)]"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <Sparkles className="h-5 w-5 shrink-0 text-[var(--ink)]" />
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-[var(--ink)]">
                                    AI Chat &amp; Private Coach
                                  </p>
                                  <p className="truncate text-xs text-[var(--ink)]/80">
                                    Private reply ideas &amp; dating advice (never auto-sent).
                                  </p>
                                </div>
                              </div>
                              <ChevronRight className="h-5 w-5 shrink-0 text-[var(--ink)]" />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setSheetMode("none");
                                router.push(
                                  `/date-planner?convId=${encodeURIComponent(
                                    activeConversation.id
                                  )}`
                                );
                              }}
                              className="flex min-h-[60px] w-full items-center justify-between gap-3 rounded-[16px] border border-[var(--line)] bg-[var(--d2-card)] px-4 py-3 text-left hover:bg-[var(--sage)]"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <CalendarHeart className="h-5 w-5 shrink-0 text-[var(--blue)]" />
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-[var(--ink)]">
                                    Date Planner
                                  </p>
                                  <p className="truncate text-xs text-[var(--muted)]">
                                    Build a shared itinerary together.
                                  </p>
                                </div>
                              </div>
                              <ChevronRight className="h-5 w-5 shrink-0 text-[var(--blue)]" />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setSheetMode("none");
                                router.push(
                                  `/icebreakers?convId=${encodeURIComponent(
                                    activeConversation.id
                                  )}`
                                );
                              }}
                              className="flex min-h-[60px] w-full items-center justify-between gap-3 rounded-[16px] border border-[var(--line)] bg-[var(--d2-card)] px-4 py-3 text-left hover:bg-[var(--sage)]"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <Gamepad2 className="h-5 w-5 shrink-0 text-[var(--blue)]" />
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-[var(--ink)]">
                                    Icebreakers &amp; Games
                                  </p>
                                  <p className="truncate text-xs text-[var(--muted)]">
                                    Play trivia, 2 Truths &amp; a Lie, or Would You Rather.
                                  </p>
                                </div>
                              </div>
                              <ChevronRight className="h-5 w-5 shrink-0 text-[var(--blue)]" />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                if (vanishOn) {
                                  exitVanishMode();
                                  setSheetMode("none");
                                } else {
                                  setSheetMode("vanish_confirm");
                                }
                              }}
                              className={`flex min-h-[60px] w-full items-center justify-between gap-3 rounded-[16px] border px-4 py-3 text-left ${
                                vanishOn
                                  ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                                  : "border-[var(--line)] bg-[var(--d2-card)] hover:bg-[var(--sage)]"
                              }`}
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <EyeOff
                                  className={`h-5 w-5 shrink-0 ${
                                    vanishOn ? "text-[var(--lime)]" : "text-[var(--ink)]"
                                  }`}
                                />
                                <div className="min-w-0">
                                  <p
                                    className={`text-sm font-semibold ${
                                      vanishOn ? "text-white" : "text-[var(--ink)]"
                                    }`}
                                  >
                                    {vanishOn ? "Vanish Mode (On)" : "Vanish Mode"}
                                  </p>
                                  <p
                                    className={`truncate text-xs ${
                                      vanishOn
                                        ? "text-[var(--lime)]"
                                        : "text-[var(--muted)]"
                                    }`}
                                  >
                                    {vanishOn
                                      ? "Tap to turn off disappearing messages."
                                      : "Switch thread to disappearing messages."}
                                  </p>
                                </div>
                              </div>
                              <ChevronRight
                                className={`h-5 w-5 shrink-0 ${
                                  vanishOn ? "text-[var(--lime)]" : "text-[var(--ink)]"
                                }`}
                              />
                            </button>

                            <button
                              type="button"
                              onClick={() => setSheetMode("theme")}
                              className="flex min-h-[60px] w-full items-center justify-between gap-3 rounded-[16px] border border-[var(--line)] bg-[var(--d2-card)] px-4 py-3 text-left hover:bg-[var(--sage)]"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <Palette className="h-5 w-5 shrink-0 text-[var(--blue)]" />
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-[var(--ink)]">
                                    Chat Theme &amp; Wallpaper
                                  </p>
                                  <p className="truncate text-xs text-[var(--muted)]">
                                    Choose a preset or upload a custom background.
                                  </p>
                                </div>
                              </div>
                              <ChevronRight className="h-5 w-5 shrink-0 text-[var(--blue)]" />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setSimulateOffline((o) => !o);
                                setSheetMode("none");
                              }}
                              className={`flex min-h-[60px] w-full items-center justify-between gap-3 rounded-[16px] border px-4 py-3 text-left ${
                                simulateOffline
                                  ? "border-[var(--danger)] bg-[var(--danger-soft)]"
                                  : "border-[var(--line)] bg-[var(--d2-card)] hover:bg-[var(--sage)]"
                              }`}
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                {simulateOffline ? (
                                  <WifiOff className="h-5 w-5 shrink-0 text-[var(--danger)]" />
                                ) : (
                                  <Wifi className="h-5 w-5 shrink-0 text-[var(--blue)]" />
                                )}
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-[var(--ink)]">
                                    {simulateOffline
                                      ? "Connection: Offline (Tap to reconnect)"
                                      : "Session Connection: Online"}
                                  </p>
                                  <p className="truncate text-xs text-[var(--muted)]">
                                    Toggle simulated offline drop &amp; message retry.
                                  </p>
                                </div>
                              </div>
                              <ChevronRight className="h-5 w-5 shrink-0 text-[var(--muted)]" />
                            </button>

                            <Link
                              href="/plans"
                              onClick={() => setSheetMode("none")}
                              className="flex min-h-[64px] w-full items-center justify-between rounded-[14px] border border-[var(--line)] bg-[var(--sage)] px-4 py-3 text-left transition-colors hover:bg-[var(--lime-soft)]"
                            >
                              <div>
                                <p className="text-sm font-semibold text-[var(--ink)]">
                                  Subscription &amp; Billing
                                </p>
                                <p className="text-xs text-[var(--muted)]">
                                  {summaryLabel}
                                </p>
                              </div>
                              <CreditCard className="h-5 w-5 text-[var(--blue)]" />
                            </Link>

                            <div className="grid grid-cols-2 gap-2.5 pt-1">
                              <button
                                type="button"
                                onClick={() => {
                                  if (isMuted) {
                                    setMutedIds(
                                      toggleMutedChatIdV2(activeConversation.id)
                                    );
                                    setSheetMode("none");
                                  } else {
                                    setSheetMode("mute_confirm");
                                  }
                                }}
                                className={`flex min-h-[48px] items-center justify-center gap-1.5 rounded-[14px] border px-3 text-xs font-semibold transition-colors ${
                                  isMuted
                                    ? "border-[var(--ink)] bg-[var(--lime-soft)] text-[var(--ink)]"
                                    : "border-[var(--line)] bg-[var(--sage)] text-[var(--ink)] hover:bg-[var(--sage)]"
                                }`}
                              >
                                <BellOff className="h-3.5 w-3.5" />
                                <span>{isMuted ? "Unmute" : "Mute"}</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  if (isBlocked) {
                                    setBlockedUsers(unblockUserV2(partner.id));
                                    setSheetMode("none");
                                  } else {
                                    setSheetMode("block_confirm");
                                  }
                                }}
                                className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-[14px] border border-[var(--magenta)] bg-[var(--magenta-soft)] px-3 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--magenta-soft)]"
                              >
                                <ShieldBan className="h-3.5 w-3.5" />
                                <span>
                                  {isBlocked ? "Unblock" : "Block"}
                                </span>
                              </button>
                            </div>

                            <button
                              type="button"
                              onClick={() => setSheetMode("clear_confirm")}
                              className="flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-[14px] border border-[var(--line)] bg-[var(--sage)] px-4 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--sage)]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Clear Chat</span>
                            </button>

                            <div className="grid grid-cols-2 gap-2">
                              <button
                                type="button"
                                onClick={() => {
                                  setSheetMode("none");
                                  setReportOpen(true);
                                }}
                                className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-[14px] border border-[var(--line)] bg-[var(--sage)] px-3 text-xs font-semibold text-[var(--ink)] hover:opacity-85"
                              >
                                <Flag className="h-3.5 w-3.5" />
                                <span>Report</span>
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setSheetMode("none");
                                  setUnmatchOpen(true);
                                }}
                                className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-[14px] border border-[var(--d2-danger,var(--danger))]/40 bg-[var(--d2-danger-soft,var(--danger-soft))] px-3 text-xs font-semibold text-[var(--d2-danger,var(--danger))] hover:opacity-85"
                              >
                                <UserX className="h-3.5 w-3.5" />
                                <span>Unmatch</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      )}

                      {sheetMode === "ai_coach" && (
                        <AiCoachPanel
                          conversationId={activeConversation.id}
                          partnerId={partner.id}
                          partnerName={partner.name}
                          partnerInterests={partner.interests ?? []}
                          lastPartnerMessage={
                            [...standardMessages]
                              .reverse()
                              .find((m) => m.senderId !== "current-user")?.content
                          }
                          onInsertReply={(text) => {
                            setDraft(text);
                            setSheetMode("none");
                            setTimeout(() => composerInputRef.current?.focus(), 60);
                          }}
                          onBackToTools={() => setSheetMode("tools")}
                        />
                      )}

                      {sheetMode === "delete_confirm" && (
                        <div className="space-y-4 p-6">
                          <h2 className="text-xl font-semibold text-[var(--ink)]">
                            Delete {selectedMsgIds.length === 1 ? "message" : `${selectedMsgIds.length} messages`}?
                          </h2>
                          <p className="text-sm leading-relaxed text-[var(--muted)]">
                            {canDeleteForEveryone
                              ? "You can remove this for everyone in the chat (available within 15 minutes of sending) or only for yourself."
                              : "Delete for everyone is available only for your own messages sent within the last 15 minutes."}
                          </p>
                          <div className="space-y-2.5">
                            {canDeleteForEveryone && (
                              <button
                                type="button"
                                onClick={handleDeleteForEveryone}
                                className="flex min-h-[48px] w-full items-center justify-center rounded-[14px] bg-[var(--danger)] px-5 text-sm font-semibold text-white hover:opacity-90"
                              >
                                Delete for everyone
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={handleDeleteForMe}
                              className="flex min-h-[48px] w-full items-center justify-center rounded-[14px] border border-[var(--line)] bg-[var(--sage)] px-5 text-sm font-semibold text-[var(--ink)] hover:bg-[var(--lime-soft)]"
                            >
                              Delete for me
                            </button>
                            <button
                              type="button"
                              onClick={() => setSheetMode("none")}
                              className="v2-btn-secondary w-full"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}

                      {sheetMode === "capture_limits" && (
                        <div className="space-y-4 p-6">
                          <div className="flex items-center gap-2.5">
                            <ShieldCheck className="h-5 w-5 text-[var(--blue)]" />
                            <h2 className="text-xl font-semibold text-[var(--ink)]">
                              Vanish Mode &amp; Capture Limits
                            </h2>
                          </div>
                          <p className="text-sm leading-relaxed text-[var(--muted)]">
                            Vanish messages auto-expire after {vanishTtlSec} seconds or as soon as you leave this thread. Copy and context menus inside the thread are blocked, and PrintScreen triggers a banner notice—though web browsers cannot prevent hardware or OS screenshots.
                          </p>
                          <button
                            type="button"
                            onClick={() => setSheetMode("none")}
                            className="v2-btn-primary w-full"
                          >
                            Got it
                          </button>
                        </div>
                      )}

                      {sheetMode === "theme" && (
                        <div className="overflow-hidden">
                          <ChatThemeDrawer
                            matchName={partner.name}
                            currentTheme={activeSavedTheme}
                            onSelectTheme={(nextTheme) => {
                              writeChatThemeForConversation(
                                activeConversation.id,
                                nextTheme
                              );
                              setChatThemeMap((prev) => ({
                                ...prev,
                                [activeConversation.id]: nextTheme,
                              }));
                            }}
                            onClose={() => setSheetMode("none")}
                          />
                        </div>
                      )}

                      {sheetMode === "vanish_confirm" && (
                        <div className="space-y-4 p-6">
                          <h2 className="text-xl font-semibold text-[var(--ink)]">
                            Turn on Vanish Mode?
                          </h2>
                          <p className="text-sm leading-relaxed text-[var(--muted)]">
                            Viewed messages disappear when you leave this chat or
                            turn Vanish Mode off. Only this thread switches to
                            ephemeral mode.
                          </p>
                          <div className="space-y-2.5">
                            <button
                              type="button"
                              onClick={() => setSheetMode("ai_coach")}
                              className="flex min-h-[60px] w-full items-center justify-between gap-3 rounded-[16px] border border-[var(--ink)] bg-[var(--lime)] px-4 py-3 text-left hover:bg-[var(--lime-hover)]"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <Sparkles className="h-5 w-5 shrink-0 text-[var(--ink)]" />
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-[var(--ink)]">
                                    AI Chat &amp; Private Coach
                                  </p>
                                  <p className="truncate text-xs text-[var(--ink)]/80">
                                    Private reply ideas &amp; dating advice (never auto-sent).
                                  </p>
                                </div>
                              </div>
                              <ChevronRight className="h-5 w-5 shrink-0 text-[var(--ink)]" />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                enterVanishMode();
                                setSheetMode("none");
                              }}
                              className="flex min-h-[48px] w-full items-center justify-center rounded-[14px] bg-[var(--ink)] px-5 text-sm font-semibold text-white hover:bg-[var(--ink-hover)]"
                            >
                              Turn on Vanish Mode
                            </button>
                            <button
                              type="button"
                              onClick={() => setSheetMode("none")}
                              className="v2-btn-secondary w-full"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}

                      {sheetMode === "mute_confirm" && (
                        <div className="space-y-4 p-6">
                          <h2 className="text-xl font-semibold text-[var(--ink)]">
                            Mute {partner.name}?
                          </h2>
                          <p className="text-sm leading-relaxed text-[var(--muted)]">
                            Unread badges and notifications for this
                            conversation will be suppressed until you unmute it.
                          </p>
                          <div className="space-y-2.5">
                            <button
                              type="button"
                              onClick={() => setSheetMode("ai_coach")}
                              className="flex min-h-[60px] w-full items-center justify-between gap-3 rounded-[16px] border border-[var(--ink)] bg-[var(--lime)] px-4 py-3 text-left hover:bg-[var(--lime-hover)]"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <Sparkles className="h-5 w-5 shrink-0 text-[var(--ink)]" />
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-[var(--ink)]">
                                    AI Chat &amp; Private Coach
                                  </p>
                                  <p className="truncate text-xs text-[var(--ink)]/80">
                                    Private reply ideas &amp; dating advice (never auto-sent).
                                  </p>
                                </div>
                              </div>
                              <ChevronRight className="h-5 w-5 shrink-0 text-[var(--ink)]" />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setMutedIds(
                                  toggleMutedChatIdV2(activeConversation.id)
                                );
                                setSheetMode("none");
                              }}
                              className="flex min-h-[48px] w-full items-center justify-center rounded-[14px] bg-[var(--ink)] px-5 text-sm font-semibold text-white hover:bg-[var(--ink-hover)]"
                            >
                              Mute conversation
                            </button>
                            <button
                              type="button"
                              onClick={() => setSheetMode("tools")}
                              className="v2-btn-secondary w-full"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}

                      {sheetMode === "clear_confirm" && (
                        <div className="space-y-4 p-6">
                          <h2 className="text-xl font-semibold text-[var(--ink)]">
                            Clear chat?
                          </h2>
                          <p className="text-sm leading-relaxed text-[var(--muted)]">
                            This permanently clears messages and vanish history
                            in your thread with {partner.name}.
                          </p>
                          <div className="space-y-2.5">
                            <button
                              type="button"
                              onClick={() => setSheetMode("ai_coach")}
                              className="flex min-h-[60px] w-full items-center justify-between gap-3 rounded-[16px] border border-[var(--ink)] bg-[var(--lime)] px-4 py-3 text-left hover:bg-[var(--lime-hover)]"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <Sparkles className="h-5 w-5 shrink-0 text-[var(--ink)]" />
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-[var(--ink)]">
                                    AI Chat &amp; Private Coach
                                  </p>
                                  <p className="truncate text-xs text-[var(--ink)]/80">
                                    Private reply ideas &amp; dating advice (never auto-sent).
                                  </p>
                                </div>
                              </div>
                              <ChevronRight className="h-5 w-5 shrink-0 text-[var(--ink)]" />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                addClearedChatIdV2(activeConversation.id);
                                setConversations((prev) =>
                                  prev.map((c) =>
                                    c.id === activeConversation.id
                                      ? {
                                          ...c,
                                          messages: [],
                                          lastMessage: "Chat cleared",
                                          unreadCount: 0,
                                        }
                                      : c
                                  )
                                );
                                clearEphemeralVanishData();
                                setFailedMessages((prev) => ({
                                  ...prev,
                                  [activeConversation.id]: [],
                                }));
                                setSheetMode("none");
                              }}
                              className="flex min-h-[48px] w-full items-center justify-center rounded-[14px] bg-[var(--danger)] px-5 text-sm font-semibold text-white hover:opacity-90"
                            >
                              Clear messages
                            </button>
                            <button
                              type="button"
                              onClick={() => setSheetMode("tools")}
                              className="v2-btn-secondary w-full"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}

                      {sheetMode === "block_confirm" && (
                        <div className="space-y-4 p-6">
                          <h2 className="text-xl font-semibold text-[var(--ink)]">
                            Block {partner.name}?
                          </h2>
                          <p className="text-sm leading-relaxed text-[var(--muted)]">
                            {partner.name} won’t be able to message you or join
                            calls, and your composer will be disabled until you
                            unblock them.
                          </p>
                          <div className="space-y-2.5">
                            <button
                              type="button"
                              onClick={() => setSheetMode("ai_coach")}
                              className="flex min-h-[60px] w-full items-center justify-between gap-3 rounded-[16px] border border-[var(--ink)] bg-[var(--lime)] px-4 py-3 text-left hover:bg-[var(--lime-hover)]"
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <Sparkles className="h-5 w-5 shrink-0 text-[var(--ink)]" />
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-[var(--ink)]">
                                    AI Chat &amp; Private Coach
                                  </p>
                                  <p className="truncate text-xs text-[var(--ink)]/80">
                                    Private reply ideas &amp; dating advice (never auto-sent).
                                  </p>
                                </div>
                              </div>
                              <ChevronRight className="h-5 w-5 shrink-0 text-[var(--ink)]" />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setBlockedUsers(
                                  blockUserV2(partner.id, partner.name)
                                );
                                setSheetMode("none");
                              }}
                              className="flex min-h-[48px] w-full items-center justify-center rounded-[14px] bg-[var(--danger)] px-5 text-sm font-semibold text-white hover:opacity-90"
                            >
                              Block {partner.name}
                            </button>
                            <button
                              type="button"
                              onClick={() => setSheetMode("tools")}
                              className="v2-btn-secondary w-full"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {voiceCallOpen && (
                  <AudioCallOverlay
                    partnerId={partner.id}
                    partnerName={partner.name}
                    partnerPhotoUrl={partner.photoUrl}
                    conversationId={activeConversation.id}
                    onEndCall={() => setVoiceCallOpen(false)}
                  />
                )}

                <SosOverlay
                  open={sosOpen}
                  partnerName={partner.name}
                  contextLabel="Chat safety"
                  onClose={() => setSosOpen(false)}
                />

                <ReportDialog
                  open={reportOpen}
                  partnerId={partner.id}
                  partnerName={partner.name}
                  conversationId={activeConversation.id}
                  onClose={() => setReportOpen(false)}
                />

                <UnmatchDialog
                  open={unmatchOpen}
                  partnerName={partner.name}
                  onConfirm={handleConfirmUnmatch}
                  onClose={() => setUnmatchOpen(false)}
                />

                <PhotoAttachmentPreviewModal
                  attachment={pendingPhoto}
                  partnerName={partner.name}
                  vanishOn={vanishOn}
                  sending={sendingPhoto}
                  error={photoError}
                  onSend={handleConfirmSendPhoto}
                  onCancel={() => {
                    setPendingPhoto(null);
                    setPhotoError(null);
                  }}
                />

                <MeetupPinComposerModal
                  open={meetupPinOpen}
                  partnerName={partner.name}
                  vanishOn={vanishOn}
                  onSend={handleSendMeetupPin}
                  onClose={() => setMeetupPinOpen(false)}
                />

                {lightboxPhoto && (
                  <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Photo preview"
                    onClick={() => setLightboxPhoto(null)}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--scrim)] p-4 backdrop-blur-sm"
                  >
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="relative max-h-[88dvh] max-w-2xl overflow-hidden rounded-[20px] border border-[var(--line)] bg-[var(--d2-card)] p-2 shadow-2xl"
                    >
                      <button
                        type="button"
                        onClick={() => setLightboxPhoto(null)}
                        aria-label="Close photo preview"
                        className="absolute right-4 top-4 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full bg-[var(--d2-card)]/90 text-[var(--ink)] shadow-md hover:opacity-90"
                      >
                        <X className="h-5 w-5" />
                      </button>
                      <img
                        src={lightboxPhoto}
                        alt={`Full photo from chat with ${partner.name}`}
                        className="max-h-[82dvh] w-auto max-w-full rounded-[14px] object-contain"
                      />
                    </div>
                  </div>
                )}
              </>
            )}
          </section>
        </div>
      </AppShellV2>
    </OnboardingGuard>
  );
}
