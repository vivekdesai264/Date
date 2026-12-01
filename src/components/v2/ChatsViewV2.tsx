"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowUp,
  ArrowUpRight,
  CalendarHeart,
  Check,
  ChevronRight,
  Heart,
  Music,
  Plus,
  Sparkles,
  WifiOff,
  Wrench,
} from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import { ChatThemeDrawer } from "@/components/home/workspace/ChatThemeDrawer";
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
  | "wingman"
  | "vanish_confirm"
  | "theme"
  | "clear_confirm"
  | "block_confirm";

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
  const [selectedExpiredId, setSelectedExpiredId] = useState<string | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState("");
  const [chatSearch, setChatSearch] = useState("");
  const [sheetMode, setSheetMode] = useState<ChatSheetMode>("none");
  const [chatThemeMap, setChatThemeMap] = useState<Record<string, SavedChatTheme>>({});
  const [mutedIds, setMutedIds] = useState<string[]>([]);
  const [blockedUsers, setBlockedUsers] = useState<BlockedUserV2[]>([]);
  const [selectedWingmanReply, setSelectedWingmanReply] = useState<
    "icebreaker" | "reply"
  >("reply");

  // Feature states from Date2.pdf
  const [firstMoveOpen, setFirstMoveOpen] = useState(requestedFirstMove);
  const [vanishOn, setVanishOn] = useState(false);
  const [vanishExpired, setVanishExpired] = useState(false);
  const [screenshotDetected, setScreenshotDetected] = useState(false);
  const [vanishMessages, setVanishMessages] = useState<
    { id: string; fromSelf: boolean; text: string }[]
  >([
    {
      id: "vm-1",
      fromSelf: false,
      text: "Want to surprise them with the plan?",
    },
    {
      id: "vm-2",
      fromSelf: true,
      text: "Yes, let’s keep it between us.",
    },
  ]);

  const [simulateOffline, setSimulateOffline] = useState(false);
  const [failedMessages, setFailedMessages] = useState<
    Record<string, { id: string; text: string }[]>
  >({});

  const [datePlan, setDatePlan] = useState<DatePlanRecordV2 | null>(null);
  const [latestGame, setLatestGame] = useState<GameRoundSummaryV2 | null>(null);
  const [showAllGameAnswers, setShowAllGameAnswers] = useState(false);
  const streamRef = useRef<ChatSocketConnection | null>(null);

  const loadConversations = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    try {
      const res = await chatService.getConversations(signal);
      const list = res.conversations ?? [];
      const clearedIds = readClearedChatIdsV2();
      const hydratedList = list.map((c) =>
        clearedIds.includes(c.id)
          ? { ...c, messages: [], lastMessage: "Chat cleared" }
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
  }, [requestedId]);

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
    };
  }, [loadConversations]);

  useEffect(() => {
    if (requestedId) {
      setSelectedConvId(requestedId);
      setSelectedExpiredId(null);
    }
    setFirstMoveOpen(requestedFirstMove);
  }, [requestedId, requestedFirstMove]);

  useEffect(() => {
    const pending = readPendingChatDraftV2();
    if (pending && (!pending.conversationId || pending.conversationId === selectedConvId)) {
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

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === selectedConvId) ?? null,
    [conversations, selectedConvId]
  );

  const activeExpired = useMemo(
    () => expiredList.find((e) => e.id === selectedExpiredId) ?? null,
    [expiredList, selectedExpiredId]
  );

  // Screenshot alert listener during Vanish Mode
  useEffect(() => {
    if (!vanishOn) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "PrintScreen") {
        setScreenshotDetected(true);
      }
    };
    const onCopy = () => {
      setScreenshotDetected(true);
    };
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("copy", onCopy);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("copy", onCopy);
    };
  }, [vanishOn]);

  const handleSend = async (textToSend?: string) => {
    const text = (textToSend ?? draft).trim();
    if (!text || !activeConversation) return;

    if (vanishOn) {
      setVanishExpired(false);
      setVanishMessages((prev) => [
        ...prev,
        { id: `vm-${Date.now()}`, fromSelf: true, text },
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
    setFirstMoveOpen(true);
  };

  // Page 50: Expired Conversation — "Pick it back up?"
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
          <div className="mx-auto max-w-lg space-y-6">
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

  // Pages 10 & 45: New Match — "Make the first move."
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
                className="min-h-[44px] flex-1 bg-transparent px-3 text-sm text-[#1C2134] placeholder:text-[#6B6D80] focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Send message"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#1C2134] text-white hover:bg-[#2A304A]"
              >
                <ArrowUp className="h-5 w-5" />
              </button>
            </form>
          </div>
        </AppShellV2>
      </OnboardingGuard>
    );
  }

  // Page 51: Empty Chats State ("Quiet in here.")
  if (!loading && conversations.length === 0 && expiredList.length === 0) {
    return (
      <OnboardingGuard requiredStage="completed">
        <AppShellV2
          activeNav="chats"
          eyebrow="CHATS"
          title="Quiet in here."
          subtitle="New matches and conversations live here."
        >
          <div className="mx-auto max-w-lg space-y-6">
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

  const partner = activeConversation?.participant;
  const partnerInitial = partner?.name.slice(0, 1).toUpperCase() ?? "M";
  const partnerInterests =
    partner?.interests?.slice(0, 2).join(" & ") || "Coffee & live music";
  const activeSavedTheme: SavedChatTheme =
    (activeConversation && chatThemeMap[activeConversation.id]) || {
      id: "classic",
    };
  const activePreset =
    CHAT_THEMES.find((t) => t.id === activeSavedTheme.id) ?? CHAT_THEMES[0];
  const isMuted = activeConversation
    ? mutedIds.includes(activeConversation.id)
    : false;
  const isBlocked = partner
    ? blockedUsers.some((u) => u.id === partner.id)
    : false;
  const activeFailed = activeConversation
    ? failedMessages[activeConversation.id] ?? []
    : [];

  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="chats"
        darkSurface={vanishOn}
        eyebrow={vanishOn ? "VANISH MODE" : "CHATS"}
        rightSlot={
          activeConversation && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSimulateOffline((o) => !o)}
                title="Toggle simulated connection drop"
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] px-3 text-xs font-semibold ${
                  simulateOffline
                    ? "bg-[#EE78A4] text-[#1C2134]"
                    : vanishOn
                      ? "bg-[#2A304A] text-[#E8EAFO]"
                      : "border border-[#B8DDF0] bg-white text-[#505A78]"
                }`}
              >
                <WifiOff className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  {simulateOffline ? "Offline" : "Online"}
                </span>
              </button>
              <button
                type="button"
                onClick={() =>
                  setSheetMode((m) => (m === "tools" ? "none" : "tools"))
                }
                className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-[8px] px-3 text-xs font-semibold ${
                  vanishOn
                    ? "bg-[#2A304A] text-white"
                    : "bg-[#1C2134] text-white hover:bg-[#2A304A]"
                }`}
              >
                <Wrench className="h-3.5 w-3.5" />
                <span>Tools</span>
              </button>
            </div>
          )
        }
      >
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Conversations Rail */}
          <aside className="space-y-3 lg:col-span-4">
            <div className="flex items-center justify-between">
              <h1
                className={`text-lg font-semibold ${
                  vanishOn ? "text-white" : "text-[#1C2134]"
                }`}
              >
                Conversations
              </h1>
              {activeConversation && (
                <button
                  type="button"
                  onClick={() => setFirstMoveOpen(true)}
                  className="text-xs font-semibold text-[#4F39CE] hover:underline"
                >
                  First move
                </button>
              )}
            </div>

            {/* Search Matches & Chats */}
            <input
              type="text"
              value={chatSearch}
              onChange={(e) => setChatSearch(e.target.value)}
              placeholder="Search matches & messages..."
              className={`min-h-[44px] w-full rounded-[12px] border px-3.5 text-xs focus:outline-none ${
                vanishOn
                  ? "border-[#2A304A] bg-[#2A304A] text-white placeholder:text-[#E8EAFO]/60"
                  : "border-[#B8DDF0] bg-white text-[#1C2134] placeholder:text-[#6B6D80]"
              }`}
            />

            {/* New Matches Strip */}
            {conversations.length > 0 && (
              <div className="space-y-1.5">
                <p
                  className={`text-[10px] font-semibold uppercase tracking-[0.08em] ${
                    vanishOn ? "text-[#7DE8E8]" : "text-[#6B6D80]"
                  }`}
                >
                  New Matches
                </p>
                <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
                  {conversations.map((conv) => (
                    <button
                      key={`new-${conv.id}`}
                      type="button"
                      onClick={() => {
                        setSelectedConvId(conv.id);
                        setSelectedExpiredId(null);
                      }}
                      className="flex shrink-0 flex-col items-center gap-1"
                    >
                      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#D6EEF8] text-xs font-bold text-[#1C2134] ring-2 ring-[#2ED8C8]">
                        {conv.participant.name.slice(0, 1).toUpperCase()}
                      </span>
                      <span
                        className={`max-w-[56px] truncate text-[10px] font-semibold ${
                          vanishOn ? "text-[#E8EAFO]" : "text-[#1C2134]"
                        }`}
                      >
                        {conv.participant.name}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="space-y-2">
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
                const initial = conv.participant.name.slice(0, 1).toUpperCase();
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => {
                      setSelectedConvId(conv.id);
                      setSelectedExpiredId(null);
                      setSheetMode("none");
                    }}
                    className={`flex min-h-[72px] w-full items-center gap-3 rounded-[16px] border p-3.5 text-left transition-all ${
                      selected
                        ? vanishOn
                          ? "border-[#7DE8E8] bg-[#2A304A]"
                          : "border-[#1C2134] bg-[#E8F4F8]"
                        : vanishOn
                          ? "border-[#2A304A] bg-[#2A304A]/40 hover:bg-[#2A304A]"
                          : "border-[#B8DDF0] bg-white hover:bg-[#E8F4F8]/50"
                    }`}
                  >
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#EE78A4] text-sm font-semibold text-[#1C2134]">
                      {initial}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p
                          className={`truncate text-sm font-semibold ${
                            vanishOn ? "text-white" : "text-[#1C2134]"
                          }`}
                        >
                          {conv.participant.name}
                        </p>
                        {conv.unreadCount > 0 && (
                          <span className="h-2.5 w-2.5 rounded-full bg-[#4F39CE]" />
                        )}
                      </div>
                      <p
                        className={`mt-0.5 truncate text-xs ${
                          vanishOn ? "text-[#E8EAFO]/75" : "text-[#505A78]"
                        }`}
                      >
                        {conv.lastMessage ?? "Say hello"}
                      </p>
                    </div>
                  </button>
                );
              })}

              {/* Expired conversations list (Page 50 entry) */}
              {expiredList.map((exp) => (
                <button
                  key={exp.id}
                  type="button"
                  onClick={() => setSelectedExpiredId(exp.id)}
                  className={`flex min-h-[68px] w-full items-center justify-between gap-3 rounded-[16px] border p-3.5 text-left transition-all ${
                    vanishOn
                      ? "border-[#2A304A] bg-[#2A304A]/30 text-[#E8EAFO]"
                      : "border-[#C6A0FF]/60 bg-[#C6A0FF]/15 text-[#1C2134] hover:bg-[#C6A0FF]/25"
                  }`}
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

          {/* Main Conversation Column */}
          <section className="space-y-5 lg:col-span-8">
            {activeConversation && partner && (
              <>
                {/* Partner Header */}
                <div
                  className={`flex items-center justify-between gap-3 rounded-[16px] border p-4 ${
                    vanishOn
                      ? "border-[#2A304A] bg-[#2A304A]/60"
                      : "border-[#B8DDF0] bg-white"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#EE78A4] text-sm font-semibold text-[#1C2134]">
                      {partnerInitial}
                    </div>
                    <div>
                      <p
                        className={`text-base font-semibold ${
                          vanishOn ? "text-white" : "text-[#1C2134]"
                        }`}
                      >
                        {partner.name}
                      </p>
                      <p
                        className={`text-xs ${
                          vanishOn ? "text-[#E8EAFO]" : "text-[#505A78]"
                        }`}
                      >
                        Online · {partnerInterests}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        router.push(
                          `/date-planner?convId=${encodeURIComponent(
                            activeConversation.id
                          )}`
                        )
                      }
                      className={`inline-flex min-h-[48px] items-center gap-1.5 rounded-[12px] px-3.5 text-xs font-semibold transition-colors ${
                        vanishOn
                          ? "bg-[#2A304A] text-[#7DE8E8] hover:bg-[#353D5E]"
                          : "bg-[#F8A46A]/20 text-[#1C2134] hover:bg-[#F8A46A]/35"
                      }`}
                    >
                      <CalendarHeart className="h-4 w-4" />
                      <span>Date Plan</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (vanishOn) {
                          setVanishOn(false);
                          setVanishExpired(false);
                          setScreenshotDetected(false);
                        } else {
                          setSheetMode("vanish_confirm");
                        }
                      }}
                      className={`inline-flex min-h-[48px] items-center gap-1.5 rounded-[12px] px-3.5 text-xs font-semibold transition-colors ${
                        vanishOn
                          ? "bg-[#2ED8C8] text-[#1C2134]"
                          : "bg-[#E8F4F8] text-[#1C2134] hover:bg-[#D6EEF8]"
                      }`}
                    >
                      <span>{vanishOn ? "Vanish: On" : "Vanish"}</span>
                    </button>
                  </div>
                </div>

                {/* Pages 9 & 33: Vanish Mode Top Bar */}
                {vanishOn && (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#2A304A] bg-[#2A304A] px-4 py-3 text-sm text-white">
                    <span className="font-semibold">Vanish Mode is on</span>
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => setScreenshotDetected(true)}
                        className="text-xs font-semibold text-[#EE78A4] hover:underline"
                      >
                        Simulate screenshot
                      </button>
                      <button
                        type="button"
                        onClick={() => setVanishExpired(true)}
                        className="text-xs font-semibold text-[#7DE8E8] hover:underline"
                      >
                        Expire messages
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setVanishOn(false);
                          setVanishExpired(false);
                          setScreenshotDetected(false);
                        }}
                        className="font-semibold text-white hover:underline"
                      >
                        Turn off
                      </button>
                    </div>
                  </div>
                )}

                {/* Thread Content */}
                {vanishOn ? (
                  <div className="space-y-4 rounded-[24px] border border-[#2A304A] bg-[#1C2134] p-5 min-h-[340px]">
                    {vanishExpired ? (
                      /* Page 44: Messages expired */
                      <div className="flex min-h-[260px] flex-col items-center justify-center text-center">
                        <p className="text-base font-semibold text-white">
                          Messages expired
                        </p>
                        <p className="mt-1 text-xs text-[#E8EAFO]/75">
                          You can send a new disappearing message.
                        </p>
                      </div>
                    ) : (
                      <>
                        {vanishMessages.map((vm) => (
                          <div
                            key={vm.id}
                            className={`flex ${
                              vm.fromSelf ? "justify-end" : "justify-start"
                            }`}
                          >
                            <div
                              className={`max-w-[80%] rounded-[18px] px-4 py-3 text-sm ${
                                vm.fromSelf
                                  ? "bg-[#4F39CE] text-white"
                                  : "bg-[#2A304A] text-white"
                              }`}
                            >
                              {vm.text}
                            </div>
                          </div>
                        ))}

                        {screenshotDetected && (
                          <div className="pt-4 text-center">
                            <p className="text-xs font-semibold text-[#EE78A4]">
                              Screenshot detected
                            </p>
                            <p className="mt-1 text-xs text-[#E8EAFO]/80">
                              Viewed messages disappear after you both leave or
                              when the timer expires.
                            </p>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                ) : (
                  <div
                    className={`relative overflow-hidden space-y-4 rounded-[24px] border border-[#B8DDF0] p-5 ${
                      activeSavedTheme.id === "custom"
                        ? "bg-[#1C2134]"
                        : "bg-white"
                    }`}
                    style={
                      activeSavedTheme.id === "custom" &&
                      activeSavedTheme.customWallpaperDataUrl
                        ? {
                            backgroundImage: `linear-gradient(rgba(251,251,251,0.82), rgba(251,251,251,0.88)), url(${activeSavedTheme.customWallpaperDataUrl})`,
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
                    }
                  >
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
                          className="rounded-full bg-[#EE78A4]/20 px-3 py-1 text-[11px] font-semibold text-[#1C2134] hover:bg-[#EE78A4]/30"
                        >
                          Blocked · Tap to unblock
                        </button>
                      )}
                    </div>

                    {/* Standard Chat Messages */}
                    <div className="space-y-3">
                      {(activeConversation.messages ?? []).map((msg) => {
                        const isSelf = msg.senderId === "current-user";
                        return (
                          <div
                            key={msg.id}
                            className={`flex ${
                              isSelf ? "justify-end" : "justify-start"
                            }`}
                          >
                            <div
                              className={`max-w-[82%] rounded-[18px] px-4 py-3 text-sm ${
                                isSelf
                                  ? "bg-[#4F39CE] text-white"
                                  : "bg-[#E8F4F8] text-[#1C2134]"
                              }`}
                            >
                              {msg.content}
                            </div>
                          </div>
                        );
                      })}

                      {/* Page 52: Connection dropped / Failed send */}
                      {activeFailed.map((f) => (
                        <div key={f.id} className="space-y-3">
                          <div className="flex flex-col items-end gap-1">
                            <div className="max-w-[82%] rounded-[18px] bg-[#4F39CE] px-4 py-3 text-sm text-white">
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
                    </div>

                    {/* Page 31: In-Chat Date Plan Card with Voting */}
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
                                className="min-h-[40px] rounded-[8px] px-3 text-xs font-semibold text-[#4F39CE] hover:bg-[#E8F4F8]"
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

                    {/* Pages 12 & 57: In-Chat Game Result Card */}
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

                {/* Sheets Modal Overlay: Chat Tools, AI Wingman, Vanish Mode, Theme, Clear Data */}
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
                      className="max-h-[88dvh] w-full max-w-md overflow-y-auto rounded-[24px] border border-[#B8DDF0] bg-white shadow-2xl"
                    >
                {sheetMode === "tools" && (
                  <div className="space-y-3 p-6">
                    <div className="flex items-center justify-between">
                      <h2 className="text-xl font-semibold text-[#1C2134]">
                        Chat tools
                      </h2>
                      <button
                        type="button"
                        onClick={() => setSheetMode("none")}
                        className="text-xs font-semibold text-[#505A78] hover:underline"
                      >
                        Close
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      <button
                        type="button"
                        onClick={() => setSheetMode("wingman")}
                        className="flex min-h-[68px] w-full items-center justify-between rounded-[16px] border border-[#B8DDF0] bg-white px-4 py-3 text-left hover:bg-[#E8F4F8]"
                      >
                        <div>
                          <p className="text-sm font-semibold text-[#1C2134]">
                            AI Wingman
                          </p>
                          <p className="text-xs text-[#505A78]">
                            Get a private reply suggestion.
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
                        className="flex min-h-[68px] w-full items-center justify-between rounded-[16px] border border-[#B8DDF0] bg-white px-4 py-3 text-left hover:bg-[#E8F4F8]"
                      >
                        <div>
                          <p className="text-sm font-semibold text-[#1C2134]">
                            Date Planner
                          </p>
                          <p className="text-xs text-[#505A78]">
                            Build a plan together.
                          </p>
                        </div>
                        <ChevronRight className="h-5 w-5 text-[#4F39CE]" />
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          if (vanishOn) {
                            setVanishOn(false);
                            setVanishExpired(false);
                            setScreenshotDetected(false);
                            setSheetMode("none");
                          } else {
                            setSheetMode("vanish_confirm");
                          }
                        }}
                        className={`flex min-h-[68px] w-full items-center justify-between rounded-[16px] border px-4 py-3 text-left ${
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
                              vanishOn ? "text-[#7DE8E8]" : "text-[#505A78]"
                            }`}
                          >
                            {vanishOn
                              ? "Tap to turn off disappearing messages."
                              : "Switch to disappearing messages."}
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
                        onClick={() =>
                          router.push(
                            `/video-call?convId=${encodeURIComponent(
                              activeConversation.id
                            )}&name=${encodeURIComponent(
                              partner.name
                            )}&stage=requested`
                          )
                        }
                        className="flex min-h-[68px] w-full items-center justify-between rounded-[16px] border border-[#B8DDF0] bg-white px-4 py-3 text-left hover:bg-[#E8F4F8]"
                      >
                        <div>
                          <p className="text-sm font-semibold text-[#1C2134]">
                            Video call
                          </p>
                          <p className="text-xs text-[#505A78]">
                            Send a request to {partner.name}.
                          </p>
                        </div>
                        <ChevronRight className="h-5 w-5 text-[#1C2134]" />
                      </button>

                      <button
                        type="button"
                        onClick={() => setSheetMode("theme")}
                        className="flex min-h-[68px] w-full items-center justify-between rounded-[16px] border border-[#B8DDF0] bg-white px-4 py-3 text-left hover:bg-[#E8F4F8]"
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

                      <div className="grid grid-cols-2 gap-2.5 pt-1">
                        <button
                          type="button"
                          onClick={() =>
                            setMutedIds(toggleMutedChatIdV2(activeConversation.id))
                          }
                          className={`min-h-[48px] rounded-[14px] border px-3 text-xs font-semibold transition-colors ${
                            isMuted
                              ? "border-[#1C2134] bg-[#D6EEF8] text-[#1C2134]"
                              : "border-[#B8DDF0] bg-[#F6F6F3] text-[#1C2134] hover:bg-[#E8F4F8]"
                          }`}
                        >
                          {isMuted ? "Unmute chat" : "Mute notifications"}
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
                          className="min-h-[48px] rounded-[14px] border border-[#EE78A4] bg-[#EE78A4]/15 px-3 text-xs font-semibold text-[#1C2134] hover:bg-[#EE78A4]/25"
                        >
                          {isBlocked ? `Unblock ${partner.name}` : `Block ${partner.name}`}
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => setSheetMode("clear_confirm")}
                        className="min-h-[48px] w-full rounded-[14px] border border-[#B8DDF0] bg-[#F6F6F3] px-4 text-xs font-semibold text-[#1C2134] hover:bg-[#E8F4F8]"
                      >
                        Clear chat data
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

                {sheetMode === "wingman" && (
                  <div className="space-y-4 p-6">
                    <div>
                      <h2 className="text-xl font-semibold text-[#1C2134]">
                        AI Wingman
                      </h2>
                      <p className="mt-1 text-xs text-[#505A78]">
                        Suggestions are private until you send one.
                      </p>
                    </div>

                    <div className="space-y-3">
                      <button
                        type="button"
                        onClick={() => setSelectedWingmanReply("icebreaker")}
                        className={`w-full rounded-[16px] p-4 text-left transition-all ${
                          selectedWingmanReply === "icebreaker"
                            ? "border border-[#4F39CE] bg-[#C6A0FF]/30"
                            : "bg-[#C6A0FF]/20"
                        }`}
                      >
                        <p className="text-xs font-semibold text-[#1C2134]">
                          Icebreaker
                        </p>
                        <p className="mt-1 text-sm text-[#505A78]">
                          “What’s your go-to coffee order?”
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => setSelectedWingmanReply("reply")}
                        className={`w-full rounded-[16px] p-4 text-left transition-all ${
                          selectedWingmanReply === "reply"
                            ? "border border-[#4F39CE] bg-[#C6A0FF]/30"
                            : "bg-[#C6A0FF]/20"
                        }`}
                      >
                        <p className="text-xs font-semibold text-[#1C2134]">
                          Reply suggestion
                        </p>
                        <p className="mt-1 text-sm text-[#505A78]">
                          “Coffee and live music sounds perfect.”
                        </p>
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setDraft(
                            selectedWingmanReply === "icebreaker"
                              ? "What’s your go-to coffee order?"
                              : "Coffee and live music sounds perfect."
                          );
                          setSheetMode("none");
                        }}
                        className="flex min-h-[48px] w-full items-center justify-center rounded-[14px] border border-[#1C2134] bg-[#DDF56B] px-5 text-sm font-semibold text-[#1C2134] shadow-[0_3px_0_0_#1C2134]"
                      >
                        Insert selected reply
                      </button>

                      <button
                        type="button"
                        onClick={() => setSheetMode("tools")}
                        className="v2-btn-secondary w-full"
                      >
                        Back to Chat Tools
                      </button>
                    </div>
                  </div>
                )}

                {sheetMode === "vanish_confirm" && (
                  <div className="space-y-4 p-6">
                    <h2 className="text-xl font-semibold text-[#1C2134]">
                      Turn on Vanish Mode?
                    </h2>
                    <p className="text-sm leading-relaxed text-[#505A78]">
                      Viewed messages disappear after you both leave the chat or
                      when their timer expires. Screenshot alerts appear in the
                      thread.
                    </p>
                    <div className="space-y-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setVanishOn(true);
                          setVanishExpired(false);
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

                {sheetMode === "clear_confirm" && (
                  <div className="space-y-4 p-6">
                    <h2 className="text-xl font-semibold text-[#1C2134]">
                      Clear chat data?
                    </h2>
                    <p className="text-sm leading-relaxed text-[#505A78]">
                      This clears local messages and vanish history in your
                      thread with {partner.name}.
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
                                  }
                                : c
                            )
                          );
                          setVanishMessages([]);
                          setVanishExpired(false);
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
                      {partner.name} won’t be able to message you, call you, or
                      see your profile. You can unblock them anytime from chat or
                      Privacy &amp; Shields.
                    </p>
                    <div className="space-y-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setBlockedUsers(blockUserV2(partner.id, partner.name));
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

                {/* Message Composer (Guarded when blocked) */}
                {isBlocked ? (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[#EE78A4]/60 bg-[#EE78A4]/15 px-4 py-3 text-xs font-semibold text-[#1C2134]">
                    <span>
                      You blocked {partner.name}. Unblock to send messages.
                    </span>
                    <button
                      type="button"
                      onClick={() => setBlockedUsers(unblockUserV2(partner.id))}
                      className="min-h-[40px] rounded-[10px] bg-[#1C2134] px-3.5 text-xs font-semibold text-white"
                    >
                      Unblock
                    </button>
                  </div>
                ) : (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (activeConversation) {
                        removeClearedChatIdV2(activeConversation.id);
                      }
                      void handleSend();
                    }}
                    className={`flex items-center gap-2 rounded-[16px] border p-2 ${
                      vanishOn
                        ? "border-[#2A304A] bg-[#2A304A]"
                        : "border-[#B8DDF0] bg-white"
                    }`}
                  >
                    <input
                      type="text"
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                      placeholder="Write a message…"
                      className={`min-h-[48px] flex-1 bg-transparent px-3 text-sm focus:outline-none ${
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
              </>
            )}
          </section>
        </div>
      </AppShellV2>
    </OnboardingGuard>
  );
}
