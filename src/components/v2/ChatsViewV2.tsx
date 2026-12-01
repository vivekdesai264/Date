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
  CreditCard,
  EyeOff,
  Heart,
  Music,
  Plus,
  ShieldBan,
  Trash2,
  Video,
  WifiOff,
  Wrench,
} from "lucide-react";
import { AiCoachPanel } from "@/components/chat/AiCoachPanel";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { ChatThemeDrawer } from "@/components/home/workspace/ChatThemeDrawer";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import { useBillingStatus } from "@/components/v2/SubscriptionLinkPill";
import {
  CHAT_THEMES,
  readChatThemeMap,
  writeChatThemeForConversation,
  type SavedChatTheme,
} from "@/lib/chat/chatThemes";
import {
  addClearedChatIdV2,
  blockUserV2,
  readBlockedUsersV2,
  readClearedChatIdsV2,
  readDatePlansV2,
  readExpiredConversationsV2,
  readGameSummariesV2,
  readMutedChatIdsV2,
  readPendingChatDraftV2,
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
  type ChatSocketConnection,
} from "@/services/chat/chatService";
import { addMockConversationFromMatch } from "@/services/chat/mockChatService";

type ChatSheetMode =
  | "none"
  | "tools"
  | "ai_coach"
  | "vanish_confirm"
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
    { id: string; fromSelf: boolean; text: string; createdAt: string }[]
  >([]);

  const [simulateOffline, setSimulateOffline] = useState(false);
  const [failedMessages, setFailedMessages] = useState<
    Record<string, { id: string; text: string }[]>
  >({});

  const [datePlan, setDatePlan] = useState<DatePlanRecordV2 | null>(null);
  const [latestGame, setLatestGame] = useState<GameRoundSummaryV2 | null>(null);
  const [showAllGameAnswers, setShowAllGameAnswers] = useState(false);
  const streamRef = useRef<ChatSocketConnection | null>(null);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const messageScrollRef = useRef<HTMLDivElement | null>(null);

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
      try {
        const res = await chatService.getConversations(signal);
        const list = res.conversations ?? [];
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

        setSelectedConvId((prev) => {
          if (requestedId && list.some((c) => c.id === requestedId)) {
            return requestedId;
          }
          if (prev && list.some((c) => c.id === prev)) return prev;
          return list[0]?.id ?? null;
        });
      } catch {
        // Ignore abort
      } finally {
        setLoading(false);
      }
    },
    [requestedId]
  );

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

  // Clear Vanish Mode messages whenever switching threads
  useEffect(() => {
    exitVanishMode();
  }, [selectedConvId, exitVanishMode]);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === selectedConvId) ?? null,
    [conversations, selectedConvId]
  );

  const activeExpired = useMemo(
    () => expiredList.find((e) => e.id === selectedExpiredId) ?? null,
    [expiredList, selectedExpiredId]
  );

  // Keep message list anchored to bottom on new messages or conversation switch
  useEffect(() => {
    const el = messageScrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [
    selectedConvId,
    activeConversation?.messages?.length,
    vanishMessages.length,
    vanishOn,
    datePlan?.id,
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

    const clientMessageId = `cli-${Date.now()}`;
    const optimistic: ChatMessage = {
      id: clientMessageId,
      clientMessageId,
      conversationId: activeConversation.id,
      senderId: "current-user",
      content: text,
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
            <div className="rounded-[24px] border border-[#1C2134] bg-[#C6A0FF]/30 p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#4F39CE]">
                    REMATCH REQUEST
                  </p>
                  <h2 className="mt-1.5 text-2xl font-semibold text-[#1C2134]">
                    Say hi again.
                  </h2>
                  <p className="mt-1.5 text-sm text-[#505A78]">
                    A new chat opens if {activeExpired.partnerName} accepts.
                  </p>
                </div>
                <ArrowUpRight className="h-6 w-6 shrink-0 text-[#4F39CE]" />
              </div>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => handleRequestRematch(activeExpired)}
                className="flex min-h-[52px] w-full items-center justify-center rounded-[14px] border border-[#1C2134] bg-[#DDF56B] px-6 text-sm font-semibold text-[#1C2134] shadow-[0_3px_0_0_#1C2134] hover:bg-[#D2EC58]"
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
            <div className="rounded-[24px] border border-[#1C2134] bg-[#EE78A4]/80 p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#1C2134]">
                    SHARED INTEREST
                  </p>
                  <h2 className="mt-1.5 text-2xl font-semibold text-[#1C2134]">
                    Start with a gig.
                  </h2>
                  <p className="mt-1.5 text-sm text-[#1C2134]/80">
                    Ask about the last show they went to.
                  </p>
                </div>
                <Music className="h-5 w-5 shrink-0 text-[#1C2134]" />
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
                  className="flex min-h-[72px] w-full items-center justify-between rounded-[16px] border border-[#B8DDF0] bg-white px-5 py-4 text-left hover:bg-[#E8F4F8]"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#1C2134]">
                      {starter}
                    </p>
                    <p className="mt-0.5 text-xs text-[#505A78]">
                      Tap to add to your message.
                    </p>
                  </div>
                  <Plus className="h-5 w-5 shrink-0 text-[#4F39CE]" />
                </button>
              ))}
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSend();
              }}
              className="flex items-center gap-2 rounded-[16px] border border-[#B8DDF0] bg-white p-2"
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Write a message…"
                className="min-h-[48px] flex-1 bg-transparent px-3 text-base text-[#1C2134] placeholder:text-[#6B6D80] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Send message"
                className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#1C2134] text-white hover:bg-[#2A304A]"
              >
                <ArrowUp className="h-5 w-5" />
              </button>
            </form>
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
            <div className="rounded-[24px] border border-[#1C2134] bg-[#DDF56B] p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#4F39CE]">
                    MATCH FIRST
                  </p>
                  <h2 className="mt-1.5 text-2xl font-semibold text-[#1C2134]">
                    Start with Explore.
                  </h2>
                  <p className="mt-1.5 text-sm text-[#505A78]">
                    When you both like each other, you’ll be able to message.
                  </p>
                </div>
                <Heart className="h-5 w-5 shrink-0 text-[#4F39CE]" />
              </div>
            </div>

            <Link
              href="/explore"
              className="flex min-h-[52px] w-full items-center justify-center rounded-[14px] border border-[#1C2134] bg-[#DDF56B] px-6 text-sm font-semibold text-[#1C2134] shadow-[0_3px_0_0_#1C2134] hover:bg-[#D2EC58]"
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
  const activePreset =
    CHAT_THEMES.find((t) => t.id === activeSavedTheme.id) ?? CHAT_THEMES[0];
  const activeFailed = activeConversation
    ? failedMessages[activeConversation.id] ?? []
    : [];
  const standardMessages = activeConversation?.messages ?? [];
  const lastPartnerMessage = [...standardMessages]
    .reverse()
    .find((m) => m.senderId !== "current-user")?.content;

  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="chats"
        fixedViewport
        eyebrow="CHATS"
        rightSlot={
          activeConversation && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSimulateOffline((o) => !o)}
                title="Toggle simulated connection drop"
                className={`inline-flex min-h-[48px] items-center gap-1.5 rounded-[12px] px-3 text-xs font-semibold ${
                  simulateOffline
                    ? "bg-[#EE78A4] text-[#1C2134]"
                    : "border border-[#B8DDF0] bg-white text-[#505A78] hover:bg-[#E8F4F8]"
                }`}
              >
                <WifiOff className="h-4 w-4" />
                <span className="hidden sm:inline">
                  {simulateOffline ? "Offline" : "Online"}
                </span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setSheetMode((m) => (m === "tools" ? "none" : "tools"))
                }
                aria-label="Open chat tools"
                className="inline-flex min-h-[48px] items-center gap-1.5 rounded-[12px] bg-[#1C2134] px-3.5 text-xs font-semibold text-white hover:bg-[#2A304A]"
              >
                <Wrench className="h-4 w-4" />
                <span>Tools</span>
              </button>
            </div>
          )
        }
      >
        <div className="grid h-full min-h-0 flex-1 grid-cols-1 gap-4 overflow-hidden lg:grid-cols-12">
          {/* Left Conversations Rail (unaffected by Vanish Mode) */}
          <aside
            className={`${
              mobileShowThread ? "hidden lg:flex" : "flex"
            } h-full min-h-0 flex-col overflow-hidden rounded-[20px] border border-[#B8DDF0] bg-white p-3.5 lg:col-span-4`}
          >
            <div className="shrink-0 space-y-2.5 pb-3">
              <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold text-[#1C2134]">
                  Conversations
                </h1>
                {activeConversation && (
                  <button
                    type="button"
                    onClick={() => setFirstMoveOpen(true)}
                    className="min-h-[40px] rounded-[8px] px-2 text-xs font-semibold text-[#4F39CE] hover:bg-[#E8F4F8]"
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
                className="min-h-[48px] w-full rounded-[12px] border border-[#B8DDF0] bg-[#FBFBFB] px-3.5 text-sm text-[#1C2134] placeholder:text-[#6B6D80] focus:border-[#1C2134] focus:outline-none"
              />

              {conversations.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.08em] text-[#6B6D80]">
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
                        <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#D6EEF8] text-xs font-bold text-[#1C2134] ring-2 ring-[#2ED8C8]">
                          {conv.participant.name.slice(0, 1).toUpperCase()}
                        </span>
                        <span className="max-w-[56px] truncate text-[10px] font-semibold text-[#1C2134]">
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
                          ? "border-[#1C2134] bg-[#E8F4F8]"
                          : "border-[#B8DDF0] bg-white hover:bg-[#E8F4F8]/50"
                      }`}
                    >
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#EE78A4] text-sm font-semibold text-[#1C2134]">
                        {initial}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p className="truncate text-sm font-semibold text-[#1C2134]">
                            {conv.participant.name}
                          </p>
                          <div className="flex items-center gap-1.5">
                            {convMuted && (
                              <BellOff
                                aria-label="Muted"
                                className="h-3.5 w-3.5 text-[#6B6D80]"
                              />
                            )}
                            {convBlocked && (
                              <ShieldBan
                                aria-label="Blocked"
                                className="h-3.5 w-3.5 text-[#EE78A4]"
                              />
                            )}
                            {!convMuted && conv.unreadCount > 0 && (
                              <span
                                aria-label={`${conv.unreadCount} unread messages`}
                                className="flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#4F39CE] px-1.5 text-[10px] font-bold text-white"
                              >
                                {conv.unreadCount}
                              </span>
                            )}
                          </div>
                        </div>
                        <p className="mt-0.5 truncate text-xs text-[#505A78]">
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
                  className="flex min-h-[68px] w-full items-center justify-between gap-3 rounded-[16px] border border-[#C6A0FF]/60 bg-[#C6A0FF]/15 p-3 text-left text-[#1C2134] transition-all hover:bg-[#C6A0FF]/25"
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
            } h-full min-h-0 flex-col overflow-hidden rounded-[24px] border transition-colors duration-200 lg:col-span-8 ${
              vanishOn
                ? "border-[#2A304A] bg-[var(--thread-bg)] text-[var(--thread-text)]"
                : "border-[#B8DDF0] bg-white text-[#1C2134]"
            }`}
          >
            {activeConversation && partner && (
              <>
                {/* Pinned Thread Header */}
                <div
                  className={`shrink-0 flex flex-wrap items-center justify-between gap-2 border-b px-3.5 py-2.5 sm:px-4 ${
                    vanishOn
                      ? "border-[#2A304A] bg-[var(--thread-surface)]"
                      : "border-[#E8F4F8] bg-white"
                  }`}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setMobileShowThread(false)}
                      aria-label="Back to conversations"
                      className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full lg:hidden ${
                        vanishOn
                          ? "bg-[#1C2134] text-white hover:bg-[#22283F]"
                          : "bg-[#E8F4F8] text-[#1C2134] hover:bg-[#D6EEF8]"
                      }`}
                    >
                      <ArrowLeft className="h-5 w-5" />
                    </button>
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#EE78A4] text-sm font-semibold text-[#1C2134]">
                      {partnerInitial}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <p
                          className={`truncate text-base font-semibold ${
                            vanishOn ? "text-white" : "text-[#1C2134]"
                          }`}
                        >
                          {partner.name}
                        </p>
                        {isMuted && (
                          <span className="rounded-full bg-[#E8F4F8] px-2 py-0.5 text-[10px] font-semibold text-[#505A78]">
                            Muted
                          </span>
                        )}
                        {isBlocked && (
                          <span className="rounded-full bg-[#EE78A4]/25 px-2 py-0.5 text-[10px] font-semibold text-[#1C2134]">
                            Blocked
                          </span>
                        )}
                      </div>
                      <p
                        className={`truncate text-xs ${
                          vanishOn ? "text-[#E8EAFO]/85" : "text-[#505A78]"
                        }`}
                      >
                        {vanishOn
                          ? "Vanish Mode · Ephemeral thread"
                          : `Online · ${partnerInterests}`}
                      </p>
                    </div>
                  </div>

                  {/* Header Quick Actions */}
                  <div className="flex items-center gap-1.5">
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
                      className={`inline-flex h-12 w-12 items-center justify-center rounded-[12px] transition-colors disabled:cursor-not-allowed disabled:opacity-45 ${
                        vanishOn
                          ? "bg-[#1C2134] text-[#7DE8E8] hover:bg-[#22283F]"
                          : "bg-[#E8F4F8] text-[#1C2134] hover:bg-[#D6EEF8]"
                      }`}
                    >
                      <Video className="h-4 w-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        router.push(
                          `/date-planner?convId=${encodeURIComponent(
                            activeConversation.id
                          )}`
                        )
                      }
                      className={`inline-flex min-h-[48px] items-center gap-1.5 rounded-[12px] px-3 text-xs font-semibold transition-colors ${
                        vanishOn
                          ? "bg-[#1C2134] text-[#7DE8E8] hover:bg-[#22283F]"
                          : "bg-[#F8A46A]/25 text-[#1C2134] hover:bg-[#F8A46A]/40"
                      }`}
                    >
                      <CalendarHeart className="h-4 w-4" />
                      <span className="hidden sm:inline">Date Planner</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (vanishOn) {
                          exitVanishMode();
                        } else {
                          setSheetMode("vanish_confirm");
                        }
                      }}
                      className={`inline-flex min-h-[48px] items-center gap-1.5 rounded-[12px] px-3 text-xs font-semibold transition-colors ${
                        vanishOn
                          ? "bg-[#2ED8C8] text-[#1C2134]"
                          : "bg-[#E8F4F8] text-[#1C2134] hover:bg-[#D6EEF8]"
                      }`}
                    >
                      <EyeOff className="h-4 w-4" />
                      <span>{vanishOn ? "Vanish: On" : "Vanish"}</span>
                    </button>
                  </div>
                </div>

                {/* Scoped Vanish Banner */}
                {vanishOn && (
                  <div className="shrink-0 flex flex-wrap items-center justify-between gap-2 border-b border-[#2A304A] bg-[#22283F] px-4 py-2 text-xs text-white">
                    <span className="font-semibold text-[#7DE8E8]">
                      Vanish Mode is on · Ephemeral messages clear on exit
                    </span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setScreenshotDetected(true)}
                        className="font-semibold text-[#EE78A4] hover:underline"
                      >
                        Simulate screenshot
                      </button>
                      <button
                        type="button"
                        onClick={() => setVanishExpired(true)}
                        className="font-semibold text-[#7DE8E8] hover:underline"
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

                {/* Scrollable Message List (only this container scrolls) */}
                <div
                  ref={messageScrollRef}
                  onCopy={handleThreadDeterrence}
                  onCut={handleThreadDeterrence}
                  onContextMenu={handleThreadDeterrence}
                  className={`min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-5 ${
                    vanishOn ? "select-none bg-[var(--thread-bg)]" : ""
                  }`}
                  style={
                    !vanishOn
                      ? activeSavedTheme.id === "custom" &&
                        activeSavedTheme.customWallpaperDataUrl
                        ? {
                            backgroundImage: `linear-gradient(rgba(251,251,251,0.84), rgba(251,251,251,0.9)), url(${activeSavedTheme.customWallpaperDataUrl})`,
                            backgroundSize: "cover",
                            backgroundPosition: "center",
                          }
                        : activePreset.id !== "classic"
                          ? {
                              backgroundColor: activePreset.canvasBgColor,
                              backgroundImage: activePreset.patternDataUri
                                ? `url(${activePreset.patternDataUri})`
                                : undefined,
                            }
                          : undefined
                      : undefined
                  }
                >
                  {vanishOn ? (
                    <div className="space-y-2.5">
                      {copyBlockedNotice && (
                        <div className="rounded-[12px] border border-[#EE78A4]/50 bg-[#EE78A4]/15 px-3.5 py-2 text-xs font-semibold text-[#EE78A4]">
                          Copy and context menu are restricted inside Vanish Mode
                          (best-effort deterrence).
                        </div>
                      )}

                      {vanishExpired ? (
                        <div className="flex min-h-[220px] flex-col items-center justify-center text-center">
                          <p className="text-base font-semibold text-white">
                            Messages expired
                          </p>
                          <p className="mt-1 text-xs text-[#E8EAFO]/75">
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
                                  <span className="mb-1 px-1 text-[11px] font-semibold text-[#E8EAFO]/70">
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
                                  {vm.text}
                                </div>
                              </div>
                            );
                          })}

                          {screenshotDetected && (
                            <div className="pt-4 text-center">
                              <p className="text-xs font-semibold text-[#EE78A4]">
                                Screenshot / copy detected
                              </p>
                              <p className="mt-1 text-xs text-[#E8EAFO]/80">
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
                      <div className="flex items-center justify-between">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#505A78]">
                          TODAY {isMuted ? "· MUTED" : ""}
                        </p>
                        {isBlocked && (
                          <button
                            type="button"
                            onClick={() =>
                              setBlockedUsers(unblockUserV2(partner.id))
                            }
                            className="min-h-[36px] rounded-full bg-[#EE78A4]/20 px-3 py-1 text-[11px] font-semibold text-[#1C2134] hover:bg-[#EE78A4]/30"
                          >
                            Blocked · Tap to unblock
                          </button>
                        )}
                      </div>

                      {standardMessages.length === 0 ? (
                        <div className="rounded-[16px] border border-dashed border-[#B8DDF0] bg-[#FBFBFB] p-6 text-center">
                          <p className="text-sm font-semibold text-[#1C2134]">
                            No messages yet
                          </p>
                          <p className="mt-1 text-xs text-[#505A78]">
                            Say hello or open Tools for AI Coach suggestions.
                          </p>
                        </div>
                      ) : (
                        <div>
                          {standardMessages.map((msg, index) => {
                            const isSelf = msg.senderId === "current-user";
                            const prev = standardMessages[index - 1];
                            const next = standardMessages[index + 1];
                            const isGroupStart =
                              !prev ||
                              (prev.senderId === "current-user") !== isSelf;
                            const isGroupEnd =
                              !next ||
                              (next.senderId === "current-user") !== isSelf;

                            return (
                              <div
                                key={msg.id}
                                className={`flex flex-col ${
                                  isSelf ? "items-end" : "items-start"
                                } ${isGroupStart ? "mt-4 first:mt-0" : "mt-1.5"}`}
                              >
                                {isGroupStart && (
                                  <span className="mb-1 px-1 text-[11px] font-semibold text-[#6B6D80]">
                                    {isSelf ? "You" : partner.name}
                                  </span>
                                )}
                                <div
                                  className={`max-w-[85%] sm:max-w-[78%] rounded-[18px] px-4 py-3 text-[15px] sm:text-base leading-[1.55] ${
                                    isSelf
                                      ? "bg-[#4F39CE] text-white"
                                      : "bg-[#E8F4F8] text-[#1C2134]"
                                  }`}
                                >
                                  {msg.content}
                                </div>
                                {isGroupEnd && (
                                  <span className="mt-1 px-1 text-[11px] text-[#6B6D80]">
                                    {formatMessageTime(msg.createdAt)}
                                    {isSelf && msg.status
                                      ? ` · ${msg.status}`
                                      : ""}
                                  </span>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      )}

                      {activeFailed.map((f) => (
                        <div key={f.id} className="space-y-3">
                          <div className="flex flex-col items-end gap-1">
                            <div className="max-w-[85%] sm:max-w-[78%] rounded-[18px] bg-[#4F39CE] px-4 py-3 text-[15px] sm:text-base leading-[1.55] text-white">
                              {f.text}
                            </div>
                            <button
                              type="button"
                              onClick={() => void handleRetryFailed(f.id, f.text)}
                              className="text-xs font-semibold text-[#9E2A45] hover:underline"
                            >
                              Couldn’t send · Retry
                            </button>
                          </div>

                          <div className="rounded-[16px] bg-[#C6A0FF]/25 p-4">
                            <p className="text-sm font-semibold text-[#1C2134]">
                              Connection dropped
                            </p>
                            <p className="mt-0.5 text-xs text-[#505A78]">
                              Your message is still here. Retry when you’re back
                              online.
                            </p>
                          </div>
                        </div>
                      ))}

                      {/* Inline Date Plan Card with Voting */}
                      {datePlan && (
                        <div className="space-y-3 border-t border-[#E8F4F8] pt-4">
                          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#4F39CE]">
                            DATE PLAN ·{" "}
                            {datePlan.status === "accepted"
                              ? "CONFIRMED"
                              : `AWAITING ${partner.name.toUpperCase()}`}
                          </p>

                          <div className="rounded-[16px] bg-[#C6A0FF]/25 p-4">
                            <p className="text-sm font-semibold text-[#1C2134]">
                              {datePlan.title}
                            </p>
                            <p className="mt-0.5 text-xs text-[#505A78]">
                              {datePlan.dateTimeLabel} ·{" "}
                              {datePlan.neighborhood.split(",")[0]} · Estimated ₹
                              {datePlan.estimatedTotalEach} per person
                            </p>
                          </div>

                          <div className="space-y-2">
                            {datePlan.stops.map((stop) => (
                              <div
                                key={stop.id}
                                className="flex items-center justify-between gap-3 rounded-[16px] border border-[#B8DDF0] bg-white p-3.5"
                              >
                                <div>
                                  <p className="text-sm font-semibold text-[#1C2134]">
                                    {stop.title} · {stop.time}
                                  </p>
                                  <p className="text-xs text-[#505A78]">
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
                                  className="min-h-[48px] rounded-[8px] px-3 text-xs font-semibold text-[#4F39CE] hover:bg-[#E8F4F8]"
                                >
                                  {stop.votes.includes("you") ? "Voted" : "Vote"}
                                </button>
                              </div>
                            ))}
                          </div>

                          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                            <button
                              type="button"
                              onClick={handleAcceptPlan}
                              className="flex min-h-[48px] items-center justify-center rounded-[12px] bg-[#1C2134] px-4 text-xs font-semibold text-white hover:bg-[#2A304A]"
                            >
                              Accept plan
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                router.push(
                                  `/date-planner?convId=${encodeURIComponent(
                                    activeConversation.id
                                  )}&mode=refine`
                                )
                              }
                              className="flex min-h-[48px] items-center justify-center rounded-[12px] border border-[#B8DDF0] bg-[#E8F4F8] px-4 text-xs font-semibold text-[#1C2134] hover:bg-[#D6EEF8]"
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
                              className="flex min-h-[48px] items-center justify-center rounded-[12px] border border-[#B8DDF0] bg-white px-4 text-xs font-semibold text-[#1C2134] hover:bg-[#F6F6F3]"
                            >
                              Rain check
                            </button>
                          </div>
                        </div>
                      )}

                      {/* In-Chat Game Result Card */}
                      {latestGame && (
                        <div className="space-y-3 border-t border-[#EAE7DF] pt-4">
                          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#505A78]">
                            GAME RESULT
                          </p>
                          <div className="rounded-[20px] border border-[#1C2134] bg-[#E9FBA8] p-5">
                            <div className="flex items-start justify-between gap-3">
                              <div>
                                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#4F39CE]">
                                  {latestGame.gameTitle.toUpperCase()}
                                </p>
                                <h3 className="mt-1 text-xl font-semibold text-[#1C2134]">
                                  {latestGame.score} out of {latestGame.total}. In
                                  sync.
                                </h3>
                                <p className="mt-1 text-xs text-[#1C2134]/80">
                                  You both picked coffee and a bookstore.
                                </p>
                              </div>
                              <Check className="h-5 w-5 text-[#4F39CE]" />
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() =>
                              setShowAllGameAnswers((prev) => !prev)
                            }
                            className="flex min-h-[64px] w-full items-center justify-between rounded-[16px] border border-[#B8DDF0] bg-white px-4 py-3 text-left hover:bg-[#E8F4F8]"
                          >
                            <div>
                              <p className="text-sm font-semibold text-[#1C2134]">
                                View all answers
                              </p>
                              <p className="text-xs text-[#505A78]">
                                Your {latestGame.total} picks with{" "}
                                {partner.name}
                              </p>
                            </div>
                            <ChevronRight
                              className={`h-5 w-5 text-[#4F39CE] transition-transform ${
                                showAllGameAnswers ? "rotate-90" : ""
                              }`}
                            />
                          </button>

                          {showAllGameAnswers && (
                            <div className="space-y-2 rounded-[16px] bg-[#E8F4F8]/70 p-4 text-xs">
                              {latestGame.items.map((item, idx) => (
                                <div
                                  key={idx}
                                  className="flex items-center justify-between gap-3 border-b border-[#B8DDF0]/60 pb-2 last:border-none last:pb-0"
                                >
                                  <div>
                                    <p className="font-semibold text-[#1C2134]">
                                      {item.question}
                                    </p>
                                    <p className="text-[#505A78]">
                                      You: {item.yourPick} · {partner.name}:{" "}
                                      {item.partnerPick}
                                    </p>
                                  </div>
                                  <span className="font-semibold text-[#1C2134]">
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
                      )}
                    </div>
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Pinned Composer (copy/paste always enabled here) */}
                <div
                  className={`shrink-0 border-t px-3.5 py-2.5 sm:px-4 ${
                    vanishOn
                      ? "border-[#2A304A] bg-[var(--thread-surface)]"
                      : "border-[#E8F4F8] bg-white"
                  }`}
                >
                  {isBlocked ? (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#EE78A4]/60 bg-[#EE78A4]/15 px-4 py-2.5 text-xs font-semibold text-[#1C2134]">
                      <span>
                        You blocked {partner.name}. Messages and calls are
                        disabled.
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          setBlockedUsers(unblockUserV2(partner.id))
                        }
                        className="min-h-[48px] rounded-[10px] bg-[#1C2134] px-4 text-xs font-semibold text-white"
                      >
                        Unblock
                      </button>
                    </div>
                  ) : (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        void handleSend();
                      }}
                      className={`flex items-center gap-2 rounded-[16px] border p-1.5 ${
                        vanishOn
                          ? "border-[#2A304A] bg-[var(--thread-input-bg)]"
                          : "border-[#B8DDF0] bg-[#FBFBFB]"
                      }`}
                    >
                      <input
                        type="text"
                        value={draft}
                        onChange={(e) => setDraft(e.target.value)}
                        placeholder={
                          vanishOn
                            ? `Message ${partner.name} (Vanish Mode)…`
                            : "Write a message…"
                        }
                        className={`min-h-[48px] flex-1 bg-transparent px-3 text-[15px] sm:text-base focus:outline-none ${
                          vanishOn
                            ? "text-white placeholder:text-[#E8EAFO]/60"
                            : "text-[#1C2134] placeholder:text-[#6B6D80]"
                        }`}
                      />
                      <button
                        type="submit"
                        aria-label="Send message"
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#1C2134] text-white hover:bg-[#2A304A]"
                      >
                        <ArrowUp className="h-5 w-5" />
                      </button>
                    </form>
                  )}
                </div>

                {/* Chat Tools & Confirmation Dialogs */}
                {sheetMode !== "none" && (
                  <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Chat tools"
                    onClick={() => setSheetMode("none")}
                    className="fixed inset-0 z-50 flex items-end justify-center bg-[#0E1018]/55 p-4 backdrop-blur-sm sm:items-center"
                  >
                    <div
                      onClick={(e) => e.stopPropagation()}
                      className="max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-[24px] border border-[#B8DDF0] bg-white text-[#1C2134] shadow-2xl"
                    >
                      {sheetMode === "tools" && (
                        <div className="space-y-3 p-6">
                          <div className="flex items-center justify-between">
                            <h2 className="text-xl font-semibold text-[#1C2134]">
                              Tools
                            </h2>
                            <button
                              type="button"
                              onClick={() => setSheetMode("none")}
                              className="min-h-[40px] px-2 text-xs font-semibold text-[#505A78] hover:underline"
                            >
                              Close
                            </button>
                          </div>

                          <div className="space-y-2.5">
                            <button
                              type="button"
                              onClick={() => setSheetMode("ai_coach")}
                              className="flex min-h-[64px] w-full items-center justify-between rounded-[16px] border border-[#B8DDF0] bg-white px-4 py-3 text-left hover:bg-[#E8F4F8]"
                            >
                              <div>
                                <p className="text-sm font-semibold text-[#1C2134]">
                                  AI Coach
                                </p>
                                <p className="text-xs text-[#505A78]">
                                  Private reply ideas &amp; coaching for this
                                  chat.
                                </p>
                              </div>
                              <ChevronRight className="h-5 w-5 text-[#4F39CE]" />
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                router.push(
                                  `/date-planner?convId=${encodeURIComponent(
                                    activeConversation.id
                                  )}`
                                )
                              }
                              className="flex min-h-[64px] w-full items-center justify-between rounded-[16px] border border-[#B8DDF0] bg-white px-4 py-3 text-left hover:bg-[#E8F4F8]"
                            >
                              <div>
                                <p className="text-sm font-semibold text-[#1C2134]">
                                  Date Planner
                                </p>
                                <p className="text-xs text-[#505A78]">
                                  Build a shared itinerary together.
                                </p>
                              </div>
                              <ChevronRight className="h-5 w-5 text-[#4F39CE]" />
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
                              className={`flex min-h-[64px] w-full items-center justify-between rounded-[16px] border px-4 py-3 text-left ${
                                vanishOn
                                  ? "border-[#1C2134] bg-[#1C2134] text-white"
                                  : "border-[#B8DDF0] bg-white hover:bg-[#E8F4F8]"
                              }`}
                            >
                              <div>
                                <p
                                  className={`text-sm font-semibold ${
                                    vanishOn ? "text-white" : "text-[#1C2134]"
                                  }`}
                                >
                                  {vanishOn ? "Vanish Mode (On)" : "Vanish Mode"}
                                </p>
                                <p
                                  className={`text-xs ${
                                    vanishOn
                                      ? "text-[#7DE8E8]"
                                      : "text-[#505A78]"
                                  }`}
                                >
                                  {vanishOn
                                    ? "Tap to turn off disappearing messages."
                                    : "Switch thread to disappearing messages."}
                                </p>
                              </div>
                              <ChevronRight
                                className={`h-5 w-5 ${
                                  vanishOn ? "text-[#7DE8E8]" : "text-[#1C2134]"
                                }`}
                              />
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
                              className="flex min-h-[64px] w-full items-center justify-between rounded-[16px] border border-[#B8DDF0] bg-white px-4 py-3 text-left hover:bg-[#E8F4F8] disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <div>
                                <p className="text-sm font-semibold text-[#1C2134]">
                                  Video call
                                </p>
                                <p className="text-xs text-[#505A78]">
                                  {isBlocked
                                    ? `Calls disabled while ${partner.name} is blocked.`
                                    : `Send a call request to ${partner.name}.`}
                                </p>
                              </div>
                              <ChevronRight className="h-5 w-5 text-[#1C2134]" />
                            </button>

                            <button
                              type="button"
                              onClick={() => setSheetMode("theme")}
                              className="flex min-h-[64px] w-full items-center justify-between rounded-[16px] border border-[#B8DDF0] bg-white px-4 py-3 text-left hover:bg-[#E8F4F8]"
                            >
                              <div>
                                <p className="text-sm font-semibold text-[#1C2134]">
                                  Chat Theme &amp; Wallpaper
                                </p>
                                <p className="text-xs text-[#505A78]">
                                  Choose a preset or upload a custom background.
                                </p>
                              </div>
                              <ChevronRight className="h-5 w-5 text-[#2ED8C8]" />
                            </button>

                            <Link
                              href="/plans"
                              onClick={() => setSheetMode("none")}
                              className="flex min-h-[64px] w-full items-center justify-between rounded-[16px] border border-[#B8DDF0] bg-[#E8F4F8]/65 px-4 py-3 text-left hover:bg-[#D6EEF8]"
                            >
                              <div>
                                <p className="text-sm font-semibold text-[#1C2134]">
                                  Subscription &amp; Billing
                                </p>
                                <p className="text-xs text-[#505A78]">
                                  {summaryLabel}
                                </p>
                              </div>
                              <CreditCard className="h-5 w-5 text-[#4F39CE]" />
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
                                    ? "border-[#1C2134] bg-[#D6EEF8] text-[#1C2134]"
                                    : "border-[#B8DDF0] bg-[#F6F6F3] text-[#1C2134] hover:bg-[#E8F4F8]"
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
                                className="flex min-h-[48px] items-center justify-center gap-1.5 rounded-[14px] border border-[#EE78A4] bg-[#EE78A4]/15 px-3 text-xs font-semibold text-[#1C2134] hover:bg-[#EE78A4]/25"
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
                              className="flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-[14px] border border-[#B8DDF0] bg-[#F6F6F3] px-4 text-xs font-semibold text-[#1C2134] hover:bg-[#E8F4F8]"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                              <span>Clear Chat</span>
                            </button>
                          </div>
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

                      {sheetMode === "ai_coach" && (
                        <AiCoachPanel
                          conversationId={activeConversation.id}
                          partnerId={partner.id}
                          partnerName={partner.name}
                          partnerInterests={partner.interests ?? []}
                          lastPartnerMessage={lastPartnerMessage}
                          onInsertReply={(text) => {
                            setDraft(text);
                            setSheetMode("none");
                          }}
                          onBackToTools={() => setSheetMode("tools")}
                        />
                      )}

                      {sheetMode === "vanish_confirm" && (
                        <div className="space-y-4 p-6">
                          <h2 className="text-xl font-semibold text-[#1C2134]">
                            Turn on Vanish Mode?
                          </h2>
                          <p className="text-sm leading-relaxed text-[#505A78]">
                            Viewed messages disappear when you leave this chat or
                            turn Vanish Mode off. Only this thread switches to
                            ephemeral mode.
                          </p>
                          <div className="space-y-2.5">
                            <button
                              type="button"
                              onClick={() => {
                                enterVanishMode();
                                setSheetMode("none");
                              }}
                              className="flex min-h-[48px] w-full items-center justify-center rounded-[14px] bg-[#1C2134] px-5 text-sm font-semibold text-white hover:bg-[#2A304A]"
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
                          <h2 className="text-xl font-semibold text-[#1C2134]">
                            Mute {partner.name}?
                          </h2>
                          <p className="text-sm leading-relaxed text-[#505A78]">
                            Unread badges and notifications for this
                            conversation will be suppressed until you unmute it.
                          </p>
                          <div className="space-y-2.5">
                            <button
                              type="button"
                              onClick={() => {
                                setMutedIds(
                                  toggleMutedChatIdV2(activeConversation.id)
                                );
                                setSheetMode("none");
                              }}
                              className="flex min-h-[48px] w-full items-center justify-center rounded-[14px] bg-[#1C2134] px-5 text-sm font-semibold text-white hover:bg-[#2A304A]"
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
                          <h2 className="text-xl font-semibold text-[#1C2134]">
                            Clear chat?
                          </h2>
                          <p className="text-sm leading-relaxed text-[#505A78]">
                            This permanently clears messages and vanish history
                            in your thread with {partner.name}.
                          </p>
                          <div className="space-y-2.5">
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
                              className="flex min-h-[48px] w-full items-center justify-center rounded-[14px] bg-[#EE78A4] px-5 text-sm font-semibold text-[#1C2134] hover:opacity-90"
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
                          <h2 className="text-xl font-semibold text-[#1C2134]">
                            Block {partner.name}?
                          </h2>
                          <p className="text-sm leading-relaxed text-[#505A78]">
                            {partner.name} won’t be able to message you or join
                            calls, and your composer will be disabled until you
                            unblock them.
                          </p>
                          <div className="space-y-2.5">
                            <button
                              type="button"
                              onClick={() => {
                                setBlockedUsers(
                                  blockUserV2(partner.id, partner.name)
                                );
                                setSheetMode("none");
                              }}
                              className="flex min-h-[48px] w-full items-center justify-center rounded-[14px] bg-[#EE78A4] px-5 text-sm font-semibold text-[#1C2134] hover:opacity-90"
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
              </>
            )}
          </section>
        </div>
      </AppShellV2>
    </OnboardingGuard>
  );
}
