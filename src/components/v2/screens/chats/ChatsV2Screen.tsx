"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Heart,
  Sparkles,
  WifiOff,
  Wrench,
} from "lucide-react";
import { AppShellV2 } from "@/components/v2/shell/AppShellV2";
import { Button } from "@/components/v2/ui/Button";
import { Card } from "@/components/v2/ui/Card";
import { ComposerBar } from "@/components/v2/ui/ComposerBar";
import { Header } from "@/components/v2/ui/Header";
import { Logo } from "@/components/v2/ui/Logo";
import { useV2State } from "@/hooks/useV2State";

type ChatOverlay = "none" | "tools" | "wingman" | "vanish-confirm";
type WingmanPick = "icebreaker" | "reply";

function ChatsV2Content() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const viewParam = searchParams.get("view");
  const profileParam = searchParams.get("profile");

  const { state, hydrated, updateState } = useV2State();

  const [mobileShowThread, setMobileShowThread] = useState(false);
  const [overlay, setOverlay] = useState<ChatOverlay>("none");
  const [wingmanPick, setWingmanPick] = useState<WingmanPick>("reply");
  const [simulateOffline, setSimulateOffline] = useState(false);
  const [showEmptyOverride, setShowEmptyOverride] = useState(false);

  useEffect(() => {
    if (viewParam === "tools") setOverlay("tools");
    else if (viewParam === "wingman") setOverlay("wingman");
    else if (viewParam === "vanish-dialog") setOverlay("vanish-confirm");

    if (viewParam === "empty") setShowEmptyOverride(true);
    else setShowEmptyOverride(false);

    if (viewParam === "failed") setSimulateOffline(true);

    if (
      viewParam === "game-result" ||
      viewParam === "date-plan" ||
      viewParam === "failed" ||
      profileParam
    ) {
      setMobileShowThread(true);
    }
  }, [viewParam, profileParam]);

  useEffect(() => {
    if (!hydrated || !profileParam) return;
    const match = state.threads.find(
      (t) => t.matchId === profileParam || t.id === profileParam
    );
    if (match) {
      updateState((prev) => ({
        ...prev,
        activeThreadId: match.id,
      }));
    }
  }, [hydrated, profileParam, state.threads, updateState]);

  // Escape key closes open modal/sheet
  useEffect(() => {
    if (overlay === "none") return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOverlay("none");
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [overlay]);

  const activeThreads = state.threads.filter((t) => !t.expired);
  const expiredThreads = state.threads.filter((t) => t.expired);
  const activeThread =
    state.threads.find((t) => t.id === state.activeThreadId) ??
    activeThreads[0] ??
    state.threads[0];

  const isEmpty = showEmptyOverride || state.threads.length === 0;

  if (isEmpty) {
    // Exact PDF Page 51 ("Quiet in here.")
    return (
      <AppShellV2 activeTab="chats">
        <div className="flex flex-1 flex-col justify-between gap-[24px]">
          <div className="space-y-[24px]">
            <Header
              hideBackSlot
              accentBar
              eyebrow="CHATS"
              title="Quiet in here."
              subtitle="New matches and conversations live here."
            />

            <div
              style={{
                backgroundColor: "var(--lime-soft)",
                border: "1px solid var(--ink)",
                borderRadius: "var(--radius-card)",
                color: "var(--ink)",
              }}
              className="space-y-2 p-[20px]"
            >
              <div className="flex items-center justify-between gap-4">
                <span
                  className="text-[0.75rem] font-semibold uppercase leading-[1rem] tracking-[0.06em]"
                  style={{ color: "var(--slate)" }}
                >
                  MATCH FIRST
                </span>
                <Heart className="h-4 w-4 shrink-0" style={{ color: "var(--ink)" }} />
              </div>

              <p className="text-[1.5rem] font-semibold leading-[1.875rem] tracking-[-0.01em]">
                Start with Explore.
              </p>
              <p
                className="text-[0.875rem] leading-[1.25rem]"
                style={{ color: "var(--slate)" }}
              >
                When you both like each other, you’ll be able to message.
              </p>
            </div>
          </div>

          <div className="space-y-[12px]">
            <Button variant="sky" onClick={() => router.push("/explore")}>
              Explore profiles
            </Button>
            {state.threads.length > 0 && (
              <Button
                variant="mist"
                onClick={() => {
                  setShowEmptyOverride(false);
                  router.push("/chats");
                }}
              >
                Show conversations
              </Button>
            )}
          </div>
        </div>
      </AppShellV2>
    );
  }

  const handleSelectThread = (threadId: string, expired?: boolean) => {
    if (expired) {
      router.push("/chats/expired");
      return;
    }
    setMobileShowThread(true);
    updateState((prev) => ({
      ...prev,
      activeThreadId: threadId,
      threads: prev.threads.map((t) =>
        t.id === threadId ? { ...t, unreadCount: 0 } : t
      ),
    }));
  };

  const handleDraftChange = (val: string) => {
    if (!activeThread) return;
    updateState((prev) => ({
      ...prev,
      threads: prev.threads.map((t) =>
        t.id === activeThread.id ? { ...t, draftText: val } : t
      ),
    }));
  };

  const handleSendMessage = () => {
    if (!activeThread) return;
    const text = activeThread.draftText.trim();
    if (!text) return;

    updateState((prev) => ({
      ...prev,
      threads: prev.threads.map((t) =>
        t.id === activeThread.id
          ? {
              ...t,
              unreadCount: 0,
              draftText: "",
              messages: [
                ...t.messages,
                {
                  id: `m-${Date.now()}`,
                  sender: "me",
                  text,
                  timestamp: "TODAY",
                  failed: simulateOffline,
                },
              ],
            }
          : t
      ),
    }));
  };

  const handleRetryFailed = (messageId: string) => {
    if (!activeThread) return;
    setSimulateOffline(false);
    updateState((prev) => ({
      ...prev,
      threads: prev.threads.map((t) =>
        t.id === activeThread.id
          ? {
              ...t,
              messages: t.messages.map((m) =>
                m.id === messageId ? { ...m, failed: false } : m
              ),
            }
          : t
      ),
    }));
  };

  const handleInsertWingman = () => {
    const text =
      wingmanPick === "icebreaker"
        ? "What’s your go-to coffee order?"
        : "Coffee and live music sounds perfect.";
    handleDraftChange(text);
    setOverlay("none");
  };

  const handleTurnOnVanish = () => {
    if (!activeThread) return;
    updateState((prev) => ({
      ...prev,
      threads: prev.threads.map((t) =>
        t.id === activeThread.id ? { ...t, vanishMode: true } : t
      ),
    }));
    setOverlay("none");
    router.push("/chats/vanish");
  };

  const handleVoteStop = (stopId: string) => {
    updateState((prev) => ({
      ...prev,
      planner: {
        ...prev.planner,
        stops: prev.planner.stops.map((s) =>
          s.id === stopId
            ? {
                ...s,
                votedByMe: !s.votedByMe,
                votes: s.votedByMe ? Math.max(0, s.votes - 1) : s.votes + 1,
              }
            : s
        ),
      },
    }));
  };

  const handleAcceptPlan = () => {
    updateState((prev) => ({
      ...prev,
      planner: {
        ...prev.planner,
        status: "accepted",
      },
    }));
    router.push("/date-planner/confirmed");
  };

  const hasFailedMessages =
    simulateOffline || Boolean(activeThread?.messages.some((m) => m.failed));

  const showGameResultCard = viewParam === "game-result";
  const showDatePlanCard =
    viewParam === "date-plan" ||
    (state.planner.status === "shared" && viewParam !== "game-result");

  return (
    <AppShellV2 activeTab="chats" wide>
      <div className="flex flex-1 flex-col gap-[20px]">
        {/* Top bar */}
        <div
          className={`flex items-center justify-between gap-4 ${
            mobileShowThread ? "hidden lg:flex" : "flex"
          }`}
        >
          <Header
            hideBackSlot
            accentBar
            eyebrow="CHATS"
            title="Your conversations."
            subtitle="Matches, icebreakers, and date plans live here."
          />
        </div>

        {/* Two-pane Desktop Layout / Single-pane Mobile */}
        <div className="grid flex-1 grid-cols-1 gap-[20px] lg:grid-cols-12">
          {/* Left Pane: Threads list */}
          <aside
            className={`space-y-[12px] lg:col-span-5 ${
              mobileShowThread ? "hidden lg:block" : "block"
            }`}
          >
            <div className="space-y-[8px]">
              {activeThreads.map((thread) => {
                const isSelected = activeThread?.id === thread.id;
                const latest = thread.messages[thread.messages.length - 1];
                return (
                  <button
                    key={thread.id}
                    type="button"
                    onClick={() => handleSelectThread(thread.id, false)}
                    style={{
                      backgroundColor: isSelected
                        ? "var(--mist)"
                        : "var(--white)",
                      border: isSelected
                        ? "1.5px solid var(--ink)"
                        : "1px solid var(--sky-border)",
                      borderRadius: "var(--radius-card)",
                      minHeight: "var(--touch-min)",
                      color: "var(--ink)",
                    }}
                    className="box-border flex w-full cursor-pointer items-center justify-between gap-3 p-[14px] text-left transition-colors hover:bg-[var(--mist)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <div
                        style={{
                          backgroundColor: "var(--pink)",
                          color: "var(--ink)",
                        }}
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[1rem] font-semibold"
                      >
                        {thread.initial}
                      </div>
                      <div className="min-w-0 space-y-[2px]">
                        <p className="truncate text-[1rem] font-semibold leading-[1.375rem]">
                          {thread.name}
                        </p>
                        <p
                          className="truncate text-[0.875rem] leading-[1.25rem]"
                          style={{ color: "var(--slate)" }}
                        >
                          {latest?.text ?? thread.statusLine}
                        </p>
                      </div>
                    </div>
                    {thread.unreadCount > 0 && (
                      <span
                        style={{
                          backgroundColor: "var(--ink)",
                          color: "var(--white)",
                        }}
                        className="inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full px-2 text-[0.75rem] font-semibold"
                      >
                        {thread.unreadCount}
                      </span>
                    )}
                  </button>
                );
              })}

              {expiredThreads.map((thread) => (
                <button
                  key={thread.id}
                  type="button"
                  onClick={() => handleSelectThread(thread.id, true)}
                  style={{
                    backgroundColor: "var(--white)",
                    border: "1px solid var(--sky-border)",
                    borderRadius: "var(--radius-card)",
                    minHeight: "var(--touch-min)",
                    color: "var(--ink)",
                  }}
                  className="box-border flex w-full cursor-pointer items-center justify-between gap-3 p-[14px] text-left transition-colors hover:bg-[var(--mist)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <div
                      style={{
                        backgroundColor: "var(--mist)",
                        color: "var(--ink)",
                      }}
                      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[1rem] font-semibold"
                    >
                      {thread.initial}
                    </div>
                    <div className="min-w-0 space-y-[2px]">
                      <p className="truncate text-[1rem] font-semibold leading-[1.375rem]">
                        {thread.name} · Expired
                      </p>
                      <p
                        className="truncate text-[0.875rem] leading-[1.25rem]"
                        style={{ color: "var(--slate)" }}
                      >
                        Tap to request a rematch
                      </p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0" />
                </button>
              ))}
            </div>

            {/* Game invite shortcut if Maya invited */}
            {state.games.incomingInvitePending && (
              <Link
                href="/games/invited"
                style={{
                  backgroundColor: "rgba(238, 120, 164, 0.22)",
                  border: "1px solid var(--ink)",
                  borderRadius: "var(--radius-card)",
                  color: "var(--ink)",
                }}
                className="flex min-h-[48px] items-center justify-between gap-3 p-[14px] text-[0.875rem] font-semibold transition-opacity hover:opacity-90"
              >
                <span>Maya sent a Would You Rather? invite</span>
                <ChevronRight className="h-4 w-4 shrink-0" />
              </Link>
            )}

            {/* Utility states strip for quick QA navigation */}
            <div className="flex flex-wrap gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSimulateOffline((v) => !v)}
                style={{
                  minHeight: "var(--touch-min)",
                  backgroundColor: simulateOffline
                    ? "var(--mist)"
                    : "var(--white)",
                  border: "1px solid var(--sky-border)",
                  borderRadius: "var(--radius-control)",
                  color: "var(--ink)",
                }}
                className="inline-flex cursor-pointer items-center gap-1.5 px-3 text-[0.8125rem] font-semibold"
              >
                <WifiOff className="h-3.5 w-3.5" />
                <span>{simulateOffline ? "Online" : "Offline test"}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowEmptyOverride(true)}
                style={{
                  minHeight: "var(--touch-min)",
                  backgroundColor: "var(--white)",
                  border: "1px solid var(--sky-border)",
                  borderRadius: "var(--radius-control)",
                  color: "var(--ink)",
                }}
                className="inline-flex cursor-pointer items-center px-3 text-[0.8125rem] font-semibold"
              >
                Empty view
              </button>
            </div>
          </aside>

          {/* Right Pane: Conversation Thread */}
          <section
            style={{
              backgroundColor: "var(--paper)",
              borderColor: "var(--sky-border)",
              borderRadius: "var(--radius-card)",
            }}
            className={`flex flex-1 flex-col justify-between gap-[20px] lg:col-span-7 lg:border lg:p-[20px] ${
              mobileShowThread ? "flex" : "hidden lg:flex"
            }`}
          >
            {activeThread && (
              <>
                <div className="space-y-[20px]">
                  {/* Thread Header (matches PDF p27, p31, p52, p57) */}
                  <header className="space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex min-w-0 items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setMobileShowThread(false)}
                          aria-label="Back to chats"
                          style={{
                            minWidth: "var(--touch-min)",
                            minHeight: "var(--touch-min)",
                            backgroundColor: "var(--mist)",
                            color: "var(--ink)",
                          }}
                          className="inline-flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full transition-opacity hover:opacity-85 lg:hidden"
                        >
                          <ChevronLeft className="h-5 w-5" />
                        </button>

                        <div
                          style={{
                            backgroundColor: "var(--pink)",
                            color: "var(--ink)",
                          }}
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-[1rem] font-semibold"
                        >
                          {activeThread.initial}
                        </div>

                        <div className="min-w-0">
                          <p className="truncate text-[1rem] font-semibold leading-[1.375rem]">
                            {activeThread.name}
                          </p>
                          <p
                            className="truncate text-[0.75rem] leading-[1rem]"
                            style={{ color: "var(--slate)" }}
                          >
                            {activeThread.statusLine}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setOverlay("tools")}
                          aria-label="Open Chat tools"
                          style={{
                            minHeight: "var(--touch-min)",
                            backgroundColor: "var(--mist)",
                            color: "var(--ink)",
                            borderRadius: "var(--radius-control)",
                          }}
                          className="inline-flex cursor-pointer items-center gap-2 px-3.5 text-[0.875rem] font-semibold transition-opacity hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)]"
                        >
                          <Wrench className="h-4 w-4" />
                          <span>Chat tools</span>
                        </button>
                      </div>
                    </div>

                    <div
                      className="h-1 w-8 rounded-full"
                      style={{ backgroundColor: "var(--sky-border)" }}
                    />
                  </header>

                  {/* PDF Page 12/57: Game Result Card in Chat */}
                  {showGameResultCard && (
                    <div className="space-y-[12px]">
                      <p
                        className="text-[0.75rem] font-semibold uppercase leading-[1rem] tracking-[0.06em]"
                        style={{ color: "var(--slate)" }}
                      >
                        GAME RESULT
                      </p>

                      <div
                        style={{
                          backgroundColor: "var(--lime-soft)",
                          border: "1px solid var(--ink)",
                          borderRadius: "var(--radius-card)",
                          color: "var(--ink)",
                        }}
                        className="space-y-2 p-[20px]"
                      >
                        <div className="flex items-center justify-between gap-4">
                          <span className="text-[0.75rem] font-semibold uppercase leading-[1rem] tracking-[0.06em]">
                            WOULD YOU RATHER?
                          </span>
                          <Check className="h-4 w-4 shrink-0" />
                        </div>
                        <p className="text-[1.5rem] font-semibold leading-[1.875rem] tracking-[-0.01em]">
                          {state.games.completedScore || 4} out of 5. In sync.
                        </p>
                        <p
                          className="text-[0.875rem] leading-[1.25rem]"
                          style={{ color: "var(--ink)" }}
                        >
                          You both picked coffee and a bookstore.
                        </p>
                      </div>

                      <Link
                        href="/games/complete"
                        style={{
                          backgroundColor: "var(--white)",
                          border: "1px solid var(--sky-border)",
                          borderRadius: "var(--radius-card)",
                          minHeight: "var(--touch-min)",
                          color: "var(--ink)",
                        }}
                        className="flex items-center justify-between gap-4 p-[16px] text-left transition-colors hover:bg-[var(--mist)]"
                      >
                        <div className="space-y-[2px]">
                          <p className="text-[1rem] font-semibold leading-[1.5rem]">
                            View all answers
                          </p>
                          <p
                            className="text-[0.875rem] leading-[1.25rem]"
                            style={{ color: "var(--slate)" }}
                          >
                            Your five picks with {activeThread.name}
                          </p>
                        </div>
                        <ChevronRight className="h-4 w-4 shrink-0" />
                      </Link>

                      <div className="flex justify-start">
                        <div
                          style={{
                            backgroundColor: "var(--mist)",
                            borderRadius: "var(--radius-card)",
                            color: "var(--ink)",
                          }}
                          className="max-w-[85%] px-4 py-3 text-[0.9375rem] leading-[1.375rem]"
                        >
                          Okay, bookstore date confirmed?
                        </div>
                      </div>
                    </div>
                  )}

                  {/* PDF Page 31: Date Plan · Awaiting Maya */}
                  {showDatePlanCard && (
                    <div className="space-y-[12px]">
                      <p
                        className="text-[0.75rem] font-semibold uppercase leading-[1rem] tracking-[0.06em]"
                        style={{ color: "var(--slate)" }}
                      >
                        DATE PLAN · AWAITING {activeThread.name.toUpperCase()}
                      </p>

                      <Card variant="mist" className="space-y-[4px] border-0">
                        <p className="text-[1rem] font-semibold leading-[1.5rem]">
                          {state.planner.title}
                        </p>
                        <p
                          className="text-[0.875rem] leading-[1.25rem]"
                          style={{ color: "var(--slate)" }}
                        >
                          {state.planner.dateTime} · Indiranagar
                        </p>
                        <p
                          className="text-[0.875rem] leading-[1.25rem]"
                          style={{ color: "var(--slate)" }}
                        >
                          Estimated {state.planner.estimatedEach} per person
                        </p>
                      </Card>

                      <div className="space-y-[8px]">
                        {state.planner.stops.map((stop) => (
                          <Card
                            key={stop.id}
                            variant="paper"
                            className="flex items-center justify-between gap-4"
                          >
                            <div className="min-w-0 space-y-[2px]">
                              <p className="text-[1rem] font-semibold leading-[1.5rem]">
                                {stop.timeTitle}
                              </p>
                              <p
                                className="text-[0.875rem] leading-[1.25rem]"
                                style={{ color: "var(--slate)" }}
                              >
                                {stop.votes > 0
                                  ? `${stop.votes} vote · You`
                                  : "No votes yet"}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleVoteStop(stop.id)}
                              style={{
                                minHeight: "var(--touch-min)",
                                minWidth: "var(--touch-min)",
                                color: "var(--ink)",
                                backgroundColor: stop.votedByMe
                                  ? "var(--mist)"
                                  : "transparent",
                                borderRadius: "var(--radius-control)",
                              }}
                              className="cursor-pointer px-3 text-[0.875rem] font-semibold hover:bg-[var(--mist)]"
                            >
                              {stop.votedByMe ? "Voted" : "Vote"}
                            </button>
                          </Card>
                        ))}
                      </div>

                      <div className="space-y-[10px]">
                        <Button variant="primary" onClick={handleAcceptPlan}>
                          Accept plan
                        </Button>
                        <Button
                          variant="mist"
                          onClick={() =>
                            router.push("/date-planner/rain-check")
                          }
                        >
                          Request changes
                        </Button>
                      </div>
                    </div>
                  )}

                  {/* Normal Messages Thread */}
                  {!showGameResultCard && !showDatePlanCard && (
                    <div className="space-y-[12px]">
                      <p
                        className="text-[0.75rem] font-semibold uppercase leading-[1rem] tracking-[0.06em]"
                        style={{ color: "var(--slate)" }}
                      >
                        TODAY
                      </p>

                      {activeThread.messages.map((msg) => (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${
                            msg.sender === "me" ? "items-end" : "items-start"
                          }`}
                        >
                          <div
                            style={{
                              backgroundColor:
                                msg.sender === "me"
                                  ? "var(--accent-purple)"
                                  : "var(--mist)",
                              color:
                                msg.sender === "me"
                                  ? "var(--white)"
                                  : "var(--ink)",
                              borderRadius: "var(--radius-card)",
                            }}
                            className="max-w-[85%] px-4 py-3 text-[0.9375rem] leading-[1.375rem]"
                          >
                            {msg.text}
                          </div>

                          {msg.failed && (
                            <button
                              type="button"
                              onClick={() => handleRetryFailed(msg.id)}
                              style={{
                                color: "var(--ink)",
                                minHeight: "var(--touch-min)",
                              }}
                              className="mt-1 cursor-pointer text-[0.8125rem] font-semibold underline"
                            >
                              Couldn’t send · Retry
                            </button>
                          )}
                        </div>
                      ))}

                      {/* PDF Page 52: Connection dropped banner */}
                      {hasFailedMessages && (
                        <Card variant="mist" className="space-y-[4px] border-0">
                          <p className="text-[1rem] font-semibold leading-[1.5rem]">
                            Connection dropped
                          </p>
                          <p
                            className="text-[0.875rem] leading-[1.25rem]"
                            style={{ color: "var(--slate)" }}
                          >
                            Your message is still here. Retry when you’re back
                            online.
                          </p>
                        </Card>
                      )}
                    </div>
                  )}
                </div>

                <ComposerBar
                  value={activeThread.draftText}
                  onChange={handleDraftChange}
                  onSend={handleSendMessage}
                  placeholder="Write a message..."
                />
              </>
            )}
          </section>
        </div>
      </div>

      {/* Responsive Modal / Bottom Sheet for Chat tools (p27), AI Wingman (p28), and Vanish Confirm (p32) */}
      {overlay !== "none" && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end justify-center bg-[#1C2134]/45 p-0 sm:items-center sm:p-6"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOverlay("none");
          }}
        >
          <div
            style={{
              backgroundColor: "var(--paper)",
              borderColor: "var(--sky-border)",
              color: "var(--ink)",
            }}
            className="w-full max-w-[480px] space-y-[20px] rounded-t-[24px] border p-[24px] shadow-xl sm:rounded-[24px]"
          >
            <div
              className="mx-auto h-1.5 w-10 rounded-full sm:hidden"
              style={{ backgroundColor: "var(--sky-border)" }}
            />

            {/* PDF Page 27: Chat tools */}
            {overlay === "tools" && (
              <>
                <div className="flex items-center justify-between gap-4">
                  <h2 className="text-[1.5rem] font-semibold leading-[1.875rem]">
                    Chat tools
                  </h2>
                  <Logo height={20} />
                </div>

                <div className="space-y-[10px]">
                  <button
                    type="button"
                    onClick={() => setOverlay("wingman")}
                    style={{
                      backgroundColor: "var(--white)",
                      border: "1px solid var(--sky-border)",
                      borderRadius: "var(--radius-card)",
                      minHeight: "var(--touch-min)",
                    }}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 p-[14px] text-left hover:bg-[var(--mist)]"
                  >
                    <div>
                      <p className="text-[1rem] font-semibold leading-[1.5rem]">
                        AI Wingman
                      </p>
                      <p
                        className="text-[0.875rem] leading-[1.25rem]"
                        style={{ color: "var(--slate)" }}
                      >
                        Get a private reply suggestion.
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setOverlay("none");
                      router.push("/date-planner/new");
                    }}
                    style={{
                      backgroundColor: "var(--white)",
                      border: "1px solid var(--sky-border)",
                      borderRadius: "var(--radius-card)",
                      minHeight: "var(--touch-min)",
                    }}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 p-[14px] text-left hover:bg-[var(--mist)]"
                  >
                    <div>
                      <p className="text-[1rem] font-semibold leading-[1.5rem]">
                        Date Planner
                      </p>
                      <p
                        className="text-[0.875rem] leading-[1.25rem]"
                        style={{ color: "var(--slate)" }}
                      >
                        Build a plan together.
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => setOverlay("vanish-confirm")}
                    style={{
                      backgroundColor: "var(--white)",
                      border: "1px solid var(--sky-border)",
                      borderRadius: "var(--radius-card)",
                      minHeight: "var(--touch-min)",
                    }}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 p-[14px] text-left hover:bg-[var(--mist)]"
                  >
                    <div>
                      <p className="text-[1rem] font-semibold leading-[1.5rem]">
                        Vanish Mode
                      </p>
                      <p
                        className="text-[0.875rem] leading-[1.25rem]"
                        style={{ color: "var(--slate)" }}
                      >
                        Switch to disappearing messages.
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0" />
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setOverlay("none");
                      router.push("/chats/call/request");
                    }}
                    style={{
                      backgroundColor: "var(--white)",
                      border: "1px solid var(--sky-border)",
                      borderRadius: "var(--radius-card)",
                      minHeight: "var(--touch-min)",
                    }}
                    className="flex w-full cursor-pointer items-center justify-between gap-4 p-[14px] text-left hover:bg-[var(--mist)]"
                  >
                    <div>
                      <p className="text-[1rem] font-semibold leading-[1.5rem]">
                        Video call
                      </p>
                      <p
                        className="text-[0.875rem] leading-[1.25rem]"
                        style={{ color: "var(--slate)" }}
                      >
                        Send a request to {activeThread?.name ?? "Maya"}.
                      </p>
                    </div>
                    <ChevronRight className="h-4 w-4 shrink-0" />
                  </button>
                </div>

                <Button variant="mist" onClick={() => setOverlay("none")}>
                  Close
                </Button>
              </>
            )}

            {/* PDF Page 28: AI Wingman */}
            {overlay === "wingman" && (
              <>
                <div className="space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-[1.5rem] font-semibold leading-[1.875rem]">
                      AI Wingman
                    </h2>
                    <Sparkles className="h-5 w-5" />
                  </div>
                  <p
                    className="text-[0.875rem] leading-[1.25rem]"
                    style={{ color: "var(--slate)" }}
                  >
                    Suggestions are private until you send one.
                  </p>
                </div>

                <div className="space-y-[10px]">
                  {(
                    [
                      {
                        id: "icebreaker" as const,
                        label: "Icebreaker",
                        quote: "“What’s your go-to coffee order?”",
                      },
                      {
                        id: "reply" as const,
                        label: "Reply suggestion",
                        quote: "“Coffee and live music sounds perfect.”",
                      },
                    ] as const
                  ).map((item) => {
                    const selected = wingmanPick === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setWingmanPick(item.id)}
                        style={{
                          backgroundColor: "var(--mist)",
                          border: selected
                            ? "1.5px solid var(--ink)"
                            : "1px solid var(--sky-border)",
                          borderRadius: "var(--radius-card)",
                          minHeight: "var(--touch-min)",
                        }}
                        className="w-full cursor-pointer space-y-1 p-[14px] text-left"
                      >
                        <p className="text-[0.9375rem] font-semibold leading-[1.375rem]">
                          {item.label}
                        </p>
                        <p
                          className="text-[0.875rem] leading-[1.25rem]"
                          style={{ color: "var(--slate)" }}
                        >
                          {item.quote}
                        </p>
                      </button>
                    );
                  })}
                </div>

                <div className="space-y-[10px]">
                  <Button variant="sky" onClick={handleInsertWingman}>
                    Insert selected reply
                  </Button>
                  <Button
                    variant="mist"
                    onClick={() => {
                      setOverlay("none");
                      router.push("/chats/coach");
                    }}
                  >
                    Open private AI Coach
                  </Button>
                </div>
              </>
            )}

            {/* PDF Page 32: Turn on Vanish Mode? */}
            {overlay === "vanish-confirm" && (
              <>
                <div className="space-y-2">
                  <h2 className="text-[1.5rem] font-semibold leading-[1.875rem]">
                    Turn on Vanish Mode?
                  </h2>
                  <p
                    className="text-[0.9375rem] leading-[1.5rem]"
                    style={{ color: "var(--slate)" }}
                  >
                    Viewed messages disappear after you both leave the chat or
                    when their timer expires. Screenshot alerts appear in the
                    thread.
                  </p>
                </div>

                <div className="space-y-[10px]">
                  <Button variant="sky" onClick={handleTurnOnVanish}>
                    Turn on Vanish Mode
                  </Button>
                  <Button variant="mist" onClick={() => setOverlay("none")}>
                    Cancel
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </AppShellV2>
  );
}

export function ChatsV2Screen() {
  return (
    <Suspense
      fallback={
        <div
          style={{ backgroundColor: "var(--paper)", color: "var(--slate)" }}
          className="flex min-h-screen items-center justify-center text-[0.9375rem]"
        >
          Loading conversations...
        </div>
      }
    >
      <ChatsV2Content />
    </Suspense>
  );
}
