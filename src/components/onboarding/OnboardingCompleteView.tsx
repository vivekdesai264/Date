"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { StatusBanner } from "@/components/auth/StatusBanner";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import {
  DISCOVERY_PREFERENCE_OPTIONS,
  SEX_OPTIONS,
} from "@/lib/profile/personalInfoConfig";
import {
  profileService,
  type InterestCategory,
  type PersonalInfoResponse,
} from "@/services/profile/profileService";
import { OnboardingLayout } from "./OnboardingLayout";
import { ProfilePreviewCard } from "./ProfilePreviewCard";

export function OnboardingCompleteView() {
  const [saved, setSaved] = useState<PersonalInfoResponse | null>(null);
  const [categories, setCategories] = useState<InterestCategory[]>([]);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all([
      profileService.getPersonalInfo(controller.signal),
      profileService.getInterests(controller.signal),
    ])
      .then(([profileRes, interestsRes]) => {
        setSaved(profileRes);
        setCategories(interestsRes.categories);
      })
      .catch(() => {
        // Non-fatal preview fallback
      });
    return () => controller.abort();
  }, []);

  const savedSexLabel =
    SEX_OPTIONS.find((s) => s.id === saved?.personalInfo.sex)?.label ?? "—";
  const savedDiscoveryLabels = saved?.personalInfo.interestedIn
    ? DISCOVERY_PREFERENCE_OPTIONS.filter((opt) =>
        saved.personalInfo.interestedIn.includes(opt.id)
      ).map((opt) => opt.label)
    : [];

  return (
    <OnboardingGuard requiredStage="completed">
      {({ user }) => (
        <OnboardingLayout currentStep={4}>
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
            <div className="space-y-5 rounded-[24px] border border-[var(--line)] bg-[var(--white)] p-6 sm:p-8 lg:col-span-7">
              <div className="flex flex-col items-start gap-4 rounded-[20px] border border-[var(--line)] bg-[var(--lime-soft)] p-5 sm:flex-row sm:items-center">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[12px] bg-[var(--lime)] text-[var(--ink)]">
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    fill="none"
                    className="h-6 w-6"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <path d="m5 13 4 4L19 7" />
                  </svg>
                </div>

                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">
                    PROFILE COMPLETE
                  </p>
                  <h1 className="mt-0.5 text-2xl font-extrabold tracking-[-0.02em] text-[var(--ink)] sm:text-[28px]">
                    Welcome{user?.username ? `, @${user.username}` : ""}!
                  </h1>
                  <p className="mt-1 text-sm leading-relaxed text-[var(--muted)]">
                    Your profile is complete and safely saved. You are ready to
                    experience respectful dating and companionship on date².
                  </p>
                </div>
              </div>

              <StatusBanner
                variant="success"
                title="Profile Verified & Ready"
                message={
                  saved?.message ??
                  "Your account and personal preferences are ready for discovery."
                }
              />

              {/* Summary Snapshot Card from Actual Saved Profile Data */}
              {saved?.personalInfo && (
                <div className="space-y-3 rounded-[16px] border border-[var(--line)] bg-[var(--sage)] p-5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-[var(--muted)]">Identity</span>
                    <span className="font-bold text-[var(--ink)]">
                      {savedSexLabel}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-[var(--line)] pt-3">
                    <span className="font-bold text-[var(--muted)]">
                      Interested In
                    </span>
                    <span className="text-right font-bold text-[var(--ink)]">
                      {savedDiscoveryLabels.join(", ") || "—"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-[var(--line)] pt-3">
                    <span className="font-bold text-[var(--muted)]">
                      Selected Interests
                    </span>
                    <span className="font-bold text-[var(--ink)]">
                      {saved.personalInfo.interests.length} selected
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 border-t border-[var(--line)] pt-3">
                    <span className="font-bold text-[var(--muted)]">
                      Discovery Visibility
                    </span>
                    <span className="font-bold text-[var(--blue)]">
                      {saved.personalInfo.visibility.showInDiscovery
                        ? "Visible in discovery"
                        : "Hidden from discovery"}
                    </span>
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-2.5 pt-2 sm:flex-row">
                <Link
                  href="/home"
                  className="v2-btn-primary flex-1"
                >
                  Begin Discovering Connections
                </Link>
                <Link
                  href="/onboarding/personal-info"
                  className="v2-btn-secondary flex-1"
                >
                  Edit Personal Information
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5">
              {saved?.personalInfo && (
                <ProfilePreviewCard
                  username={user?.username}
                  sex={saved.personalInfo.sex}
                  interestedIn={saved.personalInfo.interestedIn}
                  selectedInterestIds={saved.personalInfo.interests}
                  categories={categories}
                  visibility={saved.personalInfo.visibility}
                />
              )}
            </div>
          </div>
        </OnboardingLayout>
      )}
    </OnboardingGuard>
  );
}
