"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeftRight,
  Check,
  ChevronRight,
  CreditCard,
  Gamepad2,
  MessageCircle,
  Sparkles,
  UserCheck,
  Users,
} from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { TwoTruthsLieGame } from "@/components/home/games/TwoTruthsLieGame";
import { TriviaGame } from "@/components/home/games/TriviaGame";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import { useBillingStatus } from "@/components/v2/SubscriptionLinkPill";
import {
  THIS_OR_THAT_QUESTIONS_V2,
  WOULD_YOU_RATHER_QUESTIONS_V2,
  addGameSummaryV2,
  readGameSummariesV2,
  readOutgoingGameInviteV2,
  writeOutgoingGameInviteV2,
  writePendingChatDraftV2,
  type GameRoundSummaryV2,
} from "@/lib/v2/date2V2State";
import { chatService, type ChatConversation } from "@/services/chat/chatService";
import { postMockGameResultToChat } from "@/services/chat/mockChatService";
import {
  gameService,
  type GameSessionState,
  type GameSocketConnection,
} from "@/services/games/gameService";

type IcebreakerGameKey =
  | "would_you_rather"
  | "this_or_that"
  | "two_truths_lie"
  | "compatibility_trivia";

type IcebreakerStage =
  | "hub"
  | "setup"
  | "invite_sent"
  | "incoming_invite"
  | "playing_wyr"
  | "waiting_turn"
  | "playing_service"
  | "scorecard"
  | "run_it_back";

interface GameCatalogOption {
  id: IcebreakerGameKey;
  title: string;
  subtitle: string;
  accentBg: string;
}

const GAME_OPTIONS: GameCatalogOption[] = [
  {
    id: "two_truths_lie",
    title: "2 Truths & a Lie",
    subtitle: "Spot the story that doesn’t add up.",
    accentBg: "bg-[var(--sage)]",
  },
  {
    id: "compatibility_trivia",
    title: "Compatibility Trivia",
    subtitle: "Guess each other’s answers.",
    accentBg: "bg-[var(--lime)]",
  },
  {
    id: "would_you_rather",
    title: "Would You Rather?",
    subtitle: "Make quick picks and compare.",
    accentBg: "bg-[var(--sage)]",
  },
  {
    id: "this_or_that",
    title: "This or That",
    subtitle: "Hidden picks revealed together.",
    accentBg: "bg-[var(--lime)]",
  },
];

export function IcebreakersViewV2() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedMode = searchParams.get("mode");
  const requestedConvId = searchParams.get("convId");

  const [stage, setStage] = useState<IcebreakerStage>(() =>
    requestedMode === "invite" ? "incoming_invite" : "hub"
  );
  const [selectedGame, setSelectedGame] =
    useState<IcebreakerGameKey>("would_you_rather");
  const [playMode, setPlayMode] = useState<"solo" | "match">("match");
  const [conversations, setConversations] = useState<ChatConversation[]>([]);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [conversationsError, setConversationsError] = useState<string | null>(
    null
  );
  const [selectedConvId, setSelectedConvId] = useState<string>(
    requestedConvId || "conv-maya"
  );
  const [summaries, setSummaries] = useState<GameRoundSummaryV2[]>([]);
  const [outgoingInvite, setOutgoingInvite] = useState<{
    partnerId: string;
    partnerName: string;
    gameTitle: string;
    sentAt: string;
  } | null>(null);

  // Would You Rather round state
  const [wyrIndex, setWyrIndex] = useState(0);
  const [wyrSelection, setWyrSelection] = useState<"A" | "B" | null>(null);
  const [wyrAnswers, setWyrAnswers] = useState<
    {
      question: string;
      yourPick: string;
      partnerPick: string;
      matched: boolean;
    }[]
  >([]);
  const [lastCompletedSummary, setLastCompletedSummary] =
    useState<GameRoundSummaryV2 | null>(null);
  const { summaryLabel } = useBillingStatus();

  // Realtime service session for 2 Truths & Trivia
  const [serviceSession, setServiceSession] = useState<GameSessionState | null>(
    null
  );
  const connectionRef = useRef<GameSocketConnection | null>(null);

  const loadIcebreakerData = (signal?: AbortSignal) => {
    setLoadingConversations(true);
    setConversationsError(null);
    chatService
      .getConversations(signal)
      .then((res) => {
        const list = res.conversations ?? [];
        setConversations(list);
        if (list.length > 0) {
          setSelectedConvId((prev) =>
            list.some((c) => c.id === prev) ? prev : list[0].id
          );
        }
      })
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setConversationsError("Could not load matches for game invites.");
      })
      .finally(() => {
        setLoadingConversations(false);
      });
  };

  useEffect(() => {
    const controller = new AbortController();
    loadIcebreakerData(controller.signal);

    setSummaries(readGameSummariesV2());
    setOutgoingInvite(readOutgoingGameInviteV2());

    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (requestedMode === "invite") {
      setStage("incoming_invite");
    }
  }, [requestedMode]);

  useEffect(() => {
    return () => {
      connectionRef.current?.close();
      connectionRef.current = null;
    };
  }, []);

  const activePartner = useMemo(() => {
    const conv = conversations.find((c) => c.id === selectedConvId);
    if (conv) {
      return {
        convId: conv.id,
        id: conv.participant.id,
        name: conv.participant.name,
        initial: conv.participant.name.slice(0, 1).toUpperCase(),
      };
    }
    return {
      convId: "conv-maya",
      id: "cand-3",
      name: "Maya",
      initial: "M",
    };
  }, [conversations, selectedConvId]);

  const activeGameMeta = useMemo(
    () =>
      GAME_OPTIONS.find((g) => g.id === selectedGame) ?? GAME_OPTIONS[2],
    [selectedGame]
  );

  const latestSummary = summaries[0] ?? null;

  const startWouldYouRatherSession = (
    mode: "solo" | "match",
    gameId: "would_you_rather" | "this_or_that" = "would_you_rather"
  ) => {
    setPlayMode(mode);
    setSelectedGame(gameId);
    setWyrIndex(0);
    setWyrSelection(null);
    setWyrAnswers([]);
    setStage("playing_wyr");
  };

  const startServiceGameSession = (
    gameId: "two_truths_lie" | "compatibility_trivia",
    mode: "solo" | "match"
  ) => {
    connectionRef.current?.close();
    connectionRef.current = null;
    setServiceSession(null);
    setPlayMode(mode);
    setStage("playing_service");

    const serviceGameId =
      gameId === "two_truths_lie" ? "two_truths_lie" : "trivia";

    const conn = gameService.connectGameSession(
      {
        gameId: serviceGameId,
        conversationId: activePartner.convId,
        partnerName: mode === "solo" ? "Solo Practice" : activePartner.name,
      },
      {
        onStatusChange: () => {
          // Status managed smoothly
        },
        onSessionUpdate: (nextState) => {
          setServiceSession(nextState);
          if (nextState.completed && nextState.finalResult) {
            const total = nextState.progress.total || 3;
            const score = Math.min(total, Math.max(1, nextState.score.me || 2));
            const record: GameRoundSummaryV2 = {
              id: `round-${Date.now()}`,
              gameId,
              gameTitle: activeGameMeta.title,
              partnerId: activePartner.id,
              partnerName:
                mode === "solo" ? "Solo Practice" : activePartner.name,
              mode,
              score,
              total,
              summaryText: nextState.finalResult.summary,
              items: [
                {
                  question: `${activeGameMeta.title} session`,
                  yourPick: `Score: ${nextState.score.me}`,
                  partnerPick:
                    mode === "solo"
                      ? "Solo round"
                      : `${activePartner.name}: ${nextState.score.partner}`,
                  matched: nextState.score.me >= nextState.score.partner,
                },
              ],
              completedAt: new Date().toISOString(),
            };
            addGameSummaryV2(record);
            setSummaries(readGameSummariesV2());
            setLastCompletedSummary(record);
          }
        },
      }
    );
    connectionRef.current = conn;
  };

  const handleLaunchFromSetup = () => {
    if (playMode === "match") {
      const invite = {
        partnerId: activePartner.id,
        partnerName: activePartner.name,
        gameTitle: activeGameMeta.title,
        sentAt: new Date().toISOString(),
      };
      writeOutgoingGameInviteV2(invite);
      setOutgoingInvite(invite);
      setStage("invite_sent");
      return;
    }

    if (selectedGame === "would_you_rather" || selectedGame === "this_or_that") {
      startWouldYouRatherSession("solo", selectedGame);
    } else {
      startServiceGameSession(selectedGame, "solo");
    }
  };

  const handlePartnerJoinedNow = () => {
    writeOutgoingGameInviteV2(null);
    setOutgoingInvite(null);
    if (selectedGame === "would_you_rather" || selectedGame === "this_or_that") {
      startWouldYouRatherSession("match", selectedGame);
    } else {
      startServiceGameSession(selectedGame, "match");
    }
  };

  const activeQuickPickDeck =
    selectedGame === "this_or_that"
      ? THIS_OR_THAT_QUESTIONS_V2
      : WOULD_YOU_RATHER_QUESTIONS_V2;
  const activeQuickPickLabel =
    selectedGame === "this_or_that" ? "THIS OR THAT" : "WOULD YOU RATHER?";

  const currentQuestion =
    activeQuickPickDeck[wyrIndex] ?? activeQuickPickDeck[0];

  const handleLockInWyrAnswer = () => {
    if (!wyrSelection) return;
    const chosenOption =
      wyrSelection === "A"
        ? currentQuestion.optionA
        : currentQuestion.optionB;
    const partnerOption =
      currentQuestion.partnerPick === "A"
        ? currentQuestion.optionA
        : currentQuestion.optionB;

    const entry = {
      question: currentQuestion.prompt,
      yourPick: chosenOption.title,
      partnerPick: partnerOption.title,
      matched: wyrSelection === currentQuestion.partnerPick,
    };

    const updatedAnswers = [...wyrAnswers, entry];
    setWyrAnswers(updatedAnswers);
    setStage("waiting_turn");
  };

  const advanceWyrRound = (
    answersList: {
      question: string;
      yourPick: string;
      partnerPick: string;
      matched: boolean;
    }[]
  ) => {
    const nextIdx = wyrIndex + 1;
    if (nextIdx < activeQuickPickDeck.length) {
      setWyrIndex(nextIdx);
      setWyrSelection(null);
      setStage("playing_wyr");
      return;
    }

    const total = answersList.length;
    const score = answersList.filter((a) => a.matched).length;
    const partnerLabel =
      playMode === "solo" ? "Solo mode" : activePartner.name;
    const summaryText =
      playMode === "solo"
        ? `You completed ${total} quick picks.`
        : `You agreed on ${score} of ${total} answers.`;

    const record: GameRoundSummaryV2 = {
      id: `round-${Date.now()}`,
      gameId: selectedGame === "this_or_that" ? "this_or_that" : "would_you_rather",
      gameTitle:
        selectedGame === "this_or_that" ? "This or That" : "Would You Rather?",
      partnerId: activePartner.id,
      partnerName: partnerLabel,
      mode: playMode,
      score,
      total,
      summaryText,
      items: answersList,
      completedAt: new Date().toISOString(),
    };

    addGameSummaryV2(record);
    setSummaries(readGameSummariesV2());
    setLastCompletedSummary(record);

    if (playMode === "match") {
      const resolvedTitle =
        selectedGame === "this_or_that" ? "This or That" : "Would You Rather?";
      postMockGameResultToChat(activePartner.convId, {
        gameId: "compatibility_quiz",
        gameName: resolvedTitle,
        scoreLabel: `${score} of ${total} in sync`,
        summary: `${score} out of ${total}. In sync with ${activePartner.name}.`,
      });
    }

    setStage("scorecard");
  };

  const handleSendThisOrThatOpening = (entry: {
    question: string;
    yourPick: string;
    partnerPick: string;
    matched: boolean;
  }) => {
    const opener = entry.matched
      ? `We both picked ${entry.yourPick} on "${entry.question}"! Sounds like we already agree.`
      : `Opposites attract on "${entry.question}" — I picked ${entry.yourPick} while you picked ${entry.partnerPick}. Ready to debate?`;
    writePendingChatDraftV2({
      conversationId: activePartner.convId,
      text: opener,
    });
    router.push(`/chats?id=${encodeURIComponent(activePartner.convId)}`);
  };

  // Page 39: Invite Sent
  if (stage === "invite_sent") {
    const partnerName = outgoingInvite?.partnerName ?? activePartner.name;
    const partnerInit = partnerName.slice(0, 1).toUpperCase();
    return (
      <OnboardingGuard requiredStage="completed">
        <AppShellV2
          activeNav="icebreakers"
          eyebrow={activeGameMeta.title.toUpperCase()}
          title="Invite sent"
          subtitle={`${partnerName} can accept the invite from your chat.`}
          onBack={() => setStage("setup")}
        >
          <div className="mx-auto max-w-lg space-y-6">
            <div className="rounded-[24px] border border-[var(--line)] bg-[var(--d2-card)] p-6">
              <div className="flex items-center gap-4">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--magenta-soft)] text-lg font-semibold text-[var(--ink)]">
                  {partnerInit}
                </div>
                <div>
                  <p className="text-base font-semibold text-[var(--ink)]">
                    Waiting for {partnerName}
                  </p>
                  <p className="mt-1 text-sm text-[var(--muted)]">
                    You can leave this screen while you wait.
                  </p>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={handlePartnerJoinedNow}
                className="flex min-h-[48px] w-full items-center justify-center rounded-[12px] bg-[var(--lime)] px-6 text-sm font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--lime-hover)]"
              >
                {partnerName} accepted · Start Round 1
              </button>

              <Link
                href={`/chats?id=${encodeURIComponent(activePartner.convId)}`}
                className="v2-btn-primary w-full"
              >
                Open chat
              </Link>

              <button
                type="button"
                onClick={() => {
                  writeOutgoingGameInviteV2(null);
                  setOutgoingInvite(null);
                  setStage("setup");
                }}
                className="v2-btn-secondary w-full"
              >
                Cancel invite
              </button>
            </div>
          </div>
        </AppShellV2>
      </OnboardingGuard>
    );
  }

  // Page 55: Incoming Game Invite ("Maya’s game invite")
  if (stage === "incoming_invite") {
    return (
      <OnboardingGuard requiredStage="completed">
        <AppShellV2
          activeNav="icebreakers"
          eyebrow="ICEBREAKERS"
          title={`${activePartner.name}’s game invite`}
          subtitle="Five quick questions to see where you agree."
          onBack={() => setStage("hub")}
        >
          <div className="mx-auto max-w-lg space-y-6">
            <div className="rounded-[24px] border border-[var(--ink)] bg-[var(--lime)] p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--ink)]">
                    INVITED BY {activePartner.name.toUpperCase()}
                  </p>
                  <h2 className="mt-2 text-2xl font-semibold text-[var(--ink)]">
                    Would You Rather?
                  </h2>
                  <p className="mt-1.5 text-sm text-[var(--ink)]">
                    Play together in the same session.
                  </p>
                </div>
                <Gamepad2 className="h-6 w-6 shrink-0 text-[var(--ink)]" />
              </div>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => startWouldYouRatherSession("match")}
                className="flex min-h-[48px] w-full items-center justify-center rounded-[12px] bg-[var(--lime)] px-6 text-sm font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--lime-hover)]"
              >
                Accept invite
              </button>
              <button
                type="button"
                onClick={() => setStage("hub")}
                className="v2-btn-secondary w-full"
              >
                Decline
              </button>
            </div>
          </div>
        </AppShellV2>
      </OnboardingGuard>
    );
  }

  // Page 25: Active Question Round (Would You Rather? / This or That)
  if (stage === "playing_wyr") {
    const progressText = `${activeQuickPickLabel} · ${wyrIndex + 1} OF ${activeQuickPickDeck.length}`;
    return (
      <OnboardingGuard requiredStage="completed">
        <AppShellV2
          activeNav="icebreakers"
          eyebrow={progressText}
          title={currentQuestion.prompt}
          subtitle={
            playMode === "match"
              ? `${activePartner.name} has answered. It’s your turn.`
              : "Pick what feels right."
          }
          onBack={() => setStage("setup")}
        >
          <div className="mx-auto max-w-lg space-y-5">
            <div className="space-y-3">
              {[currentQuestion.optionA, currentQuestion.optionB].map((opt) => {
                const selected = wyrSelection === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setWyrSelection(opt.id)}
                    className={`flex min-h-[84px] w-full items-center justify-between gap-4 rounded-[16px] border p-5 text-left transition-all ${
                      selected
                        ? "border-[var(--ink)] bg-[var(--lime-soft)]"
                        : "border-[var(--line)] bg-[var(--sage)] hover:border-[var(--ink)]/30"
                    }`}
                  >
                    <div>
                      <p className="text-base font-semibold text-[var(--ink)]">
                        {opt.title}
                      </p>
                      <p className="mt-0.5 text-sm text-[var(--muted)]">
                        {opt.subtitle}
                      </p>
                    </div>
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
                        selected
                          ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                          : "border-[var(--line)] bg-[var(--d2-card)]"
                      }`}
                    >
                      {selected && <Check className="h-3.5 w-3.5" />}
                    </span>
                  </button>
                );
              })}
            </div>

            {playMode === "match" && (
              <div className="rounded-[16px] bg-[var(--sage)] p-4">
                <p className="text-sm font-semibold text-[var(--ink)]">
                  Answers reveal together
                </p>
                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  You’ll see {activePartner.name}’s pick after you submit.
                </p>
              </div>
            )}

            <button
              type="button"
              disabled={!wyrSelection}
              onClick={handleLockInWyrAnswer}
              className="flex min-h-[48px] w-full items-center justify-center rounded-[12px] bg-[var(--lime)] px-6 text-sm font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--lime-hover)] disabled:cursor-not-allowed disabled:bg-[var(--sage)] disabled:text-[var(--muted)]"
            >
              Lock in answer
            </button>
          </div>
        </AppShellV2>
      </OnboardingGuard>
    );
  }

  // Page 56: Turn-Based Waiting / Reveal Screen ("Over to Maya." / Community consensus)
  if (stage === "waiting_turn") {
    const latestEntry = wyrAnswers[wyrAnswers.length - 1];
    const progressText = `${activeQuickPickLabel} · ${wyrIndex + 1} OF ${activeQuickPickDeck.length}`;
    const isLast = wyrIndex + 1 >= activeQuickPickDeck.length;
    const communitySplits = [58, 64, 47, 52, 61] as const;
    const percentA = communitySplits[wyrIndex % communitySplits.length];
    const percentB = 100 - percentA;

    return (
      <OnboardingGuard requiredStage="completed">
        <AppShellV2
          activeNav="icebreakers"
          eyebrow={progressText}
          title={
            playMode === "match"
              ? `Over to ${activePartner.name}.`
              : "Pick locked in."
          }
          subtitle="Your answer is locked in."
          onBack={() => setStage("hub")}
        >
          <div className="mx-auto max-w-lg space-y-5">
            <div className="rounded-[24px] border border-[var(--ink)] bg-[var(--lime-soft)] p-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--blue)]">
                YOUR PICK
              </p>
              <p className="mt-2 text-xl font-semibold text-[var(--ink)]">
                {latestEntry?.yourPick}
              </p>
              {playMode === "match" && (
                <p className="mt-2 text-sm text-[var(--muted)]">
                  Compare choices with {activePartner.name} below.
                </p>
              )}
            </div>

            {selectedGame === "would_you_rather" && currentQuestion && (
              <div className="space-y-2.5 rounded-[16px] border border-[var(--line)] bg-[var(--d2-card)] p-4">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
                  COMMUNITY CONSENSUS (DEMO)
                </p>
                <div className="space-y-2 text-xs">
                  <div>
                    <div className="flex justify-between font-semibold text-[var(--ink)]">
                      <span>{currentQuestion.optionA.title}</span>
                      <span className="tabular-nums">{percentA}%</span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--sage)]">
                      <div
                        className="h-full rounded-full bg-[var(--blue)]"
                        style={{ width: `${percentA}%` }}
                      />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between font-semibold text-[var(--ink)]">
                      <span>{currentQuestion.optionB.title}</span>
                      <span className="tabular-nums">{percentB}%</span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-[var(--sage)]">
                      <div
                        className="h-full rounded-full bg-[var(--lime)]"
                        style={{ width: `${percentB}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}

            {playMode === "match" && latestEntry && (
              <div className="rounded-[16px] border border-[var(--line)] bg-[var(--d2-card)] p-4">
                <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
                  THEY ANSWERED
                </p>
                <p className="mt-1 text-sm text-[var(--ink)]">
                  {activePartner.name} picked{" "}
                  <span className="font-semibold">
                    {latestEntry.partnerPick}
                  </span>{" "}
                  —{" "}
                  {latestEntry.matched
                    ? "you two agreed!"
                    : "fun contrast to talk about."}
                </p>
              </div>
            )}

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => advanceWyrRound(wyrAnswers)}
                className="flex min-h-[48px] w-full items-center justify-center rounded-[12px] bg-[var(--lime)] px-6 text-sm font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--lime-hover)]"
              >
                {isLast ? "View final scorecard" : "Next question"}
              </button>

              {selectedGame === "this_or_that" &&
                playMode === "match" &&
                latestEntry && (
                  <button
                    type="button"
                    onClick={() => handleSendThisOrThatOpening(latestEntry)}
                    className="v2-btn-secondary w-full"
                  >
                    See your opening in chat
                  </button>
                )}

              <Link
                href={`/chats?id=${encodeURIComponent(activePartner.convId)}`}
                className="v2-btn-secondary w-full"
              >
                Back to chat
              </Link>
            </div>
          </div>
        </AppShellV2>
      </OnboardingGuard>
    );
  }

  // Playable 2 Truths & a Lie / Compatibility Trivia Wrapper
  if (stage === "playing_service") {
    return (
      <OnboardingGuard requiredStage="completed">
        <AppShellV2
          activeNav="icebreakers"
          eyebrow={activeGameMeta.title.toUpperCase()}
          title={activeGameMeta.title}
          subtitle={
            playMode === "solo"
              ? "Solo practice round"
              : `Playing with ${activePartner.name}`
          }
          onBack={() => {
            connectionRef.current?.close();
            setStage("setup");
          }}
        >
          <div className="mx-auto max-w-2xl space-y-6">
            {!serviceSession ? (
              <div className="rounded-[24px] border border-[var(--line)] bg-[var(--d2-card)] p-8 text-center">
                <p className="text-sm font-semibold text-[var(--muted)]">
                  Connecting your {activeGameMeta.title} session...
                </p>
              </div>
            ) : serviceSession.completed && serviceSession.finalResult ? (
              <div className="space-y-5">
                <div className="rounded-[24px] border border-[var(--ink)] bg-[var(--lime)] p-6">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--blue)]">
                    GAME COMPLETE
                  </p>
                  <h2 className="mt-1.5 text-2xl font-semibold text-[var(--ink)]">
                    {serviceSession.finalResult.scoreLabel}
                  </h2>
                  <p className="mt-1 text-sm text-[var(--muted)]">
                    {serviceSession.finalResult.summary}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <Link
                    href={`/chats?id=${encodeURIComponent(
                      activePartner.convId
                    )}`}
                    className="v2-btn-primary w-full"
                  >
                    Open scorecard in chat
                  </Link>
                  <button
                    type="button"
                    onClick={() => setStage("run_it_back")}
                    className="v2-btn-secondary w-full"
                  >
                    Play again
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-[24px] border border-[var(--line)] bg-[var(--d2-card)] p-6">
                {selectedGame === "two_truths_lie" ? (
                  <TwoTruthsLieGame
                    session={serviceSession}
                    onSubmitRound={(statements, lieIndex) =>
                      connectionRef.current?.submitTwoTruthsRound(
                        statements,
                        lieIndex
                      )
                    }
                    onSubmitGuess={(idx) =>
                      connectionRef.current?.submitTwoTruthsGuess(idx)
                    }
                    onNextStep={() => connectionRef.current?.requestNextStep()}
                  />
                ) : (
                  <TriviaGame
                    session={serviceSession}
                    onSubmitAnswer={(qId, optId) =>
                      connectionRef.current?.submitTriviaAnswer(qId, optId)
                    }
                  />
                )}
              </div>
            )}
          </div>
        </AppShellV2>
      </OnboardingGuard>
    );
  }

  // Page 26: Game Complete Scorecard
  if (stage === "scorecard" && lastCompletedSummary) {
    const { score, total, items } = lastCompletedSummary;
    return (
      <OnboardingGuard requiredStage="completed">
        <AppShellV2
          activeNav="icebreakers"
          eyebrow="GAME COMPLETE"
          title={
            playMode === "match"
              ? `${score} out of ${total}. In sync.`
              : `Completed ${total} of ${total}.`
          }
          subtitle={
            playMode === "match"
              ? `You and ${activePartner.name} agreed on ${score} answers.`
              : "Your answers are saved. Ready to invite a match next?"
          }
          onBack={() => setStage("hub")}
        >
          <div className="mx-auto max-w-lg space-y-5">
            <div className="flex flex-col items-center gap-4 rounded-[24px] border border-[var(--lime-soft)] bg-[var(--lime-soft)] p-6 text-center">
              <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-[var(--blue)] bg-[var(--d2-card)] text-2xl font-bold text-[var(--blue)] shadow-sm">
                {score}/{total}
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--blue)]">
                  {lastCompletedSummary.gameTitle.toUpperCase()}
                </p>
                <p className="mt-1 text-xl font-semibold text-[var(--ink)]">
                  {score} of {total} matched
                </p>
                <p className="mt-0.5 text-sm text-[var(--muted)]">
                  Great opener waiting in your chat thread.
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              {items.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-3 rounded-[16px] border border-[var(--line)] bg-[var(--d2-card)] p-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-[var(--ink)]">
                      {item.question}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--muted)]">
                      You: {item.yourPick}
                      {playMode === "match"
                        ? ` · ${activePartner.name}: ${item.partnerPick}`
                        : ""}
                    </p>
                  </div>
                  <span
                    className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-xs font-bold ${
                      item.matched
                        ? "bg-[var(--lime)] text-[var(--ink)]"
                        : "bg-[var(--sage)] text-[var(--muted)]"
                    }`}
                  >
                    {item.matched ? (
                      <Check className="h-4 w-4" />
                    ) : (
                      <ArrowLeftRight className="h-4 w-4" />
                    )}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-3">
              <Link
                href={`/chats?id=${encodeURIComponent(activePartner.convId)}`}
                className="flex min-h-[48px] w-full items-center justify-center rounded-[12px] bg-[var(--lime)] px-6 text-sm font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--lime-hover)]"
              >
                Open scorecard in chat
              </Link>
              <button
                type="button"
                onClick={() => setStage("run_it_back")}
                className="v2-btn-secondary w-full"
              >
                Play again
              </button>
            </div>
          </div>
        </AppShellV2>
      </OnboardingGuard>
    );
  }

  // Page 58: Run It Back?
  if (stage === "run_it_back") {
    const score = lastCompletedSummary?.score ?? latestSummary?.score ?? 4;
    const total = lastCompletedSummary?.total ?? latestSummary?.total ?? 5;
    return (
      <OnboardingGuard requiredStage="completed">
        <AppShellV2
          activeNav="icebreakers"
          eyebrow="ICEBREAKERS"
          title="Run it back?"
          subtitle={`Send a new round to ${activePartner.name}.`}
          onBack={() => setStage("hub")}
        >
          <div className="mx-auto max-w-lg space-y-6">
            <div className="rounded-[18px] bg-[var(--lime)] p-6">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--ink)]/70">
                    LAST SCORE · {score} OF {total}
                  </p>
                  <h2 className="mt-2 text-2xl font-bold tracking-[-0.02em] text-[var(--ink)]">
                    New questions.
                  </h2>
                  <p className="mt-1 text-sm text-[var(--ink)]/80">
                    Try another round of {activeGameMeta.title}?
                  </p>
                </div>
                <Sparkles className="h-5 w-5 shrink-0 text-[var(--ink)]" />
              </div>
            </div>

            <div className="space-y-3">
              <button
                type="button"
                onClick={() => {
                  setPlayMode("match");
                  handlePartnerJoinedNow();
                }}
                className="flex min-h-[48px] w-full items-center justify-center rounded-[12px] bg-[var(--lime)] px-6 text-sm font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--lime-hover)]"
              >
                Invite {activePartner.name} again
              </button>
              <button
                type="button"
                onClick={() => setStage("hub")}
                className="v2-btn-secondary w-full"
              >
                Choose another game
              </button>
            </div>
          </div>
        </AppShellV2>
      </OnboardingGuard>
    );
  }

  // Page 24: Game Setup
  if (stage === "setup") {
    return (
      <OnboardingGuard requiredStage="completed">
        <AppShellV2
          activeNav="icebreakers"
          eyebrow="GAME SETUP"
          title={activeGameMeta.title}
          subtitle="Five quick questions. Pick what feels right."
          onBack={() => setStage("hub")}
        >
          <div className="mx-auto max-w-lg space-y-6">
            {/* Mode Toggle: Play solo vs Play with a match */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => setPlayMode("solo")}
                className={`flex min-h-[84px] flex-col justify-between rounded-[16px] border p-4 text-left transition-all ${
                  playMode === "solo"
                    ? "border-[var(--ink)] bg-[var(--lime-soft)]"
                    : "border-[var(--line)] bg-[var(--sage)] hover:border-[var(--ink)]/30"
                }`}
              >
                <UserCheck className="h-5 w-5 text-[var(--ink)]" />
                <div>
                  <p className="text-sm font-semibold text-[var(--ink)]">
                    Play solo
                  </p>
                  <p className="text-xs text-[var(--muted)]">
                    Try a warm-up round first
                  </p>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setPlayMode("match")}
                className={`flex min-h-[84px] flex-col justify-between rounded-[16px] border p-4 text-left transition-all ${
                  playMode === "match"
                    ? "border-[var(--ink)] bg-[var(--lime-soft)]"
                    : "border-[var(--line)] bg-[var(--sage)] hover:border-[var(--ink)]/30"
                }`}
              >
                <Users className="h-5 w-5 text-[var(--ink)]" />
                <div>
                  <p className="text-sm font-semibold text-[var(--ink)]">
                    Play with a match
                  </p>
                  <p className="text-xs text-[var(--muted)]">
                    Compare picks together
                  </p>
                </div>
              </button>
            </div>

            {playMode === "match" && (
              <div className="space-y-2.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
                  CHOOSE A MATCH
                </p>
                {(conversations.length > 0
                  ? conversations
                  : [
                      {
                        id: "conv-maya",
                        participant: {
                          id: "cand-3",
                          name: "Maya",
                          age: 25,
                          location: "Indiranagar",
                        },
                      } as ChatConversation,
                    ]
                ).map((conv) => {
                  const selected = conv.id === activePartner.convId;
                  const init = conv.participant.name.slice(0, 1).toUpperCase();
                  return (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() => setSelectedConvId(conv.id)}
                      className={`flex min-h-[68px] w-full items-center justify-between rounded-[16px] border px-4 py-3 text-left transition-all ${
                        selected
                          ? "border-[var(--ink)] bg-[var(--sage)]"
                          : "border-[var(--line)] bg-[var(--d2-card)] hover:bg-[var(--sage)]"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[var(--magenta-soft)] text-sm font-semibold text-[var(--ink)]">
                          {init}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-[var(--ink)]">
                            {conv.participant.name}
                          </p>
                          <p className="text-xs text-[var(--muted)]">Online now</p>
                        </div>
                      </div>
                      {selected && (
                        <Check className="h-5 w-5 text-[var(--blue)]" />
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            <button
              type="button"
              onClick={handleLaunchFromSetup}
              className="flex min-h-[48px] w-full items-center justify-center rounded-[12px] bg-[var(--lime)] px-6 text-sm font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--lime-hover)]"
            >
              {playMode === "match" ? "Send game invite" : "Start solo game"}
            </button>
          </div>
        </AppShellV2>
      </OnboardingGuard>
    );
  }

  // Pages 7 & 23: Icebreakers Hub
  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="icebreakers"
        topBarTitle="Icebreakers"
        eyebrow="MAKE THE FIRST MOVE"
        title="Icebreakers"
        subtitle="A good question makes it easier to start a conversation."
      >
        <div className="space-y-5">
          {conversationsError && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-danger-soft)] px-4 py-3 text-xs font-semibold text-[var(--d2-danger)]">
              <span>{conversationsError}</span>
              <button
                type="button"
                onClick={() => loadIcebreakerData()}
                className="underline"
              >
                Retry
              </button>
            </div>
          )}

          {/* Featured Pale Lime Banner */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] p-5 sm:p-6">
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--d2-lime)] text-[var(--d2-ink-on-lime)]">
                <Sparkles className="h-5 w-5" />
              </div>
              <div className="min-w-0">
                <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--d2-pale-lime-muted)]">
                  THE ICEBREAKER · INVITED BY {activePartner.name.toUpperCase()}
                </p>
                <p className="mt-0.5 text-base font-bold text-[var(--d2-pale-lime-ink)] sm:text-lg">
                  {activePartner.name} sent a Would You Rather? invite
                </p>
                <p className="mt-0.5 text-xs text-[var(--d2-pale-lime-muted)]">
                  Five quick questions to see where you agree.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setStage("incoming_invite")}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-[12px] bg-[var(--d2-lime)] px-4 text-xs font-bold text-[var(--d2-ink-on-lime)] transition-colors hover:bg-[var(--d2-lime-hover)]"
            >
              <span>Open {activePartner.name}&apos;s invite</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {loadingConversations ? (
            <div className="rounded-[18px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-8 text-center text-sm font-semibold text-[var(--d2-muted)]">
              Loading icebreaker games...
            </div>
          ) : (
            /* All 4 Interactive Icebreaker Games */
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-[repeat(auto-fill,minmax(240px,1fr))]">
              {GAME_OPTIONS.map((game) => {
                const selected = selectedGame === game.id;
                return (
                  <div
                    key={game.id}
                    className={`flex min-w-0 flex-col justify-between gap-4 rounded-[18px] border p-5 transition-colors ${
                      selected
                        ? "border-[var(--d2-ink)] bg-[var(--d2-pale-lime)]"
                        : "border-[var(--d2-hairline)] bg-[var(--d2-card)]"
                    }`}
                  >
                    <div>
                      <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--d2-muted)]">
                        INTERACTIVE GAME
                      </p>
                      <h2 className="mt-1.5 text-base font-bold text-[var(--d2-ink)]">
                        {game.title}
                      </h2>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--d2-muted)]">
                        {game.subtitle}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedGame(game.id);
                        setStage("setup");
                      }}
                      className={`inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-[10px] px-3 text-xs font-semibold transition-colors ${
                        selected
                          ? "bg-[var(--d2-lime)] font-bold text-[var(--d2-ink-on-lime)] hover:bg-[var(--d2-lime-hover)]"
                          : "border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] text-[var(--d2-ink)] hover:bg-[var(--d2-lime)] hover:text-[var(--d2-ink-on-lime)]"
                      }`}
                    >
                      <span>Play {game.title}</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>
          )}

          {/* Last Played Summary Card */}
          {latestSummary && (
            <div className="flex flex-col gap-3 rounded-[18px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] p-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--d2-blue)]">
                  LAST PLAYED WITH {latestSummary.partnerName.toUpperCase()}
                </p>
                <p className="mt-1 text-sm font-semibold text-[var(--d2-pale-lime-ink)]">
                  {latestSummary.summaryText}
                </p>
              </div>
              <Link
                href={`/chats?id=${encodeURIComponent(activePartner.convId)}`}
                className="v2-btn-secondary shrink-0"
              >
                <MessageCircle className="h-4 w-4" />
                <span>Open in chat</span>
              </Link>
            </div>
          )}

          {/* Subscription & Billing + Primary Start CTA */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Link
              href="/plans"
              className="flex min-h-[56px] items-center justify-between gap-3 rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-4 py-3 text-xs font-semibold text-[var(--d2-ink)] transition-colors hover:bg-[var(--d2-muted-fill)]"
            >
              <div>
                <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--d2-blue)]">
                  SUBSCRIPTION &amp; BILLING
                </p>
                <p className="mt-0.5 text-sm font-semibold text-[var(--d2-ink)]">
                  {summaryLabel}
                </p>
              </div>
              <CreditCard className="h-5 w-5 shrink-0 text-[var(--d2-blue)]" />
            </Link>

            <button
              type="button"
              onClick={() => setStage("setup")}
              className="v2-btn-primary w-full"
            >
              Start a game
            </button>
          </div>
        </div>
      </AppShellV2>
    </OnboardingGuard>
  );
}
