"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  CalendarHeart,
  CreditCard,
  Gamepad2,
  Heart,
  Home,
  Lock,
  MapPin,
  MessageCircle,
  Moon,
  ShieldCheck,
  Sparkles,
  Sun,
  User,
  Users,
} from "lucide-react";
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
import { BillingSubscriptionSection } from "./BillingSubscriptionSection";
import { BudgetDatePlannerSection } from "./BudgetDatePlannerSection";
import { ChatSection } from "./ChatSection";
import { CompanionMarketplaceSection } from "./CompanionMarketplaceSection";
import { FloatingMessagesWidget } from "./FloatingMessagesWidget";
import { GameSection } from "./GameSection";
import { DiscoveryPreferencesView } from "@/components/profile/DiscoveryPreferencesView";
import { ProfileOverviewView } from "@/components/profile/ProfileOverviewView";
import { SettingsView } from "@/components/profile/SettingsView";
import {
  DEFAULT_CORE_APP_STATE,
  readCoreAppState,
  writeCoreAppState,
} from "@/lib/app/coreAppData";
import { MatchSection } from "./MatchSection";
import { SocialFeedSection } from "./SocialFeedSection";
import {
  IncomingCallPrompt,
  type IncomingCallData,
} from "./workspace/IncomingCallPrompt";
import {
  VideoCallOverlay,
  type ActiveVcCall,
} from "./workspace/VideoCallOverlay";

type DashboardTab =
  | "feed"
  | "game"
  | "match"
  | "chat"
  | "companions"
  | "planner"
  | "billing"
  | "privacy"
  | "profile"
  | "personal-info";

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
  const [activeTab, setActiveTab] = useState<DashboardTab>("feed");
  const [isBlackMode, setIsBlackMode] = useState(false);
  const [incognitoEnabled, setIncognitoEnabled] = useState(false);
  const [coreAppState, setCoreAppState] = useState(DEFAULT_CORE_APP_STATE);

  useEffect(() => {
    setCoreAppState(readCoreAppState());
  }, []);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(DATE2_STORAGE_KEYS.theme);
      const isBlack = saved === "black" || saved === "dark";
      setIsBlackMode(isBlack);
      document.documentElement.classList.toggle("dark", isBlack);

      const savedIncognito = window.localStorage.getItem(
        DATE2_STORAGE_KEYS.incognito
      );
      setIncognitoEnabled(savedIncognito === "true");
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const handleToggleIncognito = useCallback(() => {
    setIncognitoEnabled((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(DATE2_STORAGE_KEYS.incognito, String(next));
      } catch {
        // Ignore storage access errors
      }
      return next;
    });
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
    { id: "feed", label: "Feed" },
    { id: "game", label: "Stream / Game" },
    { id: "match", label: "Match" },
    { id: "chat", label: "Chat", badge: totalUnread },
    { id: "companions", label: "Companions" },
    { id: "planner", label: "AI Date Planner" },
    { id: "billing", label: "Plans" },
    { id: "privacy", label: "Privacy Shield" },
    { id: "profile", label: "Profile" },
  ];

  return (
    <div
      className={`relative flex min-w-0 flex-col md:flex-row overflow-x-clip font-sans transition-colors duration-200 ${
        isBlackMode
          ? "bg-[#0E1018] text-white"
          : "bg-[#FCFAF7] text-[#302436]"
      } ${
        activeTab === "chat"
          ? "h-[100dvh] max-h-[100dvh] overflow-hidden pb-[calc(4rem+env(safe-area-inset-bottom))] md:pb-0"
          : "min-h-[100dvh] pb-[calc(4.75rem+env(safe-area-inset-bottom))] md:pb-0"
      }`}
    >
      {/* Left-Side Pinned Vertical Navigation Rail (Desktop & Tablet md+) */}
      <aside
        aria-label="Primary sidebar navigation"
        className={`hidden md:flex md:fixed md:inset-y-0 md:left-0 md:z-30 md:w-20 md:overflow-y-auto lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 lg:overflow-y-auto flex-col justify-between border-r py-5 px-3 backdrop-blur transition-colors duration-200 ${
          isBlackMode
            ? "border-[#2A304A] bg-[#16182A]/95 text-white"
            : "border-[#E2E5EF] bg-white/95 text-[#1C2134]"
        }`}
      >
        {/* Top Brand Mark */}
        <div className="flex w-full shrink-0 items-center justify-center lg:justify-start">
          <Link
            href="/home"
            className="inline-flex items-center rounded-xl px-1 py-1 lg:px-2 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#D6EEF8]"
          >
            <Date2Logo height={34} inverted={isBlackMode} />
          </Link>
        </div>

        {/* Navigation Items (scrollable if viewport is short so bottom controls never clip) */}
        <nav
          aria-label="Sidebar sections"
          className="my-4 flex w-full flex-1 min-h-0 flex-col items-center gap-1.5 overflow-y-auto py-1"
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
                className={`relative flex h-11 w-11 items-center justify-center rounded-xl text-sm font-semibold transition-colors lg:h-11 lg:w-full lg:justify-between lg:px-3.5 ${
                  isBlackMode
                    ? isActive
                      ? "bg-[#2ED8C8] text-[#0E1018] shadow-sm"
                      : "text-white/80 hover:bg-[#22283F] hover:text-white"
                    : isActive
                      ? "bg-[#1C2134] text-white shadow-sm"
                      : "text-[#545A67] hover:bg-[#E8F4F8] hover:text-[#1C2134]"
                }`}
              >
                <span className="inline-flex min-w-0 items-center justify-center gap-3 lg:justify-start">
                  {tab.id === "feed" && <Home className="h-5 w-5 shrink-0" />}
                  {tab.id === "game" && <Gamepad2 className="h-5 w-5 shrink-0" />}
                  {tab.id === "match" && <Heart className="h-5 w-5 shrink-0" />}
                  {tab.id === "chat" && <MessageCircle className="h-5 w-5 shrink-0" />}
                  {tab.id === "companions" && <Users className="h-5 w-5 shrink-0" />}
                  {tab.id === "planner" && <CalendarHeart className="h-5 w-5 shrink-0" />}
                  {tab.id === "billing" && <CreditCard className="h-5 w-5 shrink-0" />}
                  {tab.id === "privacy" && <Lock className="h-5 w-5 shrink-0" />}
                  {tab.id === "profile" && <User className="h-5 w-5 shrink-0" />}
                  <span className="hidden truncate lg:inline">{tab.label}</span>
                </span>

                {tab.badge !== undefined && tab.badge > 0 && (
                  <>
                    <span
                      className={`hidden h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold lg:inline-flex ${
                        isBlackMode
                          ? isActive
                            ? "bg-[#1C2134] text-[#7DE8E8]"
                            : "bg-[#2ED8C8] text-[#0E1018]"
                          : isActive
                            ? "bg-[#2ED8C8] text-[#0E1018]"
                            : "bg-[#1C2134] text-white"
                      }`}
                    >
                      {tab.badge}
                    </span>
                    <span
                      className={`absolute -right-1 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold lg:hidden ${
                        isBlackMode
                          ? "bg-[#2ED8C8] text-[#0E1018]"
                          : "bg-[#1C2134] text-white"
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

        {/* Bottom Section: Theme Toggle + Profile */}
        <div
          className={`flex w-full shrink-0 flex-col items-center gap-2 border-t pt-3 ${
            isBlackMode ? "border-[#2A304A]" : "border-[#E2E5EF]"
          }`}
        >
          <button
            type="button"
            onClick={handleToggleBlackMode}
            aria-label={
              isBlackMode ? "Switch to Light Mode" : "Switch to Dark Mode"
            }
            aria-pressed={isBlackMode}
            title={isBlackMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
            className={`flex h-10 w-10 items-center justify-center gap-2.5 rounded-xl border text-xs font-semibold transition-colors lg:h-10 lg:w-full lg:justify-start lg:px-3.5 ${
              isBlackMode
                ? "border-[#2A304A] bg-[#22283F] text-white hover:border-[#7DE8E8]"
                : "border-[#E2E5EF] bg-[#F4F3F0] text-[#1C2134] hover:bg-[#E8F4F8]"
            }`}
          >
            {isBlackMode ? (
              <Sun className="h-4 w-4 shrink-0 text-[#7DE8E8]" />
            ) : (
              <Moon className="h-4 w-4 shrink-0 text-[#1C2134]" />
            )}
            <span className="hidden truncate lg:inline">
              {isBlackMode ? "Light Mode" : "Dark Encre"}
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
            ? "border-[#2A304A] bg-[#16182A]/95"
            : "border-[#E2E5EF] bg-white/95"
        }`}
      >
        <div className="flex h-14 w-full items-center justify-between gap-2 px-3 sm:px-5">
          <Link
            href="/home"
            className="inline-flex shrink-0 items-center rounded-xl py-0.5 focus:outline-none"
          >
            <Date2Logo height={28} inverted={isBlackMode} />
          </Link>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={handleToggleIncognito}
              aria-label="Toggle Incognito Shield"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-full border ${
                incognitoEnabled
                  ? "border-[#2ED8C8] bg-[#E5FAFA] text-[#063838]"
                  : isBlackMode
                    ? "border-[#2A304A] bg-[#22283F] text-white"
                    : "border-[#E2E5EF] bg-white text-[#1C2134]"
              }`}
            >
              <ShieldCheck className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleToggleBlackMode}
              aria-label="Toggle Dark Mode"
              className={`inline-flex h-8 w-8 items-center justify-center rounded-full border ${
                isBlackMode
                  ? "border-[#2A304A] bg-[#22283F] text-[#7DE8E8]"
                  : "border-[#E2E5EF] bg-white text-[#1C2134]"
              }`}
            >
              {isBlackMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <ProfileAccountMenu
              username={user?.username}
              theme="date2"
              isDark={isBlackMode}
            />
          </div>
        </div>
      </header>

      {/* Main Content Area (All panels remain mounted to preserve state across tabs) */}
      <main className="w-full flex-1 min-h-0 min-w-0 md:pl-20 lg:pl-64">
        <div className="mx-auto flex w-full max-w-7xl flex-1 min-h-0 min-w-0 flex-col px-3 pt-3 pb-3 sm:px-6 sm:pt-4 sm:pb-5 lg:px-10">
        <div className={activeTab === "feed" ? "block min-w-0 py-2" : "hidden"}>
          <SocialFeedSection
            isDark={isBlackMode}
            onOpenChat={() => setActiveTab("chat")}
            onOpenMatch={() => setActiveTab("match")}
          />
        </div>

        <div
          className={
            activeTab === "match"
              ? "flex flex-1 min-h-0 min-w-0 w-full flex-col items-center gap-4 px-1 py-2 sm:px-4 sm:py-4"
              : "hidden"
          }
        >
          {/* Quick Action Pills on mobile (< md); desktop uses sticky left sidebar */}
          <div className="flex w-full max-w-3xl flex-wrap items-center justify-center gap-2 md:hidden">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12px] font-semibold ${
                isBlackMode
                  ? "border-[#2A304A] bg-[#16182A] text-white/85"
                  : "border-[#E5E0E5] bg-white text-[#2A2230]"
              }`}
            >
              <MapPin className="h-3.5 w-3.5 text-[#6E6570]" />
              <span>Nearby (30km)</span>
            </span>
            <button
              type="button"
              onClick={() => setActiveTab("companions")}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12px] font-semibold transition-colors ${
                isBlackMode
                  ? "border-[#2A304A] bg-[#16182A] text-white hover:border-[#2ED8C8]"
                  : "border-[#E5E0E5] bg-white text-[#2A2230] hover:bg-[#EFEAF0]"
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              <span>Companions (Escrow)</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("planner")}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12px] font-semibold transition-colors ${
                isBlackMode
                  ? "border-[#2A304A] bg-[#16182A] text-white hover:border-[#2ED8C8]"
                  : "border-[#E5E0E5] bg-white text-[#2A2230] hover:bg-[#EFEAF0]"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>AI Date Planner</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("billing")}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[12px] font-semibold transition-colors ${
                isBlackMode
                  ? "border-[#2A304A] bg-[#16182A] text-white hover:border-[#2ED8C8]"
                  : "border-[#E5E0E5] bg-white text-[#2A2230] hover:bg-[#EFEAF0]"
              }`}
            >
              <CreditCard className="h-3.5 w-3.5" />
              <span>Plans</span>
            </button>
          </div>

          <MatchSection
            isActive={activeTab === "match"}
            isDark={isBlackMode}
            incognitoEnabled={incognitoEnabled}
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
            onInviteFriendToPlanner={() => {
              setActiveTab("planner");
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

        <div className={activeTab === "companions" ? "block min-w-0" : "hidden"}>
          <CompanionMarketplaceSection isDark={isBlackMode} />
        </div>

        <div className={activeTab === "planner" ? "block min-w-0" : "hidden"}>
          <BudgetDatePlannerSection
            isDark={isBlackMode}
            onShareItineraryToChat={(summaryText) => {
              const targetConvId =
                selectedConversationId ?? conversations[0]?.id;
              if (targetConvId) {
                handleSendMessage(targetConvId, summaryText, {
                  isEphemeral: false,
                });
                handleSelectConversation(targetConvId);
              }
              setActiveTab("chat");
            }}
          />
        </div>

        <div className={activeTab === "billing" ? "block min-w-0" : "hidden"}>
          <BillingSubscriptionSection isDark={isBlackMode} />
        </div>

        <div className={activeTab === "privacy" ? "block min-w-0 py-2" : "hidden"}>
          <SettingsView
            settings={{ ...coreAppState.settings, incognitoMode: incognitoEnabled }}
            onToggle={(key) => {
              if (key === "incognitoMode") {
                handleToggleIncognito();
              }
              setCoreAppState((prev) => {
                const next = {
                  ...prev,
                  settings: {
                    ...prev.settings,
                    [key]:
                      key === "incognitoMode"
                        ? !incognitoEnabled
                        : !prev.settings[key],
                  },
                };
                writeCoreAppState(next);
                return next;
              });
            }}
            onLogout={() => {
              window.location.href = "/login";
            }}
          />
        </div>

        <div className={activeTab === "profile" ? "block min-w-0 py-2" : "hidden"}>
          <ProfileOverviewView
            user={user}
            isDark={isBlackMode}
            onEditPreferences={() => setActiveTab("personal-info")}
            onOpenCompanions={() => setActiveTab("companions")}
            onOpenPlanner={() => setActiveTab("planner")}
            onOpenPrivacy={() => setActiveTab("privacy")}
          />
        </div>

        <div className={activeTab === "personal-info" ? "block min-w-0 py-2" : "hidden"}>
          <DiscoveryPreferencesView
            preferences={coreAppState.preferences}
            onBack={() => setActiveTab("profile")}
            onSave={(nextPrefs) => {
              setCoreAppState((prev) => {
                const next = { ...prev, preferences: nextPrefs };
                writeCoreAppState(next);
                return next;
              });
            }}
          />
        </div>
        </div>
      </main>

      {/* Responsive Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile dashboard sections"
        className={`fixed inset-x-0 bottom-0 z-30 border-t px-2 py-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md md:hidden ${
          isBlackMode
            ? "border-[#2A304A] bg-[#16182A]/95"
            : "border-[#E2E5EF] bg-white/95"
        }`}
      >
        <div className="mx-auto flex max-w-lg items-center gap-1 overflow-x-auto">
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
                className={`relative flex min-h-[42px] shrink-0 flex-col items-center justify-center gap-0.5 rounded-xl px-3 py-1.5 text-[10px] font-semibold transition-colors ${
                  isBlackMode
                    ? isActive
                      ? "bg-[#2ED8C8] text-[#0E1018]"
                      : "text-white/80 hover:bg-[#22283F]"
                    : isActive
                      ? "bg-[#1C2134] text-white"
                      : "text-[#545A67] hover:bg-[#E8F4F8]"
                }`}
              >
                <span className="whitespace-nowrap">{tab.label}</span>
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span className="absolute right-1 top-1 inline-flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-[#2ED8C8] px-1 text-[9px] font-bold text-[#0E1018]">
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
