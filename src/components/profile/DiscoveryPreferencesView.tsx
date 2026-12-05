"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Check, ChevronLeft, Eye, ShieldCheck } from "lucide-react";
import type { DiscoveryPreferencesState } from "@/lib/app/coreAppData";
import type {
  DiscoveryPreferenceId,
  SexOptionId,
} from "@/lib/profile/personalInfoConfig";
import {
  readDate2Storage,
  writeDate2Storage,
} from "@/lib/storage/date2Storage";
import { authService } from "@/services/auth/authService";
import { profileService } from "@/services/profile/profileService";

interface DiscoveryPreferencesViewProps {
  preferences: DiscoveryPreferencesState;
  onSave: (next: DiscoveryPreferencesState) => void;
  onBack?: () => void;
}

const SEX_OPTIONS: { id: SexOptionId; label: string }[] = [
  { id: "MALE", label: "Male" },
  { id: "FEMALE", label: "Female" },
  { id: "TRANS", label: "Trans" },
  { id: "OTHERS", label: "Others" },
];

const MATCH_OPTIONS: { id: DiscoveryPreferenceId; label: string }[] = [
  { id: "MEN", label: "Male" },
  { id: "WOMEN", label: "Female" },
  { id: "TRANS", label: "Trans" },
  { id: "OTHERS", label: "Others" },
];

export function DiscoveryPreferencesView({
  preferences,
  onSave,
  onBack,
}: DiscoveryPreferencesViewProps) {
  const [userId, setUserId] = useState("guest");
  const [firstName, setFirstName] = useState("");
  const [bio, setBio] = useState("");
  const [sex, setSex] = useState<SexOptionId>("OTHERS");
  const [showSexOnProfile, setShowSexOnProfile] = useState(true);
  const [interestedIn, setInterestedIn] = useState<DiscoveryPreferenceId[]>([
    "WOMEN",
    "TRANS",
    "OTHERS",
  ]);
  const [savedInterests, setSavedInterests] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function hydrate() {
      const session = await authService.getSession().catch(() => ({ user: null }));
      const resolvedUserId = session?.user?.id ?? "guest";
      if (!active) return;
      setUserId(resolvedUserId);

      const spectrum = readDate2Storage<{
        firstName?: string;
        shortBio?: string;
        sex?: SexOptionId;
      } | null>(`date2_v1_spectrum_${resolvedUserId}`, null);

      if (spectrum?.firstName) setFirstName(spectrum.firstName);
      else if (session?.user?.username) setFirstName(session.user.username);
      if (spectrum?.shortBio) setBio(spectrum.shortBio);

      const savedInfo = await profileService
        .getPersonalInfo(controller.signal)
        .catch(() => null);
      if (!active || !savedInfo?.personalInfo) return;

      setSex(savedInfo.personalInfo.sex ?? spectrum?.sex ?? "OTHERS");
      setShowSexOnProfile(savedInfo.personalInfo.visibility.showSexOnProfile);
      if (savedInfo.personalInfo.interestedIn.length > 0) {
        setInterestedIn(savedInfo.personalInfo.interestedIn);
      }
      setSavedInterests(savedInfo.personalInfo.interests ?? []);
    }

    void hydrate();
    return () => {
      active = false;
      controller.abort();
    };
  }, []);

  const toggleInterested = (option: DiscoveryPreferenceId) => {
    setInterestedIn((prev) =>
      prev.includes(option)
        ? prev.filter((item) => item !== option)
        : [...prev, option]
    );
    setSavedNotice(false);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);

    const existingSpectrum = readDate2Storage<Record<string, unknown>>(
      `date2_v1_spectrum_${userId}`,
      {}
    );
    writeDate2Storage(`date2_v1_spectrum_${userId}`, {
      ...existingSpectrum,
      firstName: firstName.trim(),
      shortBio: bio.trim(),
      sex,
    });

    try {
      await profileService.savePersonalInfo({
        sex,
        interestedIn: interestedIn.length > 0 ? interestedIn : ["MEN", "WOMEN"],
        interests: savedInterests,
        visibility: {
          showInDiscovery: true,
          showSexOnProfile,
          showInterestsOnProfile: true,
        },
        completeOnboarding: true,
      });
    } catch {
      // Local spectrum storage already updated
    } finally {
      setSaving(false);
    }

    onSave({ ...preferences });
    setSavedNotice(true);
  };

  return (
    <form
      onSubmit={(e) => void handleSave(e)}
      className="mx-auto max-w-2xl space-y-6 font-sans"
    >
      <div className="flex items-center gap-3">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to Profile"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E5E0E5] bg-white text-[#2A2230] hover:bg-[#EFEAF0]"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
        ) : (
          <Link
            href="/profile"
            aria-label="Back to Profile"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[#E5E0E5] bg-white text-[#2A2230] hover:bg-[#EFEAF0]"
          >
            <ChevronLeft className="h-5 w-5" />
          </Link>
        )}
        <h1 className="text-[22px] font-bold tracking-[-0.02em] text-[#2A2230]">
          Personal Information
        </h1>
      </div>

      {/* Profile Completion */}
      <div className="space-y-2 rounded-[18px] border border-[#E5E0E5] bg-white p-4">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-2 text-[12px] font-bold uppercase tracking-[0.06em] text-[#6E6570]">
            <ShieldCheck className="h-4 w-4 text-[#4BB8C9]" />
            <span>PROFILE COMPLETION</span>
          </span>
          <span className="rounded-full bg-[#E6F4F6] px-2.5 py-0.5 text-[12px] font-bold text-[#1E7C8C]">
            100%
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E5E0E5]">
          <div className="h-full w-full rounded-full bg-[#6DD0DC]" />
        </div>
      </div>

      {/* Profile Details */}
      <div className="space-y-3">
        <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#6E6570]">
          PROFILE DETAILS
        </p>

        <div className="rounded-[16px] border border-[#E5E0E5] bg-white px-4 py-3">
          <label
            htmlFor="pref-first-name"
            className="block text-[11px] font-semibold text-[#6E6570]"
          >
            First Name
          </label>
          <input
            id="pref-first-name"
            type="text"
            value={firstName}
            placeholder="Your first name"
            onChange={(e) => {
              setFirstName(e.target.value);
              setSavedNotice(false);
            }}
            className="mt-0.5 w-full bg-transparent text-[15px] font-medium text-[#2A2230] focus:outline-none"
          />
        </div>

        <div className="rounded-[16px] border border-[#E5E0E5] bg-white px-4 py-3">
          <label
            htmlFor="pref-bio"
            className="block text-[11px] font-semibold text-[#6E6570]"
          >
            Biography
          </label>
          <textarea
            id="pref-bio"
            rows={3}
            maxLength={280}
            value={bio}
            placeholder="Tell potential matches a bit about yourself..."
            onChange={(e) => {
              setBio(e.target.value);
              setSavedNotice(false);
            }}
            className="mt-1 w-full resize-none bg-transparent text-[14px] leading-relaxed text-[#2A2230] focus:outline-none"
          />
          <p className="text-right text-[11px] text-[#6E6570]">
            {bio.length}/280
          </p>
        </div>
      </div>

      {/* Sex (4-Option Specification) */}
      <div className="space-y-2.5">
        <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#6E6570]">
          SEX (4-OPTION SPECIFICATION)
        </p>
        <p className="text-[12px] text-[#6E6570]">
          Restricted strictly to Male, Female, Trans, and Others as specified.
        </p>
        <div className="flex flex-wrap gap-2.5">
          {SEX_OPTIONS.map((opt) => {
            const active = sex === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  setSex(opt.id);
                  setSavedNotice(false);
                }}
                className={`inline-flex items-center gap-1.5 rounded-full border px-5 py-2.5 text-[14px] font-semibold transition-colors ${
                  active
                    ? "border-[#E86F3A] bg-[#E86F3A] text-white"
                    : "border-[#E5E0E5] bg-white text-[#2A2230] hover:border-[#2A2230]/40"
                }`}
              >
                {active && <Check className="h-3.5 w-3.5" strokeWidth={2.5} />}
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Show sex on profile toggle */}
      <div className="flex items-center justify-between gap-4 rounded-[18px] border border-[#E5E0E5] bg-white p-4">
        <div className="flex items-center gap-3">
          <Eye className="h-5 w-5 text-[#6E6570]" />
          <div>
            <p className="text-[14px] font-bold text-[#2A2230]">
              Show sex on profile
            </p>
            <p className="text-[12px] text-[#6E6570]">
              Visible on your discovery card
            </p>
          </div>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={showSexOnProfile}
          onClick={() => {
            setShowSexOnProfile((prev) => !prev);
            setSavedNotice(false);
          }}
          className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors ${
            showSexOnProfile ? "bg-[#F4B195]" : "bg-[#E5E0E5]"
          }`}
        >
          <span
            className={`inline-block h-5 w-5 transform rounded-full bg-[#E86F3A] transition-transform ${
              showSexOnProfile ? "translate-x-6" : "translate-x-1 bg-white"
            }`}
          />
        </button>
      </div>

      {/* Matching Preferences */}
      <div className="space-y-2.5">
        <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#6E6570]">
          MATCHING PREFERENCES
        </p>
        <p className="text-[12px] text-[#6E6570]">
          Specify who you want to be matched with (Male, Female, Trans, Others).
        </p>
        <div className="flex flex-wrap gap-2.5">
          {MATCH_OPTIONS.map((opt) => {
            const active = interestedIn.includes(opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => toggleInterested(opt.id)}
                className={`inline-flex items-center gap-1.5 rounded-full border px-5 py-2.5 text-[14px] font-semibold transition-colors ${
                  active
                    ? "border-[#E86F3A] bg-[#E86F3A] text-white"
                    : "border-[#E5E0E5] bg-white text-[#2A2230] hover:border-[#2A2230]/40"
                }`}
              >
                {active && <Check className="h-3.5 w-3.5" strokeWidth={2.5} />}
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {savedNotice && (
        <div className="rounded-[16px] border border-emerald-200 bg-emerald-50 px-4 py-3 text-[13px] font-semibold text-emerald-800">
          Personal information &amp; preferences saved.
        </div>
      )}

      <button
        type="submit"
        disabled={saving}
        className="h-[54px] w-full rounded-full bg-[#2A2230] px-6 text-[15px] font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-60"
      >
        {saving ? "Saving..." : "Save Preferences"}
      </button>
    </form>
  );
}
