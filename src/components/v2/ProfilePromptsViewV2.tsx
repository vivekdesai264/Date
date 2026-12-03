"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Sparkles } from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import {
  PROMPT_CATALOG_V2,
  readProfilePromptV2,
  writeProfilePromptV2,
} from "@/lib/v2/date2V2State";

const MAX_PROMPT_LENGTH = 160;

export function ProfilePromptsViewV2() {
  const router = useRouter();
  const [step, setStep] = useState<"pick" | "edit">("pick");
  const [selectedPromptId, setSelectedPromptId] = useState<string>(
    PROMPT_CATALOG_V2[0].id
  );
  const [answer, setAnswer] = useState<string>(
    PROMPT_CATALOG_V2[0].placeholder
  );
  const [showOnProfile, setShowOnProfile] = useState(true);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    const saved = readProfilePromptV2();
    setSelectedPromptId(saved.promptId);
    setAnswer(saved.answer);
    setShowOnProfile(saved.showOnProfile);
  }, []);

  const selectedMeta =
    PROMPT_CATALOG_V2.find((p) => p.id === selectedPromptId) ??
    PROMPT_CATALOG_V2[0];

  const handleSelectPrompt = (promptId: string) => {
    setSelectedPromptId(promptId);
    const saved = readProfilePromptV2();
    const meta =
      PROMPT_CATALOG_V2.find((p) => p.id === promptId) ?? PROMPT_CATALOG_V2[0];
    if (saved.promptId === promptId) {
      setAnswer(saved.answer);
    } else {
      setAnswer(meta.placeholder);
    }
  };

  const handleSavePrompt = () => {
    const trimmed = answer.trim().slice(0, MAX_PROMPT_LENGTH);
    if (!trimmed) return;
    writeProfilePromptV2({
      promptId: selectedMeta.id,
      question: selectedMeta.question,
      category: selectedMeta.category,
      answer: trimmed,
      showOnProfile,
    });
    setSavedNotice(true);
    router.push("/profile");
  };

  // Page 47: Edit Prompt Answer
  if (step === "edit") {
    return (
      <OnboardingGuard requiredStage="completed">
        <AppShellV2
          activeNav="profile"
          eyebrow={selectedMeta.question.toUpperCase()}
          title="Make it yours."
          subtitle="Give someone a detail they can reply to."
          onBack={() => setStep("pick")}
        >
          <div className="mx-auto max-w-lg space-y-5">
            <div className="rounded-[20px] border border-[var(--line)] bg-white p-5">
              <label htmlFor="profile-prompt-answer" className="sr-only">
                {selectedMeta.question}
              </label>
              <textarea
                id="profile-prompt-answer"
                rows={4}
                maxLength={MAX_PROMPT_LENGTH}
                value={answer}
                onChange={(e) => {
                  setAnswer(e.target.value.slice(0, MAX_PROMPT_LENGTH));
                  setSavedNotice(false);
                }}
                placeholder={selectedMeta.placeholder}
                className="w-full resize-none bg-transparent text-base leading-relaxed text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none"
              />
              <div className="mt-3 flex justify-end border-t border-[var(--sage)] pt-3">
                <span className="text-xs font-semibold text-[var(--muted)]">
                  {answer.length} / {MAX_PROMPT_LENGTH}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowOnProfile((v) => !v)}
              className="flex min-h-[76px] w-full items-center justify-between gap-4 rounded-[16px] border border-[var(--line)] bg-white px-5 py-4 text-left hover:bg-[var(--sage)]"
            >
              <div>
                <p className="text-sm font-semibold text-[var(--ink)]">
                  Show it on my profile
                </p>
                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  You can swap this prompt any time.
                </p>
              </div>
              <span
                className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
                  showOnProfile ? "bg-[var(--blue)]" : "bg-[var(--line)]"
                }`}
              >
                <span
                  className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform ${
                    showOnProfile ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </span>
            </button>

            {savedNotice && (
              <p className="text-xs font-semibold text-[var(--blue)]">
                Prompt saved!
              </p>
            )}

            <button
              type="button"
              disabled={answer.trim().length === 0}
              onClick={handleSavePrompt}
              className="flex min-h-[52px] w-full items-center justify-center rounded-[14px] border border-[var(--ink)] bg-[var(--lime)] px-6 text-sm font-semibold text-[var(--ink)] shadow-[0_3px_0_0_var(--ink)] hover:bg-[var(--lime-hover)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              Save prompt
            </button>
          </div>
        </AppShellV2>
      </OnboardingGuard>
    );
  }

  // Page 46: Pick a Prompt
  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="profile"
        eyebrow="EDIT PROFILE"
        title="Pick a prompt."
        subtitle="A little personality goes a long way."
        backHref="/profile"
      >
        <div className="mx-auto max-w-lg space-y-5">
          <div className="rounded-[24px] border border-[var(--ink)] bg-[var(--lime)] p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--blue)]">
                  GOOD FIRST IMPRESSIONS
                </p>
                <h2 className="mt-1.5 text-xl font-semibold text-[var(--ink)]">
                  Give them an opener.
                </h2>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Choose a question you’d like to answer.
                </p>
              </div>
              <Sparkles className="h-5 w-5 shrink-0 text-[var(--blue)]" />
            </div>
          </div>

          <div className="space-y-3">
            {PROMPT_CATALOG_V2.map((item) => {
              const selected = selectedPromptId === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectPrompt(item.id)}
                  className={`flex min-h-[80px] w-full items-center justify-between gap-4 rounded-[16px] border p-5 text-left transition-all ${
                    selected
                      ? "border-[var(--ink)] bg-[var(--sage)] shadow-[0_3px_0_0_var(--ink)]"
                      : "border-[var(--line)] bg-white hover:bg-[var(--sage)]"
                  }`}
                >
                  <div>
                    <p className="text-base font-semibold text-[var(--ink)]">
                      {item.question}
                    </p>
                    <p className="mt-0.5 text-xs text-[var(--muted)]">
                      {item.category}
                    </p>
                  </div>
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 ${
                      selected
                        ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                        : "border-[var(--line)] bg-white"
                    }`}
                  >
                    {selected && <Check className="h-3.5 w-3.5" />}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setStep("edit")}
            className="flex min-h-[52px] w-full items-center justify-center rounded-[14px] border border-[var(--ink)] bg-[var(--lime)] px-6 text-sm font-semibold text-[var(--ink)] shadow-[0_3px_0_0_var(--ink)] hover:bg-[var(--lime-hover)]"
          >
            Use selected prompt
          </button>
        </div>
      </AppShellV2>
    </OnboardingGuard>
  );
}
