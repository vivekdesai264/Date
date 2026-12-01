"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CheckCircle2,
  ChevronRight,
  CreditCard,
  LogOut,
  PauseCircle,
  PencilLine,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  UserCheck,
} from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import { runAllLogoutCleanups } from "@/lib/auth/sessionCleanup";
import { readSavedProfilePhotos } from "@/lib/profile/photoStorage";
import {
  DATE2_STORAGE_KEYS,
  readDate2Storage,
} from "@/lib/storage/date2Storage";
import {
  readDiscoveryPausedV2,
  readDiscoveryPreferencesV2,
  readProfilePromptV2,
  type ProfilePromptV2,
} from "@/lib/v2/date2V2State";
import { authService, type AuthUser } from "@/services/auth/authService";
import {
  profileService,
  type PersonalInfoResponse,
} from "@/services/profile/profileService";

function ProfileContent({ user }: { user?: AuthUser }) {
  const router = useRouter();
  const [profile, setProfile] = useState<PersonalInfoResponse | null>(null);
  const [photos, setPhotos] = useState<string[]>([]);
  const [prompt, setPrompt] = useState<ProfilePromptV2 | null>(null);
  const [paused, setPaused] = useState(false);
  const [prefsSummary, setPrefsSummary] = useState("15 km · Ages 23–31");
  const [activePlanLabel, setActivePlanLabel] = useState("Free");
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    profileService
      .getPersonalInfo(controller.signal)
      .then((res) => {
        setProfile(res);
      })
      .catch(() => {
        // Ignore abort
      });

    setPhotos(readSavedProfilePhotos());
    setPrompt(readProfilePromptV2());
    setPaused(readDiscoveryPausedV2());

    const prefs = readDiscoveryPreferencesV2();
    setPrefsSummary(
      `${prefs.distanceKm} km · Ages ${prefs.ageMin}–${prefs.ageMax} · ${prefs.dateIntention}`
    );

    const billing = readDate2Storage<{ activePlan?: string } | null>(
      DATE2_STORAGE_KEYS.billing,
      null
    );
    if (billing?.activePlan === "micro_50") {
      setActivePlanLabel("Starter Plus (₹50)");
    } else if (billing?.activePlan === "pro_100") {
      setActivePlanLabel("DaTe² Pro (₹100)");
    } else {
      setActivePlanLabel("Free");
    }

    return () => controller.abort();
  }, []);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      runAllLogoutCleanups();
      await authService.logout();
      router.replace("/login");
    } finally {
      setLoggingOut(false);
    }
  };

  const displayName = user?.username || "Your profile";
  const initial = displayName.slice(0, 1).toUpperCase();
  const interests = profile?.personalInfo?.interests ?? [];

  return (
    <AppShellV2
      activeNav="profile"
      eyebrow="PROFILE"
      title={displayName}
      subtitle="Manage your prompt, discovery preferences, verification, and privacy."
      backHref="/home"
    >
      <div className="mx-auto max-w-2xl space-y-5">
        {/* Identity & Photos Card */}
        <div className="rounded-[24px] border border-[#B8DDF0] bg-white p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              {photos[0] ? (
                <img
                  src={photos[0]}
                  alt={displayName}
                  className="h-16 w-16 rounded-full border-2 border-[#1C2134] object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-[#1C2134] bg-[#D6EEF8] text-xl font-semibold text-[#1C2134]">
                  {initial}
                </div>
              )}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-semibold text-[#1C2134]">
                    {displayName}
                  </h2>
                  <span className="inline-flex items-center gap-1 rounded-[8px] bg-[#E8F4F8] px-2.5 py-0.5 text-xs font-semibold text-[#1C2134]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#4F39CE]" />
                    <span>ID Verified</span>
                  </span>
                </div>
                <p className="mt-0.5 text-sm text-[#505A78]">
                  {user?.email ?? "Signed in"}
                </p>
              </div>
            </div>

            <Link
              href="/onboarding/personal-info"
              className="v2-btn-secondary shrink-0"
            >
              Edit About You
            </Link>
          </div>

          {interests.length > 0 && (
            <div className="mt-5 border-t border-[#E8F4F8] pt-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#505A78]">
                SAVED INTERESTS
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                {interests.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-[8px] border border-[#B8DDF0] bg-[#E8F4F8] px-3 py-1 text-xs font-semibold text-[#1C2134]"
                  >
                    {tag}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Active Profile Prompt Card (links to Pages 46–47) */}
        {prompt && (
          <div className="rounded-[24px] border border-[#1C2134] bg-[#DDF56B] p-6">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#4F39CE]">
                  {prompt.question.toUpperCase()} ·{" "}
                  {prompt.showOnProfile ? "VISIBLE" : "HIDDEN"}
                </p>
                <p className="mt-2 text-base font-semibold leading-relaxed text-[#1C2134]">
                  “{prompt.answer}”
                </p>
              </div>
              <Sparkles className="h-5 w-5 shrink-0 text-[#4F39CE]" />
            </div>
            <div className="mt-4">
              <Link
                href="/profile/prompts"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-[8px] border border-[#1C2134] bg-white px-4 py-2 text-xs font-semibold text-[#1C2134] hover:bg-[#E8F4F8]"
              >
                <PencilLine className="h-4 w-4" />
                <span>Edit profile prompt</span>
              </Link>
            </div>
          </div>
        )}

        {/* Settings & Flow Shortcuts */}
        <div className="space-y-2.5">
          <Link
            href="/profile/prompts"
            className="flex min-h-[72px] items-center justify-between gap-4 rounded-[16px] border border-[#B8DDF0] bg-white px-5 py-4 transition-colors hover:bg-[#E8F4F8]"
          >
            <div className="flex items-center gap-3.5">
              <PencilLine className="h-5 w-5 shrink-0 text-[#4F39CE]" />
              <div>
                <p className="text-sm font-semibold text-[#1C2134]">
                  Edit prompts
                </p>
                <p className="text-xs text-[#505A78]">
                  Pick a prompt and give someone an easy opener.
                </p>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 text-[#505A78]" />
          </Link>

          <Link
            href="/discovery-preferences"
            className="flex min-h-[72px] items-center justify-between gap-4 rounded-[16px] border border-[#B8DDF0] bg-white px-5 py-4 transition-colors hover:bg-[#E8F4F8]"
          >
            <div className="flex items-center gap-3.5">
              <SlidersHorizontal className="h-5 w-5 shrink-0 text-[#4F39CE]" />
              <div>
                <p className="text-sm font-semibold text-[#1C2134]">
                  Discovery preferences
                </p>
                <p className="text-xs text-[#505A78]">{prefsSummary}</p>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 text-[#505A78]" />
          </Link>

          <Link
            href="/plans"
            className="flex min-h-[72px] items-center justify-between gap-4 rounded-[16px] border border-[#B8DDF0] bg-[#E8F4F8] px-5 py-4 transition-colors hover:border-[#1C2134]"
          >
            <div className="flex items-center gap-3.5">
              <CreditCard className="h-5 w-5 shrink-0 text-[#1C2134]" />
              <div>
                <p className="text-sm font-semibold text-[#1C2134]">
                  Subscription Plans
                </p>
                <p className="text-xs text-[#505A78]">
                  Active: {activePlanLabel} · ₹50 / ₹100 micro-plans
                </p>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 text-[#1C2134]" />
          </Link>

          <Link
            href="/privacy"
            className="flex min-h-[72px] items-center justify-between gap-4 rounded-[16px] border border-[#B8DDF0] bg-white px-5 py-4 transition-colors hover:bg-[#E8F4F8]"
          >
            <div className="flex items-center gap-3.5">
              <PauseCircle className="h-5 w-5 shrink-0 text-[#4F39CE]" />
              <div>
                <p className="text-sm font-semibold text-[#1C2134]">
                  Privacy settings
                </p>
                <p className="text-xs text-[#505A78]">
                  {paused
                    ? "Discovery is paused · Tap to resume"
                    : "Discovery is on · Pause any time"}
                </p>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 text-[#505A78]" />
          </Link>

          <Link
            href="/security-check/status"
            className="flex min-h-[72px] items-center justify-between gap-4 rounded-[16px] border border-[#B8DDF0] bg-white px-5 py-4 transition-colors hover:bg-[#E8F4F8]"
          >
            <div className="flex items-center gap-3.5">
              <ShieldCheck className="h-5 w-5 shrink-0 text-[#4F39CE]" />
              <div>
                <p className="text-sm font-semibold text-[#1C2134]">
                  Verification status
                </p>
                <p className="text-xs text-[#505A78]">
                  Face scan &amp; ID verification details
                </p>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 text-[#505A78]" />
          </Link>

          <Link
            href="/onboarding/personal-info"
            className="flex min-h-[72px] items-center justify-between gap-4 rounded-[16px] border border-[#B8DDF0] bg-white px-5 py-4 transition-colors hover:bg-[#E8F4F8]"
          >
            <div className="flex items-center gap-3.5">
              <UserCheck className="h-5 w-5 shrink-0 text-[#4F39CE]" />
              <div>
                <p className="text-sm font-semibold text-[#1C2134]">
                  About You &amp; Photos
                </p>
                <p className="text-xs text-[#505A78]">
                  Update gender, who you meet, interests, and photos
                </p>
              </div>
            </div>
            <ChevronRight className="h-5 w-5 text-[#505A78]" />
          </Link>
        </div>

        {/* Sign Out */}
        <button
          type="button"
          onClick={() => void handleLogout()}
          disabled={loggingOut}
          className="v2-btn-secondary w-full text-[#9E2A45]"
        >
          <LogOut className="h-4 w-4" />
          <span>{loggingOut ? "Signing out..." : "Log out"}</span>
        </button>
      </div>
    </AppShellV2>
  );
}

export function ProfileViewV2() {
  return (
    <OnboardingGuard requiredStage="completed">
      {({ user }) => <ProfileContent user={user} />}
    </OnboardingGuard>
  );
}
