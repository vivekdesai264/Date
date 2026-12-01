"use client";

import React, { useState } from "react";
import {
  DARE_PROMPTS,
  DATE_SPINNER_IDEAS,
  LOVE_LANGUAGE_QUESTIONS,
  MOST_LIKELY_PROMPTS,
  TRUTH_PROMPTS,
  WOULD_YOU_RATHER_PROMPTS,
  type CoupleGameId,
  type DateMood,
} from "@/lib/games/miniGamesCatalog";

interface CoupleMiniGamesProps {
  gameId: CoupleGameId;
  matchName: string;
  onShareToChat: (gameName: string, summary: string) => void;
  onBack: () => void;
}

export function CoupleMiniGames({
  gameId,
  matchName,
  onShareToChat,
  onBack,
}: CoupleMiniGamesProps) {
  // Truth or Dare state
  const [todType, setTodType] = useState<"truth" | "dare">("truth");
  const [todIndex, setTodIndex] = useState(0);
  const [todCompleted, setTodCompleted] = useState(false);

  // Most Likely To state
  const [mlIndex, setMlIndex] = useState(0);
  const [mlPicks, setMlPicks] = useState<Record<string, "me" | "match">>({});

  // Would You Rather state
  const [wyrIndex, setWyrIndex] = useState(0);
  const [wyrPicks, setWyrPicks] = useState<Record<string, "A" | "B">>({});

  // Love Language state
  const [llIndex, setLlIndex] = useState(0);
  const [llAnswers, setLlAnswers] = useState<Record<string, string>>({});

  // Date Night Spinner state
  const [mood, setMood] = useState<DateMood>("Romantic");
  const [ideaIndex, setIdeaIndex] = useState(0);

  if (gameId === "truth_or_dare") {
    const list = todType === "truth" ? TRUTH_PROMPTS : DARE_PROMPTS;
    const promptText = list[todIndex % list.length];

    return (
      <div className="space-y-5 font-helvetica">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-date2-deepIndigo">
              Playing with {matchName}
            </p>
            <h3 className="text-xl font-bold text-date2-ink">Truth or Dare</h3>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="rounded-xl border border-date2-border bg-date2-surface px-3 py-1.5 text-xs font-bold text-date2-ink hover:bg-date2-lavenderMist"
          >
            ← All Games
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setTodType("truth");
              setTodIndex((prev) => (prev + 1) % TRUTH_PROMPTS.length);
              setTodCompleted(false);
            }}
            className={`min-h-[44px] flex-1 rounded-xl px-4 text-sm font-bold transition-colors ${
              todType === "truth"
                ? "bg-[#1E2246] text-white"
                : "border border-[#E5E4DF] bg-[#F5F4F0] text-[#18191B]"
            }`}
          >
            Truth
          </button>
          <button
            type="button"
            onClick={() => {
              setTodType("dare");
              setTodIndex((prev) => (prev + 1) % DARE_PROMPTS.length);
              setTodCompleted(false);
            }}
            className={`min-h-[44px] flex-1 rounded-xl px-4 text-sm font-bold transition-colors ${
              todType === "dare"
                ? "bg-[#1E2246] text-white"
                : "border border-[#E5E4DF] bg-[#F5F4F0] text-[#18191B]"
            }`}
          >
            Dare
          </button>
          <button
            type="button"
            onClick={() => {
              const nextType = Math.random() > 0.5 ? "truth" : "dare";
              setTodType(nextType);
              setTodIndex((prev) => prev + 1);
              setTodCompleted(false);
            }}
            className="min-h-[44px] rounded-xl border border-[#E5E4DF] bg-[#E5F0F8] px-4 text-xs font-bold text-[#18191B] hover:bg-[#CFE5F7]"
          >
            Random Spin
          </button>
        </div>

        <div className="rounded-2xl border border-[#E5E4DF] bg-[#F8F9FC] p-5">
          <span className="inline-block rounded-full bg-[#CFE5F7] px-3 py-1 text-[11px] font-bold uppercase text-[#18191B]">
            {todType}
          </span>
          <p className="mt-3 text-base font-bold leading-relaxed text-[#18191B]">
            {promptText}
          </p>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={() => setTodCompleted(true)}
            className="min-h-[44px] flex-1 rounded-xl border border-[#E5E4DF] bg-white px-4 text-sm font-bold text-[#18191B] hover:bg-[#F5F4F0]"
          >
            {todCompleted ? "Marked Answered ✓" : "Mark Completed"}
          </button>
          <button
            type="button"
            onClick={() =>
              onShareToChat(
                "Truth or Dare",
                `${todType.toUpperCase()}: "${promptText}" (${todCompleted ? "Completed!" : "Your turn!"})`
              )
            }
            className="min-h-[44px] flex-1 rounded-xl bg-[#1E2246] px-4 text-sm font-bold text-white hover:bg-[#151833]"
          >
            Post Turn to Chat
          </button>
        </div>
      </div>
    );
  }

  if (gameId === "most_likely_to") {
    const item = MOST_LIKELY_PROMPTS[mlIndex];
    const myPick = mlPicks[item.id];
    const matched = myPick && myPick === item.partnerPick;
    const totalMatches = MOST_LIKELY_PROMPTS.filter(
      (p) => mlPicks[p.id] && mlPicks[p.id] === p.partnerPick
    ).length;

    return (
      <div className="space-y-5 font-helvetica">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-date2-deepIndigo">
              Question {mlIndex + 1} of {MOST_LIKELY_PROMPTS.length}
            </p>
            <h3 className="text-xl font-bold text-date2-ink">Most Likely To</h3>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="rounded-xl border border-date2-border bg-date2-surface px-3 py-1.5 text-xs font-bold text-date2-ink hover:bg-date2-lavenderMist"
          >
            ← All Games
          </button>
        </div>

        <div className="rounded-2xl border border-[#E5E4DF] bg-[#F8F9FC] p-5">
          <p className="text-base font-bold text-[#18191B]">{item.prompt}</p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setMlPicks((prev) => ({ ...prev, [item.id]: "me" }))}
            className={`min-h-[48px] rounded-2xl border p-4 text-sm font-bold transition-colors ${
              myPick === "me"
                ? "border-[#1E2246] bg-[#1E2246] text-white"
                : "border-[#E5E4DF] bg-white text-[#18191B] hover:bg-[#F5F4F0]"
            }`}
          >
            Definitely Me
          </button>
          <button
            type="button"
            onClick={() =>
              setMlPicks((prev) => ({ ...prev, [item.id]: "match" }))
            }
            className={`min-h-[48px] rounded-2xl border p-4 text-sm font-bold transition-colors ${
              myPick === "match"
                ? "border-[#1E2246] bg-[#1E2246] text-white"
                : "border-[#E5E4DF] bg-white text-[#18191B] hover:bg-[#F5F4F0]"
            }`}
          >
            {matchName}
          </button>
        </div>

        {myPick && (
          <div className="rounded-2xl border border-[#E5E4DF] bg-[#E5F0F8] px-4 py-3 text-xs font-bold text-[#18191B]">
            {matched
              ? `Exact match! Both you and ${matchName} agreed on this one.`
              : `Plot twist! ${matchName} picked ${
                  item.partnerPick === "me" ? "You" : matchName
                }.`}
          </div>
        )}

        <div className="flex flex-col gap-2.5 sm:flex-row">
          {mlIndex < MOST_LIKELY_PROMPTS.length - 1 ? (
            <button
              type="button"
              disabled={!myPick}
              onClick={() => setMlIndex((prev) => prev + 1)}
              className="min-h-[44px] flex-1 rounded-xl bg-[#1E2246] px-4 text-sm font-bold text-white hover:bg-[#151833] disabled:opacity-50"
            >
              Next Prompt →
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                onShareToChat(
                  "Most Likely To",
                  `Matched on ${totalMatches}/${MOST_LIKELY_PROMPTS.length} "Most Likely To" prompts with ${matchName}!`
                )
              }
              className="min-h-[44px] flex-1 rounded-xl bg-[#1E2246] px-4 text-sm font-bold text-white hover:bg-[#151833]"
            >
              Share Result to Chat
            </button>
          )}
        </div>
      </div>
    );
  }

  if (gameId === "would_you_rather") {
    const item = WOULD_YOU_RATHER_PROMPTS[wyrIndex];
    const myPick = wyrPicks[item.id];
    const matched = myPick && myPick === item.partnerChoice;
    const totalMatches = WOULD_YOU_RATHER_PROMPTS.filter(
      (p) => wyrPicks[p.id] && wyrPicks[p.id] === p.partnerChoice
    ).length;

    return (
      <div className="space-y-5 font-helvetica">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-date2-deepIndigo">
              Round {wyrIndex + 1} of {WOULD_YOU_RATHER_PROMPTS.length}
            </p>
            <h3 className="text-xl font-bold text-date2-ink">
              Would You Rather (Couple)
            </h3>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="rounded-xl border border-date2-border bg-date2-surface px-3 py-1.5 text-xs font-bold text-date2-ink hover:bg-date2-lavenderMist"
          >
            ← All Games
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => setWyrPicks((prev) => ({ ...prev, [item.id]: "A" }))}
            className={`min-h-[72px] rounded-2xl border p-4 text-left text-sm font-bold transition-colors ${
              myPick === "A"
                ? "border-[#1E2246] bg-[#1E2246] text-white"
                : "border-[#E5E4DF] bg-white text-[#18191B] hover:bg-[#F5F4F0]"
            }`}
          >
            {item.optionA}
          </button>
          <button
            type="button"
            onClick={() => setWyrPicks((prev) => ({ ...prev, [item.id]: "B" }))}
            className={`min-h-[72px] rounded-2xl border p-4 text-left text-sm font-bold transition-colors ${
              myPick === "B"
                ? "border-[#1E2246] bg-[#1E2246] text-white"
                : "border-[#E5E4DF] bg-white text-[#18191B] hover:bg-[#F5F4F0]"
            }`}
          >
            {item.optionB}
          </button>
        </div>

        {myPick && (
          <div className="rounded-2xl border border-[#E5E4DF] bg-[#E5F0F8] px-4 py-3 text-xs font-bold text-[#18191B]">
            {matched
              ? `Same vibe! ${matchName} also chose "${
                  item.partnerChoice === "A" ? item.optionA : item.optionB
                }".`
              : `${matchName} leaned toward "${
                  item.partnerChoice === "A" ? item.optionA : item.optionB
                }".`}
          </div>
        )}

        <div className="flex flex-col gap-2.5 sm:flex-row">
          {wyrIndex < WOULD_YOU_RATHER_PROMPTS.length - 1 ? (
            <button
              type="button"
              disabled={!myPick}
              onClick={() => setWyrIndex((prev) => prev + 1)}
              className="min-h-[44px] flex-1 rounded-xl bg-[#1E2246] px-4 text-sm font-bold text-white hover:bg-[#151833] disabled:opacity-50"
            >
              Next Choice →
            </button>
          ) : (
            <button
              type="button"
              onClick={() =>
                onShareToChat(
                  "Would You Rather",
                  `We matched on ${totalMatches}/${WOULD_YOU_RATHER_PROMPTS.length} couple date choices!`
                )
              }
              className="min-h-[44px] flex-1 rounded-xl bg-[#1E2246] px-4 text-sm font-bold text-white hover:bg-[#151833]"
            >
              Share Comparison to Chat
            </button>
          )}
        </div>
      </div>
    );
  }

  if (gameId === "love_language") {
    const q = LOVE_LANGUAGE_QUESTIONS[llIndex];
    const selected = llAnswers[q.id];

    return (
      <div className="space-y-5 font-helvetica">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-date2-deepIndigo">
              Question {llIndex + 1} of {LOVE_LANGUAGE_QUESTIONS.length}
            </p>
            <h3 className="text-xl font-bold text-date2-ink">
              Vibe &amp; Love Language Check
            </h3>
          </div>
          <button
            type="button"
            onClick={onBack}
            className="rounded-xl border border-date2-border bg-date2-surface px-3 py-1.5 text-xs font-bold text-date2-ink hover:bg-date2-lavenderMist"
          >
            ← All Games
          </button>
        </div>

        <div className="rounded-2xl border border-[#E5E4DF] bg-[#F8F9FC] p-5">
          <p className="text-base font-bold text-[#18191B]">{q.question}</p>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {q.options.map((opt) => (
            <button
              key={opt}
              type="button"
              onClick={() => setLlAnswers((prev) => ({ ...prev, [q.id]: opt }))}
              className={`min-h-[48px] rounded-2xl border p-4 text-left text-sm font-bold transition-colors ${
                selected === opt
                  ? "border-[#1E2246] bg-[#1E2246] text-white"
                  : "border-[#E5E4DF] bg-white text-[#18191B] hover:bg-[#F5F4F0]"
              }`}
            >
              {opt}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row">
          {llIndex < LOVE_LANGUAGE_QUESTIONS.length - 1 ? (
            <button
              type="button"
              disabled={!selected}
              onClick={() => setLlIndex((prev) => prev + 1)}
              className="min-h-[44px] flex-1 rounded-xl bg-[#1E2246] px-4 text-sm font-bold text-white hover:bg-[#151833] disabled:opacity-50"
            >
              Next Question →
            </button>
          ) : (
            <button
              type="button"
              disabled={!selected}
              onClick={() =>
                onShareToChat(
                  "Vibe & Love Language Check",
                  `My top vibe check picks: ${Object.values(llAnswers).join(" • ")}`
                )
              }
              className="min-h-[44px] flex-1 rounded-xl bg-[#1E2246] px-4 text-sm font-bold text-white hover:bg-[#151833] disabled:opacity-50"
            >
              Share Vibe Check to Chat
            </button>
          )}
        </div>
      </div>
    );
  }

  // Date Night Spinner
  const moodIdeas = DATE_SPINNER_IDEAS[mood];
  const currentIdea = moodIdeas[ideaIndex % moodIdeas.length];

  return (
    <div className="space-y-5 font-helvetica">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-date2-deepIndigo">
            Mood-Filtered Activity Generator
          </p>
          <h3 className="text-xl font-bold text-date2-ink">
            Date Night Spinner
          </h3>
        </div>
        <button
          type="button"
          onClick={onBack}
          className="rounded-xl border border-date2-border bg-date2-surface px-3 py-1.5 text-xs font-bold text-date2-ink hover:bg-date2-lavenderMist"
        >
          ← All Games
        </button>
      </div>

      <div className="flex flex-wrap gap-2">
        {(Object.keys(DATE_SPINNER_IDEAS) as DateMood[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => {
              setMood(m);
              setIdeaIndex(0);
            }}
            className={`min-h-[40px] rounded-full px-4 text-xs font-bold transition-colors ${
              mood === m
                ? "bg-[#1E2246] text-white"
                : "border border-[#E5E4DF] bg-[#F5F4F0] text-[#18191B] hover:bg-[#E5F0F8]"
            }`}
          >
            {m}
          </button>
        ))}
      </div>

      <div className="rounded-2xl border border-[#E5E4DF] bg-[#F8F9FC] p-5">
        <span className="inline-block rounded-full bg-[#CFE5F7] px-3 py-1 text-[11px] font-bold text-[#18191B]">
          {mood} Idea
        </span>
        <p className="mt-3 text-base font-bold text-[#18191B]">{currentIdea}</p>
      </div>

      <div className="flex flex-col gap-2.5 sm:flex-row">
        <button
          type="button"
          onClick={() => setIdeaIndex((prev) => prev + 1)}
          className="min-h-[44px] flex-1 rounded-xl border border-[#E5E4DF] bg-white px-4 text-sm font-bold text-[#18191B] hover:bg-[#F5F4F0]"
        >
          Spin Another Idea
        </button>
        <button
          type="button"
          onClick={() =>
            onShareToChat(
              "Date Night Spinner",
              `${mood} date idea with ${matchName}: ${currentIdea}`
            )
          }
          className="min-h-[44px] flex-1 rounded-xl bg-[#1E2246] px-4 text-sm font-bold text-white hover:bg-[#151833]"
        >
          Send Idea to Chat
        </button>
      </div>
    </div>
  );
}
