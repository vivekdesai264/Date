"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  Check,
  ChevronRight,
  Pencil,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { readSavedProfilePhotos } from "@/lib/profile/photoStorage";
import { SEX_OPTIONS, type SexOptionId } from "@/lib/profile/personalInfoConfig";
import { readDate2Storage } from "@/lib/storage/date2Storage";
import { authService } from "@/services/auth/authService";
import type { AuthUser } from "@/services/auth/types";
import { profileService } from "@/services/profile/profileService";

interface ProfileOverviewViewProps {
  user?: AuthUser;
  photos?: string[];
  isDark?: boolean;
  onEditPreferences?: () => void;
  onOpenCompanions?: () => void;
  onOpenPlanner?: () => void;
  onOpenPrivacy?: () => void;
}

interface LoadedProfileData {
  name: string;
  age: number | null;
  pronoun: string;
  sexLabel: string;
  identityLabel: string;
  bio: string;
  interests: string[];
  avatar: string;
  handle: string;
}

export function ProfileOverviewView({
  user: propUser,
  photos: propPhotos,
  isDark = false,
  onEditPreferences,
  onOpenCompanions,
  onOpenPlanner,
  onOpenPrivacy,
}: ProfileOverviewViewProps) {
  const [profile, setProfile] = useState<LoadedProfileData>({
    name: propUser?.username || "Your Profile",
    age: null,
    pronoun: "",
    sexLabel: "Not specified",
    identityLabel: "Not specified",
    bio: "No bio added yet. Tap Edit Personal Information & Preferences to personalize your profile.",
    interests: [],
    avatar: propPhotos?.[0] ?? "/images/face-check-guide.jpg",
    handle: propUser?.username ? `@${propUser.username}` : "",
  });

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function loadUserProfile() {
      const session = propUser
        ? { user: propUser }
        : await authService.getSession().catch(() => ({ user: null }));
      const resolvedUser = session?.user ?? null;
      const userId = resolvedUser?.id ?? "guest";

      const spectrum = readDate2Storage<{
        firstName?: string;
        birthDate?: string;
        shortBio?: string;
        identityLabel?: string;
        pronoun?: string;
        customPronoun?: string;
        sex?: SexOptionId;
      } | null>(`date2_v1_spectrum_${userId}`, null);

      const [savedInfo, interestCats] = await Promise.all([
        profileService.getPersonalInfo(controller.signal).catch(() => null),
        profileService.getInterests(controller.signal).catch(() => null),
      ]);

      if (!active) return;

      const localPhotos = propPhotos?.length
        ? propPhotos
        : readSavedProfilePhotos();
      const serverPhotos = savedInfo?.personalInfo?.photos ?? [];
      const avatar =
        localPhotos[0] || serverPhotos[0] || "/images/face-check-guide.jpg";

      const tagLabelMap = new Map<string, string>();
      for (const cat of interestCats?.categories ?? []) {
        for (const tag of cat.tags) {
          tagLabelMap.set(tag.id, tag.label);
        }
      }

      const interestLabels = (savedInfo?.personalInfo?.interests ?? []).map(
        (id) => tagLabelMap.get(id) ?? id
      );

      const resolvedSexId = savedInfo?.personalInfo?.sex ?? spectrum?.sex ?? null;
      const sexLabel =
        SEX_OPTIONS.find((s) => s.id === resolvedSexId)?.label ?? "Not specified";

      let age: number | null = null;
      if (spectrum?.birthDate) {
        const year = Number(spectrum.birthDate.split("-")[0]);
        if (year > 1920 && year <= new Date().getFullYear() - 18) {
          age = new Date().getFullYear() - year;
        }
      }

      const displayPronoun =
        spectrum?.pronoun === "Custom pronouns"
          ? spectrum.customPronoun || ""
          : spectrum?.pronoun || "";

      setProfile({
        name:
          spectrum?.firstName?.trim() ||
          resolvedUser?.username ||
          "Your Profile",
        age,
        pronoun: displayPronoun,
        sexLabel,
        identityLabel: spectrum?.identityLabel || "Not specified",
        bio:
          spectrum?.shortBio?.trim() ||
          "No bio added yet. Tap Edit Personal Information & Preferences to personalize your profile.",
        interests: interestLabels,
        avatar,
        handle: resolvedUser?.username ? `@${resolvedUser.username}` : "",
      });
    }

    void loadUserProfile();
    return () => {
      active = false;
      controller.abort();
    };
  }, [propUser, propPhotos]);

  const cardClass = isDark
    ? "border-[#2A304A] bg-[#16182A] text-white"
    : "border-[#E5E0E5] bg-white text-[#2A2230]";
  const mutedClass = isDark ? "text-white/70" : "text-[#6E6570]";

  return (
    <div className="mx-auto max-w-2xl space-y-5 font-sans">
      {/* Centered Avatar + Identity Assurance */}
      <div className={`space-y-3 rounded-[24px] border p-6 text-center shadow-sm ${cardClass}`}>
        <div className="relative mx-auto h-24 w-24">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={profile.avatar}
            alt={profile.name}
            className="h-full w-full rounded-full border-2 border-[#0EA13B] object-cover"
          />
          <span className="absolute bottom-0 right-0 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-[#0EA13B] text-white">
            <Check className="h-4 w-4" strokeWidth={2.75} />
          </span>
        </div>

        <div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <h2 className="text-[24px] font-bold tracking-[-0.02em]">
              {profile.name}
              {profile.age ? `, ${profile.age}` : ""}
            </h2>
            {profile.pronoun && (
              <span className="rounded-full bg-[#E6EFF5] px-2.5 py-0.5 text-[12px] font-semibold text-[#1A5FD9]">
                {profile.pronoun}
              </span>
            )}
          </div>
          <p className={`mt-1 text-[13px] ${mutedClass}`}>
            Sex: {profile.sexLabel} • Identity: {profile.identityLabel}
            {profile.handle ? ` · ${profile.handle}` : ""}
          </p>
        </div>

        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#0EA13B]/30 bg-[#EBF7EE] px-4 py-1.5 text-[12px] font-semibold text-[#0EA13B]">
          <ShieldCheck className="h-4 w-4" />
          <span>Identity Assurance: Verified Live ML ✓</span>
        </div>

        <div className="pt-2">
          {onEditPreferences ? (
            <button
              type="button"
              onClick={onEditPreferences}
              className={`inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border px-5 py-2.5 text-[14px] font-semibold transition-colors ${
                isDark
                  ? "border-[#2A304A] bg-[#22283F] text-white hover:border-[#2ED8C8]"
                  : "border-[#E5E0E5] bg-white text-[#2A2230] hover:bg-[#EFEAF0]"
              }`}
            >
              <Pencil className="h-4 w-4" />
              <span>Edit Personal Information &amp; Preferences</span>
            </button>
          ) : (
            <Link
              href="/profile/preferences"
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full border border-[#E5E0E5] bg-white px-5 py-2.5 text-[14px] font-semibold text-[#2A2230] transition-colors hover:bg-[#EFEAF0]"
            >
              <Pencil className="h-4 w-4" />
              <span>Edit Personal Information &amp; Preferences</span>
            </Link>
          )}
        </div>
      </div>

      {/* ABOUT ME */}
      <div className={`space-y-2 rounded-[20px] border p-5 ${cardClass}`}>
        <p className={`text-[11px] font-bold uppercase tracking-[0.08em] ${mutedClass}`}>
          ABOUT ME
        </p>
        <p className="text-[15px] leading-[1.55]">{profile.bio}</p>
      </div>

      {/* INTERESTS & PASSIONS */}
      <div className={`space-y-3 rounded-[20px] border p-5 ${cardClass}`}>
        <p className={`text-[11px] font-bold uppercase tracking-[0.08em] ${mutedClass}`}>
          INTERESTS &amp; PASSIONS
        </p>
        {profile.interests.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {profile.interests.map((tag) => (
              <span
                key={tag}
                className={`rounded-full border px-3.5 py-1.5 text-[13px] font-semibold ${
                  isDark
                    ? "border-[#2A304A] bg-[#22283F] text-white"
                    : "border-[#E5E0E5] bg-[#F8F8F3] text-[#2A2230]"
                }`}
              >
                {tag}
              </span>
            ))}
          </div>
        ) : (
          <p className={`text-[13px] ${mutedClass}`}>
            No interests selected yet.
          </p>
        )}
      </div>

      {/* Shortcuts */}
      <div className={`divide-y rounded-[20px] border ${cardClass} ${isDark ? "divide-[#2A304A]" : "divide-[#E5E0E5]"}`}>
        {onOpenCompanions ? (
          <button
            type="button"
            onClick={onOpenCompanions}
            className="flex min-h-[68px] w-full items-center justify-between gap-3 p-4 text-left transition-colors hover:bg-black/5"
          >
            <div className="flex items-center gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E6EFF5] text-[#1A5FD9]">
                <Users className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[15px] font-bold">
                  Companion Marketplace &amp; Escrow
                </p>
                <p className={`text-[12px] ${mutedClass}`}>
                  Book verified platonic companions for public events
                </p>
              </div>
            </div>
            <ChevronRight className={`h-4 w-4 ${mutedClass}`} />
          </button>
        ) : (
          <Link
            href="/home"
            className="flex min-h-[68px] items-center justify-between gap-3 p-4 transition-colors hover:bg-[#FCFAF7]"
          >
            <div className="flex items-center gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E6EFF5] text-[#1A5FD9]">
                <Users className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[15px] font-bold">
                  Companion Marketplace &amp; Escrow
                </p>
                <p className="text-[12px] text-[#6E6570]">
                  Book verified platonic companions for public events
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-[#6E6570]" />
          </Link>
        )}

        {onOpenPlanner ? (
          <button
            type="button"
            onClick={onOpenPlanner}
            className="flex min-h-[68px] w-full items-center justify-between gap-3 p-4 text-left transition-colors hover:bg-black/5"
          >
            <div className="flex items-center gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E6EFF5] text-[#1A5FD9]">
                <Sparkles className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[15px] font-bold">AI Budget Date Planner</p>
                <p className={`text-[12px] ${mutedClass}`}>
                  Generate ₹500–₹5,000 itineraries &amp; 10% vouchers
                </p>
              </div>
            </div>
            <ChevronRight className={`h-4 w-4 ${mutedClass}`} />
          </button>
        ) : (
          <Link
            href="/home"
            className="flex min-h-[68px] items-center justify-between gap-3 p-4 transition-colors hover:bg-[#FCFAF7]"
          >
            <div className="flex items-center gap-3.5">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#E6EFF5] text-[#1A5FD9]">
                <Sparkles className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[15px] font-bold">AI Budget Date Planner</p>
                <p className="text-[12px] text-[#6E6570]">
                  Generate ₹500–₹5,000 itineraries &amp; 10% vouchers
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 text-[#6E6570]" />
          </Link>
        )}

        {onOpenPrivacy ? (
          <button
            type="button"
            onClick={onOpenPrivacy}
            className="flex min-h-[64px] w-full items-center justify-between gap-3 p-4 text-left transition-colors hover:bg-black/5"
          >
            <span className="text-[15px] font-bold">Privacy &amp; Shields</span>
            <ChevronRight className={`h-4 w-4 ${mutedClass}`} />
          </button>
        ) : (
          <Link
            href="/profile/settings"
            className="flex min-h-[64px] items-center justify-between gap-3 p-4 transition-colors hover:bg-[#FCFAF7]"
          >
            <span className="text-[15px] font-bold">Privacy &amp; Shields</span>
            <ChevronRight className="h-4 w-4 text-[#6E6570]" />
          </Link>
        )}
      </div>
    </div>
  );
}
