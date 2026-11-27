"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Date2Logo } from "@/components/auth/Date2Logo";
import { ProfileAccountMenu } from "@/components/auth/ProfileAccountMenu";
import { registerLogoutCleanup } from "@/lib/auth/sessionCleanup";
import { DATE2_STORAGE_KEYS } from "@/lib/storage/date2Storage";
import type { AuthUser } from "@/services/auth/types";
import {
  ChatServiceError,
  chatService,
  type ChatConnectionStatus,
  type ChatConversation,
  type ChatMessage,
  type ChatSocketConnection,
  type ChatStreamEvent,
  type DatePlanChatPayload,
} from "@/services/chat/chatService";
import { clearMockEphemeralMessages } from "@/services/chat/mockChatService";
import { ChatSection } from "./ChatSection";
import { FloatingMessagesWidget } from "./FloatingMessagesWidget";
import { GameSection } from "./GameSection";
import { MatchSection } from "./MatchSection";
import {
  IncomingCallPrompt,
  type IncomingCallData,
} from "./workspace/IncomingCallPrompt";
import {
  VideoCallOverlay,
  type ActiveVcCall,
} from "./workspace/VideoCallOverlay";

type DashboardTab = "match" | "chat" | "game";

interface HomeDashboardProps {
  user?: AuthUser;
}

function mergeIncomingMessage(
  existing: ChatMessage[],
  incoming: ChatMessage
): ChatMessage[] {
  const alreadyExists = existing.some(
    (m) =>
      m.id === incoming.id ||
      (incoming.clientMessageId &&
        m.clientMessageId === incoming.clientMessageId)
  );
  if (alreadyExists) {
    return existing.map((m) =>
      m.id === incoming.id ||
      (incoming.clientMessageId &&
        m.clientMessageId === incoming.clientMessageId)
        ? { ...m, ...incoming, status: "sent" }
        : m
    );
  }
  return [...existing, { ...incoming, status: incoming.status ?? "sent" }];
}

export function HomeDashboard({ user }: HomeDashboardProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>("match");
  const [isBlackMode, setIsBlackMode] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(DATE2_STORAGE_KEYS.theme);
      const isBlack = saved === "black" || saved === "dark";
      setIsBlackMode(isBlack);
      document.documentElement.classList.toggle("dark", isBlack);
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const handleToggleBlackMode = useCallback(() => {
    setIsBlackMode((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(
          DATE2_STORAGE_KEYS.theme,
          next ? "black" : "light"
        );
        document.documentElement.classList.toggle("dark", next);
      } catch {
        // Ignore storage access errors
      }
      return next;
    });
  }, []);

  // Shared Chat & Match-derived Conversations State
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [currentUserId, setCurrentUserId] = useState<string>(
    user?.id ?? "current-user"
  );
  const [selectedConversationId, setSelectedConversationId] = useState<
    string | null
  >(null);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [conversationsError, setConversationsError] = useState<string | null>(
    null
  );
  const [isChatMock, setIsChatMock] = useState(false);

  const [chatConnectionStatus, setChatConnectionStatus] =
    useState<ChatConnectionStatus>("disconnected");
  const [typingByConversation, setTypingByConversation] = useState<
    Record<string, string | null>
  >({});

  // Feature 5: Vanish Mode & Video Call State
  const [vanishToggling, setVanishToggling] = useState(false);
  const [vanishError, setVanishError] = useState<string | null>(null);

  const [startingCall, setStartingCall] = useState(false);
  const [callError, setCallError] = useState<string | null>(null);
  const [incomingCall, setIncomingCall] = useState<IncomingCallData | null>(
    null
  );
  const [incomingCallBusy, setIncomingCallBusy] = useState(false);
  const [activeCall, setActiveCall] = useState<ActiveVcCall | null>(null);
  const [vcSignal, setVcSignal] = useState<{
    signalType: "offer" | "answer" | "ice_candidate" | "ended" | "declined";
    sdp?: RTCSessionDescriptionInit;
    candidate?: RTCIceCandidateInit;
  } | null>(null);

  const socketRef = useRef<ChatSocketConnection | null>(null);
  const selectedConvRef = useRef<string | null>(null);
  const conversationsRef = useRef<ChatConversation[]>([]);
  conversationsRef.current = conversations;
  const activeTabRef = useRef<DashboardTab>(activeTab);
  const activeCallRef = useRef<ActiveVcCall | null>(null);

  selectedConvRef.current = selectedConversationId;
  activeTabRef.current = activeTab;
  activeCallRef.current = activeCall;

  const loadConversations = useCallback(async (signal?: AbortSignal) => {
    setLoadingConversations(true);
    setConversationsError(null);
    try {
      const response = await chatService.getConversations(signal);
      setConversations(response.conversations ?? []);
      if (response.currentUserId) {
        setCurrentUserId(response.currentUserId);
      }
      setIsChatMock(Boolean(response.isMockResponse));

      setSelectedConversationId((prev) => {
        if (prev && response.conversations.some((c) => c.id === prev)) {
          return prev;
        }
        return response.conversations[0]?.id ?? null;
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setConversationsError(
        err instanceof ChatServiceError
          ? err.message
          : "Unable to load your conversations."
      );
    } finally {
      setLoadingConversations(false);
    }
  }, []);

  const handleStreamEvent = useCallback((event: ChatStreamEvent) => {
    if (event.type === "message") {
      const msg = event.message;
      setConversations((prev) => {
        const exists = prev.some((c) => c.id === msg.conversationId);
        if (!exists) return prev;

        return prev.map((conv) => {
          if (conv.id !== msg.conversationId) return conv;
          const isCurrentlyViewing =
            activeTabRef.current === "chat" &&
            selectedConvRef.current === conv.id;

          return {
            ...conv,
            messages: mergeIncomingMessage(conv.messages ?? [], msg),
            lastMessage: msg.isEphemeral ? conv.lastMessage : msg.content,
            lastMessageAt: msg.isEphemeral
              ? conv.lastMessageAt
              : msg.createdAt ?? conv.lastMessageAt,
            unreadCount: isCurrentlyViewing ? 0 : conv.unreadCount + 1,
          };
        });
      });
      return;
    }

    if (event.type === "message_ack") {
      setConversations((prev) =>
        prev.map((conv) => ({
          ...conv,
          messages: (conv.messages ?? []).map((m) =>
            m.clientMessageId === event.clientMessageId
              ? {
                  ...m,
                  id: event.messageId || m.id,
                  createdAt: event.createdAt ?? m.createdAt,
                  status: "sent",
                }
              : m
          ),
        }))
      );
      return;
    }

    if (event.type === "typing") {
      setTypingByConversation((prev) => ({
        ...prev,
        [event.conversationId]: event.isTyping
          ? event.userName || "Match"
          : null,
      }));
      return;
    }

    if (event.type === "read") {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === event.conversationId ? { ...c, unreadCount: 0 } : c
        )
      );
      return;
    }

    if (event.type === "vanish_mode") {
      setConversations((prev) =>
        prev.map((c) =>
          c.id === event.conversationId
            ? {
                ...c,
                vanishEnabled: event.enabled,
                messages: event.enabled
                  ? c.messages
                  : (c.messages ?? []).filter((m) => !m.isEphemeral),
              }
            : c
        )
      );
      return;
    }

    if (event.type === "vc_incoming") {
      if (!activeCallRef.current) {
        setIncomingCall({
          callId: event.callId,
          conversationId: event.conversationId,
          callerId: event.callerId,
          callerName: event.callerName,
          callerPhotoUrl: event.callerPhotoUrl,
        });
      }
      return;
    }

    if (event.type === "vc_signal") {
      setVcSignal({
        signalType: event.signalType,
        sdp: event.sdp,
        candidate: event.candidate,
      });
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadConversations(controller.signal);

    socketRef.current = chatService.connectStream({
      onStatusChange: setChatConnectionStatus,
      onEvent: handleStreamEvent,
    });

    const unregisterLogout = registerLogoutCleanup(() => {
      socketRef.current?.close();
      socketRef.current = null;
      clearMockEphemeralMessages();
      setActiveCall(null);
      setIncomingCall(null);
      setConversations([]);
      setSelectedConversationId(null);
    });

    return () => {
      unregisterLogout();
      controller.abort();
      socketRef.current?.close();
    };
  }, [loadConversations, handleStreamEvent]);

  const handleSelectConversation = useCallback((conversationId: string) => {
    setVanishError(null);
    setCallError(null);
    setSelectedConversationId(conversationId);
    setConversations((prev) =>
      prev.map((c) => {
        if (c.id === conversationId) {
          return { ...c, unreadCount: 0 };
        }
        // Clear ephemeral messages from conversations when exiting them
        return c.vanishEnabled
          ? {
              ...c,
              messages: (c.messages ?? []).filter((m) => !m.isEphemeral),
            }
          : c;
      })
    );
    socketRef.current?.markRead(conversationId);
  }, []);

  const handleSendMessage = useCallback(
    (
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
    ): boolean => {
      const clientMessageId = `client-${Date.now()}-${Math.random()
        .toString(36)
        .slice(2, 7)}`;

      const optimistic: ChatMessage = {
        id: clientMessageId,
        clientMessageId,
        conversationId,
        senderId: currentUserId,
        content,
        type: options?.type ?? "text",
        datePlan: options?.datePlan,
        photoDataUrl: options?.photoDataUrl,
        voiceUrl: options?.voiceUrl,
        voiceDurationSec: options?.voiceDurationSec,
        voiceBars: options?.voiceBars,
        stickerId: options?.stickerId,
        isEphemeral: Boolean(options?.isEphemeral),
        createdAt: new Date().toISOString(),
        status: "sending",
      };

      const sent =
        socketRef.current?.sendMessage({
          conversationId,
          content,
          clientMessageId,
          isEphemeral: options?.isEphemeral,
          type: options?.type,
          datePlan: options?.datePlan,
          photoDataUrl: options?.photoDataUrl,
          voiceUrl: options?.voiceUrl,
          voiceDurationSec: options?.voiceDurationSec,
          voiceBars: options?.voiceBars,
          stickerId: options?.stickerId,
        }) ?? false;

      setConversations((prev) =>
        prev.map((c) =>
          c.id === conversationId
            ? {
                ...c,
                messages: [
                  ...(c.messages ?? []),
                  { ...optimistic, status: sent ? "sending" : "failed" },
                ],
                lastMessage: options?.isEphemeral
                  ? c.lastMessage
                  : options?.type === "date_plan" && options.datePlan
                    ? `Shared date plan: ${options.datePlan.planTitle}`
                    : content,
                lastMessageAt: options?.isEphemeral
                  ? c.lastMessageAt
                  : optimistic.createdAt,
              }
            : c
        )
      );

      return sent;
    },
    [currentUserId]
  );

  const handleRetryMessage = useCallback(
    (conversationId: string, clientMessageId: string) => {
      const targetConv = conversationsRef.current.find(
        (c) => c.id === conversationId
      );
      const targetMsg = targetConv?.messages?.find(
        (m) => m.clientMessageId === clientMessageId
      );
      if (!targetMsg) return false;

      const sent =
        socketRef.current?.sendMessage({
          conversationId,
          content: targetMsg.content,
          clientMessageId,
          isEphemeral: targetMsg.isEphemeral,
          type: targetMsg.type === "date_plan" ? "date_plan" : "text",
          datePlan: targetMsg.datePlan,
        }) ?? false;

      if (sent) {
        setConversations((prev) =>
          prev.map((c) =>
            c.id === conversationId
              ? {
                  ...c,
                  messages: (c.messages ?? []).map((m) =>
                    m.clientMessageId === clientMessageId
                      ? { ...m, status: "sending" }
                      : m
                  ),
                }
              : c
          )
        );
      }

      return sent;
    },
    []
  );

  const handleToggleVanishMode = async (
    conversationId: string,
    nextEnabled: boolean
  ) => {
    if (vanishToggling) return;
    setVanishToggling(true);
    setVanishError(null);
    try {
      const res = await chatService.toggleVanishMode(
        conversationId,
        nextEnabled
      );
      setConversations((prev) =>
        prev.map((c) =>
          c.id === conversationId
            ? {
                ...c,
                vanishEnabled: res.vanishEnabled,
                messages: res.vanishEnabled
                  ? c.messages
                  : (c.messages ?? []).filter((m) => !m.isEphemeral),
              }
            : c
        )
      );
    } catch (err) {
      setVanishError(
        err instanceof ChatServiceError
          ? err.message
          : "Unable to toggle Vanish Mode right now."
      );
    } finally {
      setVanishToggling(false);
    }
  };

  const handleStartVideoCall = async (conversation: ChatConversation) => {
    if (startingCall || activeCall) return;
    setStartingCall(true);
    setCallError(null);
    setVcSignal(null);

    try {
      const res = await chatService.sendVcRequest(conversation.id, {
        action: "initiate",
      });

      setActiveCall({
        callId: res.callId,
        conversationId: conversation.id,
        partnerName: conversation.participant.name,
        partnerPhotoUrl: conversation.participant.photoUrl,
        direction: "outgoing",
        iceServers: res.iceServers,
        isMock: res.isMockResponse,
      });
    } catch (err) {
      setCallError(
        err instanceof ChatServiceError
          ? err.message
          : "Unable to initiate video call."
      );
    } finally {
      setStartingCall(false);
    }
  };

  const handleAcceptIncomingCall = async (call: IncomingCallData) => {
    if (incomingCallBusy) return;
    setIncomingCallBusy(true);
    setCallError(null);
    setVcSignal(null);

    try {
      const res = await chatService.sendVcRequest(call.conversationId, {
        action: "accept",
        callId: call.callId,
      });
      setIncomingCall(null);
      setActiveCall({
        callId: res.callId || call.callId,
        conversationId: call.conversationId,
        partnerName: call.callerName,
        partnerPhotoUrl: call.callerPhotoUrl,
        direction: "incoming",
        iceServers: res.iceServers,
        isMock: res.isMockResponse,
      });
    } catch (err) {
      setCallError(
        err instanceof ChatServiceError
          ? err.message
          : "Unable to accept incoming video call."
      );
      setIncomingCall(null);
    } finally {
      setIncomingCallBusy(false);
    }
  };

  const handleDeclineIncomingCall = async (call: IncomingCallData) => {
    if (incomingCallBusy) return;
    setIncomingCallBusy(true);
    try {
      await chatService.sendVcRequest(call.conversationId, {
        action: "decline",
        callId: call.callId,
      });
      socketRef.current?.sendVcSignal({
        conversationId: call.conversationId,
        callId: call.callId,
        signalType: "declined",
      });
    } catch {
      // Dismiss prompt safely
    } finally {
      setIncomingCall(null);
      setIncomingCallBusy(false);
    }
  };

  const handleEndCall = async (call: ActiveVcCall) => {
    setActiveCall(null);
    setVcSignal(null);
    try {
      socketRef.current?.sendVcSignal({
        conversationId: call.conversationId,
        callId: call.callId,
        signalType: "ended",
      });
      await chatService.sendVcRequest(call.conversationId, {
        action: "end",
        callId: call.callId,
      });
    } catch {
      // Local media already stopped & cleaned up
    }
  };

  const handleBlockAndEnd = async (call: ActiveVcCall) => {
    await handleEndCall(call);
    setConversations((prev) =>
      prev.filter((c) => c.id !== call.conversationId)
    );
    if (selectedConversationId === call.conversationId) {
      setSelectedConversationId(null);
    }
  };

  const totalUnread = useMemo(
    () => conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0),
    [conversations]
  );

  const tabs: { id: DashboardTab; label: string; badge?: number }[] = [
    { id: "match", label: "Match" },
    { id: "chat", label: "Chat", badge: totalUnread },
    { id: "game", label: "Game" },
  ];

  return (
    <div
      className={`relative flex min-w-0 flex-col md:flex-row overflow-x-hidden font-helvetica transition-colors duration-200 ${
        isBlackMode
          ? "bg-black text-white"
          : "date2-auth-backdrop text-date2-ink"
      } ${
        activeTab === "chat"
          ? "h-[100dvh] max-h-[100dvh] overflow-hidden pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0"
          : "min-h-[100dvh] pb-[calc(4.75rem+env(safe-area-inset-bottom))] md:pb-0"
      }`}
    >
      {/* Left-Side Vertical Navigation Rail (Desktop & Tablet md+) */}
      <aside
        aria-label="Primary sidebar navigation"
        className={`hidden md:flex md:sticky md:top-0 md:h-[100dvh] w-[80px] lg:w-[220px] shrink-0 flex-col justify-between border-r py-5 px-3 backdrop-blur transition-colors duration-200 ${
          isBlackMode
            ? "border-white/15 bg-black/95 text-white"
            : "border-[#E5E4DF] bg-white/95 text-date2-ink"
        }`}
      >
        {/* Top Brand Mark */}
        <div className="flex w-full items-center justify-center lg:justify-start">
          <Link
            href="/home"
            className="inline-flex items-center rounded-xl px-1 py-1 lg:px-2 focus:outline-none focus-visible:ring-4 focus-visible:ring-date2-paleLavender"
          >
            <Date2Logo height={24} showContainer={false} />
          </Link>
        </div>

        {/* Centered Navigation Items (Match, Chat, Game) */}
        <nav
          aria-label="Sidebar sections"
          className="flex w-full flex-1 flex-col items-center justify-center gap-3"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={`rail-${tab.id}`}
                type="button"
                aria-current={isActive ? "page" : undefined}
                aria-label={tab.label}
                title={tab.label}
                onClick={() => {
                  setActiveTab(tab.id);
                  if (tab.id === "chat" && selectedConversationId) {
                    handleSelectConversation(selectedConversationId);
                  }
                }}
                className={`relative flex h-11 w-11 items-center justify-center rounded-xl text-sm font-semibold transition-colors lg:h-11 lg:w-full lg:justify-between lg:px-4 ${
                  isBlackMode
                    ? isActive
                      ? "bg-white text-black shadow-sm"
                      : "text-white/80 hover:bg-white/10 hover:text-white"
                    : isActive
                      ? "bg-date2-midnight text-date2-white shadow-sm"
                      : "text-date2-slate hover:bg-date2-lavenderMist hover:text-date2-midnight"
                }`}
              >
                <span className="inline-flex items-center justify-center gap-3 lg:justify-start">
                  {tab.id === "match" && (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill={isActive ? "currentColor" : "none"}
                      stroke="currentColor"
                      strokeWidth="2"
                      className="h-5 w-5 shrink-0"
                    >
                      <path d="M12 20s-7-4.5-7-10a4.2 4.2 0 0 1 7-3.1A4.2 4.2 0 0 1 19 10c0 5.5-7 10-7 10Z" />
                    </svg>
                  )}
                  {tab.id === "chat" && (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-5 w-5 shrink-0"
                    >
                      <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
                    </svg>
                  )}
                  {tab.id === "game" && (
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-5 w-5 shrink-0"
                    >
                      <line x1="6" x2="10" y1="12" y2="12" />
                      <line x1="8" x2="8" y1="10" y2="14" />
                      <line x1="15" x2="15.01" y1="13" y2="13" />
                      <line x1="18" x2="18.01" y1="11" y2="11" />
                      <rect width="20" height="12" x="2" y="6" rx="2" />
                    </svg>
                  )}
                  <span className="hidden lg:inline">{tab.label}</span>
                </span>

                {tab.badge !== undefined && tab.badge > 0 && (
                  <>
                    <span
                      className={`hidden h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold lg:inline-flex ${
                        isBlackMode
                          ? isActive
                            ? "bg-[#1E2246] text-white"
                            : "bg-white text-black"
                          : isActive
                            ? "bg-date2-limeMark text-date2-midnight"
                            : "bg-date2-midnight text-date2-white"
                      }`}
                    >
                      {tab.badge}
                    </span>
                    <span
                      className={`absolute -right-1 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold lg:hidden ${
                        isBlackMode
                          ? "bg-white text-black"
                          : "bg-date2-midnight text-date2-white"
                      }`}
                    >
                      {tab.badge}
                    </span>
                  </>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Section: Theme Toggle + Compact Profile Menu */}
        <div
          className={`flex w-full flex-col items-center gap-2.5 border-t pt-3 ${
            isBlackMode ? "border-white/15" : "border-[#E5E4DF]"
          }`}
        >
          <button
            type="button"
            onClick={handleToggleBlackMode}
            aria-label={
              isBlackMode ? "Switch to Light Mode" : "Switch to True Black Mode"
            }
            aria-pressed={isBlackMode}
            title={isBlackMode ? "Switch to Light Mode" : "Switch to True Black Mode"}
            className={`flex h-11 w-11 items-center justify-center gap-3 rounded-xl border text-xs font-semibold transition-colors lg:h-11 lg:w-full lg:justify-start lg:px-4 ${
              isBlackMode
                ? "border-white/15 bg-[#111111] text-white hover:bg-white/10"
                : "border-date2-border bg-date2-canvas text-date2-ink hover:bg-date2-lavenderMist"
            }`}
          >
            {isBlackMode ? (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5 shrink-0"
              >
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2" />
                <path d="M12 20v2" />
                <path d="m4.93 4.93 1.41 1.41" />
                <path d="m17.66 17.66 1.41 1.41" />
                <path d="M2 12h2" />
                <path d="M20 12h2" />
                <path d="m6.34 17.66-1.41 1.41" />
                <path d="m19.07 4.93-1.41 1.41" />
              </svg>
            ) : (
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-5 w-5 shrink-0"
              >
                <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
              </svg>
            )}
            <span className="hidden lg:inline">
              {isBlackMode ? "Light Mode" : "True Black"}
            </span>
          </button>

          <ProfileAccountMenu
            username={user?.username}
            theme="date2"
            isDark={isBlackMode}
            menuPlacement="top-left"
          />
        </div>
      </aside>

      {/* Mobile Top Header (< 768px) */}
      <header
        className={`sticky top-0 z-30 w-full shrink-0 border-b pt-[env(safe-area-inset-top)] backdrop-blur transition-colors duration-200 md:hidden ${
          isBlackMode
            ? "border-white/15 bg-black/95"
            : "border-[#E5E4DF] bg-white/95"
        }`}
      >
        <div className="flex h-14 w-full items-center justify-between gap-2 px-3 sm:px-6">
          {/* Far Left: DaTe² Logo */}
          <Link
            href="/home"
            className="inline-flex shrink-0 items-center rounded-xl py-0.5 focus:outline-none focus-visible:ring-4 focus-visible:ring-date2-paleLavender"
          >
            <Date2Logo height={24} showContainer={false} />
          </Link>

          {/* Far Right: Theme Toggle & User Profile Pill */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleToggleBlackMode}
              aria-label={
                isBlackMode
                  ? "Switch to Light Mode"
                  : "Switch to True Black Mode"
              }
              aria-pressed={isBlackMode}
              title={
                isBlackMode
                  ? "Switch to Light Mode"
                  : "Switch to True Black Mode"
              }
              className={`inline-flex h-9 w-9 items-center justify-center rounded-full border shadow-sm transition-colors focus:outline-none focus-visible:ring-4 ${
                isBlackMode
                  ? "border-white/15 bg-[#111111] text-white hover:bg-white/10 focus-visible:ring-white/20"
                  : "border-date2-border bg-date2-white text-date2-ink hover:bg-date2-lavenderMist focus-visible:ring-date2-paleLavender"
              }`}
            >
              {isBlackMode ? (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                >
                  <circle cx="12" cy="12" r="4" />
                  <path d="M12 2v2" />
                  <path d="M12 20v2" />
                  <path d="m4.93 4.93 1.41 1.41" />
                  <path d="m17.66 17.66 1.41 1.41" />
                  <path d="M2 12h2" />
                  <path d="M20 12h2" />
                  <path d="m6.34 17.66-1.41 1.41" />
                  <path d="m19.07 4.93-1.41 1.41" />
                </svg>
              ) : (
                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-4 w-4"
                >
                  <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
                </svg>
              )}
            </button>

            <ProfileAccountMenu
              username={user?.username}
              theme="date2"
              isDark={isBlackMode}
            />
          </div>
        </div>
      </header>

      {/* Main Content Area (All 3 panels remain mounted to preserve state across tabs) */}
      <main className="mx-auto flex w-full max-w-7xl flex-1 min-h-0 min-w-0 flex-col px-3 pt-3 pb-3 sm:px-6 sm:pt-4 sm:pb-5 lg:px-10">
        <div
          className={
            activeTab === "match"
              ? "flex flex-1 min-h-0 min-w-0 w-full items-center justify-center px-3 py-3 sm:px-6 sm:py-5 lg:px-10"
              : "hidden"
          }
        >
          <MatchSection
            isActive={activeTab === "match"}
            isDark={isBlackMode}
            currentUserName={user?.username ?? "You"}
            onMatchConfirmed={() => {
              loadConversations();
            }}
            onOpenChatFromMatch={async (conversationId) => {
              await loadConversations();
              if (conversationId) {
                handleSelectConversation(conversationId);
              }
              setActiveTab("chat");
            }}
          />
        </div>

        <div
          className={
            activeTab === "chat"
              ? "flex flex-1 min-h-0 min-w-0 flex-col"
              : "hidden"
          }
        >
          <ChatSection
            conversations={conversations}
            currentUserId={currentUserId}
            selectedConversationId={selectedConversationId}
            onSelectConversation={handleSelectConversation}
            connectionStatus={chatConnectionStatus}
            typingByConversation={typingByConversation}
            loading={loadingConversations}
            loadError={conversationsError}
            isMock={isChatMock}
            onRetryLoad={() => loadConversations()}
            onSendMessage={handleSendMessage}
            onRetryMessage={handleRetryMessage}
            onTypingChange={(convId, typing) =>
              socketRef.current?.sendTyping({
                conversationId: convId,
                isTyping: typing,
              })
            }
            onPlayGameWithMatch={(convId) => {
              setSelectedConversationId(convId);
              setActiveTab("game");
            }}
            onToggleVanishMode={handleToggleVanishMode}
            vanishToggling={vanishToggling}
            vanishError={vanishError}
            onStartVideoCall={handleStartVideoCall}
            onSimulateIncomingCall={
              isChatMock
                ? (conv) =>
                    setIncomingCall({
                      callId: `mock-incoming-${Date.now()}`,
                      conversationId: conv.id,
                      callerId: conv.participant.id,
                      callerName: conv.participant.name,
                      callerPhotoUrl: conv.participant.photoUrl,
                    })
                : undefined
            }
            startingCall={startingCall}
            callError={callError}
          />
        </div>

        <div className={activeTab === "game" ? "block min-w-0" : "hidden"}>
          <GameSection
            conversations={conversations}
            selectedConversationId={selectedConversationId}
            onSelectConversation={setSelectedConversationId}
            onGoToMatch={() => setActiveTab("match")}
            onReturnToChat={async (convId) => {
              await loadConversations();
              handleSelectConversation(convId);
              setActiveTab("chat");
            }}
            onGameCompleted={() => {
              loadConversations();
            }}
          />
        </div>
      </main>

      {/* Responsive Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile dashboard sections"
        className={`fixed inset-x-0 bottom-0 z-30 border-t px-4 py-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden ${
          isBlackMode
            ? "border-white/15 bg-black/95"
            : "border-date2-border bg-date2-white/95"
        }`}
      >
        <div className="mx-auto grid max-w-md grid-cols-3 gap-2">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                aria-current={isActive ? "page" : undefined}
                onClick={() => {
                  setActiveTab(tab.id);
                  if (tab.id === "chat" && selectedConversationId) {
                    handleSelectConversation(selectedConversationId);
                  }
                }}
                className={`relative flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold transition-colors ${
                  isBlackMode
                    ? isActive
                      ? "bg-white text-black"
                      : "text-white/80 hover:bg-white/10 hover:text-white"
                    : isActive
                      ? "bg-date2-midnight text-date2-white"
                      : "text-date2-slate hover:bg-date2-lavenderMist"
                }`}
              >
                <span>{tab.label}</span>
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span
                    className={`inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                      isBlackMode
                        ? isActive
                          ? "bg-[#1E2246] text-white"
                          : "bg-white text-black"
                        : "bg-date2-limeMark text-date2-midnight"
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      {/* Floating Bottom-Right Messages Pill & Drawer (on Match / Game tabs) */}
      {activeTab !== "chat" && (
        <FloatingMessagesWidget
          conversations={conversations}
          isDark={isBlackMode}
          onOpenConversation={(convId) => {
            handleSelectConversation(convId);
            setActiveTab("chat");
          }}
          onOpenFullChat={() => {
            if (selectedConversationId) {
              handleSelectConversation(selectedConversationId);
            }
            setActiveTab("chat");
          }}
          onGoToMatch={() => setActiveTab("match")}
        />
      )}

      {/* Incoming Call Consent Modal */}
      <IncomingCallPrompt
        call={incomingCall}
        busy={incomingCallBusy}
        onAccept={handleAcceptIncomingCall}
        onDecline={handleDeclineIncomingCall}
      />

      {/* Active WebRTC Video Call Overlay */}
      {activeCall && (
        <VideoCallOverlay
          call={activeCall}
          chatSocket={socketRef.current}
          incomingSignal={vcSignal}
          onEndCall={handleEndCall}
          onBlockAndEnd={handleBlockAndEnd}
        />
      )}
    </div>
  );
}
