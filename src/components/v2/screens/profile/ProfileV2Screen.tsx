"use client";

import React, { useState } from "react";
import { Check, ChevronRight, Pencil } from "lucide-react";
import { useRouter } from "next/navigation";
import { AppShellV2 } from "@/components/v2/shell/AppShellV2";
import { Button } from "@/components/v2/ui/Button";
import { Card } from "@/components/v2/ui/Card";
import { Header } from "@/components/v2/ui/Header";
import { useV2State } from "@/hooks/useV2State";

export function ProfileV2Screen() {
  const router = useRouter();
  const { state, updateState } = useV2State();

  const [editingAbout, setEditingAbout] = useState(false);
  const [nameDraft, setNameDraft] = useState("");
  const [bioDraft, setBioDraft] = useState("");

  const startEdit = () => {
    setNameDraft(state.profile.name);
    setBioDraft(state.profile.bio);
    setEditingAbout(true);
  };

  const saveAbout = () => {
    const cleanName = nameDraft.trim() || state.profile.name;
    updateState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        name: cleanName,
        initial: cleanName.charAt(0).toUpperCase(),
        bio: bioDraft.trim() || prev.profile.bio,
      },
    }));
    setEditingAbout(false);
  };

  return (
    <AppShellV2 activeTab="profile">
      <div className="flex flex-1 flex-col gap-[24px]">
        <Header
          hideBackSlot
          accentBar
          eyebrow="PROFILE"
          title={`${state.profile.name}, ${state.profile.age}`}
          subtitle={`${state.profile.location} · ${
            state.onboarding.verified ? "Verified ID" : "Verification pending"
          }`}
        />

        {/* Identity & Bio Summary Card */}
        <Card variant="mist" className="space-y-[16px] border-0">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div
                style={{
                  backgroundColor: "var(--pink)",
                  color: "var(--ink)",
                }}
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-[1.5rem] font-semibold"
              >
                {state.profile.initial}
              </div>
              <div className="min-w-0">
                <p className="text-[1rem] font-semibold leading-[1.5rem]">
                  {state.onboarding.gender ?? "Not set"} · Meeting{" "}
                  {state.onboarding.interestedIn.join(", ") || "Everyone"}
                </p>
                <p
                  className="inline-flex items-center gap-1 text-[0.875rem]"
                  style={{ color: "var(--slate)" }}
                >
                  <Check className="h-3.5 w-3.5" />
                  <span>
                    {state.privacy.discoveryPaused
                      ? "Discovery paused"
                      : "Visible in Explore"}
                  </span>
                </p>
              </div>
            </div>

            {!editingAbout && (
              <button
                type="button"
                aria-label="Edit name and bio"
                onClick={startEdit}
                style={{
                  minWidth: "var(--touch-min)",
                  minHeight: "var(--touch-min)",
                  backgroundColor: "var(--white)",
                  border: "1px solid var(--sky-border)",
                  color: "var(--ink)",
                }}
                className="inline-flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full"
              >
                <Pencil className="h-4 w-4" />
              </button>
            )}
          </div>

          {editingAbout ? (
            <div className="space-y-[12px]">
              <input
                type="text"
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                aria-label="Display name"
                style={{
                  minHeight: "var(--h-control)",
                  backgroundColor: "var(--white)",
                  border: "1px solid var(--sky-border)",
                  borderRadius: "var(--radius-control)",
                  color: "var(--ink)",
                }}
                className="w-full px-4 text-[0.9375rem] font-semibold focus:border-[var(--ink)] focus:outline-none"
              />
              <textarea
                value={bioDraft}
                onChange={(e) => setBioDraft(e.target.value)}
                aria-label="Short bio"
                rows={3}
                style={{
                  backgroundColor: "var(--white)",
                  border: "1px solid var(--sky-border)",
                  borderRadius: "var(--radius-card)",
                  color: "var(--ink)",
                }}
                className="w-full resize-none p-3 text-[0.9375rem] leading-[1.375rem] focus:border-[var(--ink)] focus:outline-none"
              />
              <div className="grid grid-cols-2 gap-[8px]">
                <Button
                  variant="secondary"
                  onClick={() => setEditingAbout(false)}
                >
                  Cancel
                </Button>
                <Button variant="sky" onClick={saveAbout}>
                  Save
                </Button>
              </div>
            </div>
          ) : (
            <p
              className="text-[0.9375rem] leading-[1.5rem]"
              style={{ color: "var(--ink)" }}
            >
              {state.profile.bio}
            </p>
          )}
        </Card>

        {/* Active Prompt */}
        <button
          type="button"
          onClick={() => router.push("/profile/prompts")}
          style={{
            backgroundColor: "var(--white)",
            border: "1px solid var(--sky-border)",
            borderRadius: "var(--radius-card)",
            minHeight: "var(--touch-min)",
            color: "var(--ink)",
          }}
          className="box-border flex w-full cursor-pointer items-center justify-between gap-[16px] p-[16px] text-left hover:bg-[var(--mist)]"
        >
          <div className="min-w-0 space-y-[4px]">
            <p
              className="text-[0.75rem] font-semibold uppercase leading-[1rem] tracking-[0.06em]"
              style={{ color: "var(--slate)" }}
            >
              {state.profile.selectedPromptTitle}
            </p>
            <p className="text-[1rem] font-semibold leading-[1.5rem]">
              {state.profile.promptAnswer}
            </p>
            <p
              className="text-[0.8125rem] leading-[1rem]"
              style={{ color: "var(--slate)" }}
            >
              {state.profile.showPromptOnProfile
                ? "Shown on your profile · Tap to change"
                : "Hidden · Tap to edit"}
            </p>
          </div>
          <ChevronRight className="h-4 w-4 shrink-0" />
        </button>

        {/* Interests */}
        <Card variant="paper" className="space-y-[10px]">
          <div className="flex items-center justify-between gap-2">
            <p
              className="text-[0.75rem] font-semibold uppercase leading-[1rem] tracking-[0.06em]"
              style={{ color: "var(--slate)" }}
            >
              YOUR INTERESTS
            </p>
            <button
              type="button"
              onClick={() => router.push("/onboarding/complete")}
              style={{ minHeight: "var(--touch-min)", color: "var(--ink)" }}
              className="cursor-pointer text-[0.875rem] font-semibold underline"
            >
              Edit
            </button>
          </div>

          <div className="flex flex-wrap gap-[8px]">
            {state.onboarding.interests.map((tag) => (
              <span
                key={tag}
                style={{
                  backgroundColor: "var(--mist)",
                  border: "1px solid var(--sky-border)",
                  borderRadius: "var(--radius-control)",
                  color: "var(--ink)",
                }}
                className="px-3 py-1.5 text-[0.875rem] font-semibold"
              >
                {tag}
              </span>
            ))}
          </div>
        </Card>

        {/* Connected Navigation Rows */}
        <div className="space-y-[10px]">
          {[
            {
              title: "Personal info & gender",
              subtitle: "Update how you identify and who you'd meet",
              href: "/onboarding/personal-info",
            },
            {
              title: "Discovery preferences",
              subtitle: `Within ${state.filters.distanceKm} km · Ages ${state.filters.ageMin}–${state.filters.ageMax}`,
              href: "/profile/preferences",
            },
            {
              title: "Date Planner",
              subtitle: `${state.planner.title} · ${state.planner.dateTime}`,
              href: "/date-planner/new",
            },
            {
              title: "Security check & ID verification",
              subtitle: "Review scans and verification status",
              href: "/security-check/document-verification",
            },
            {
              title: "Privacy & Settings",
              subtitle: state.privacy.discoveryPaused
                ? "Discovery paused"
                : "Discovery active",
              href: "/profile/settings",
            },
          ].map((row) => (
            <button
              key={row.href}
              type="button"
              onClick={() => router.push(row.href)}
              style={{
                backgroundColor: "var(--white)",
                border: "1px solid var(--sky-border)",
                borderRadius: "var(--radius-card)",
                minHeight: "var(--touch-min)",
                color: "var(--ink)",
              }}
              className="box-border flex w-full cursor-pointer items-center justify-between gap-[16px] p-[16px] text-left hover:bg-[var(--mist)]"
            >
              <div className="min-w-0 space-y-[2px]">
                <p className="text-[1rem] font-semibold leading-[1.5rem]">
                  {row.title}
                </p>
                <p
                  className="text-[0.875rem] leading-[1.25rem]"
                  style={{ color: "var(--slate)" }}
                >
                  {row.subtitle}
                </p>
              </div>
              <ChevronRight className="h-4 w-4 shrink-0" />
            </button>
          ))}
        </div>
      </div>
    </AppShellV2>
  );
}
