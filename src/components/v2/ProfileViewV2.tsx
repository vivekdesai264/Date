"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Check, CheckCircle2, PencilLine, Save, Sparkles } from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { InterestSelectionSection } from "@/components/onboarding/InterestSelectionSection";
import { ProfilePhotoManager } from "@/components/onboarding/ProfilePhotoManager";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import {
  DEFAULT_VISIBILITY_SETTINGS,
  DISCOVERY_PREFERENCE_OPTIONS,
  PROFILE_VISIBILITY_OPTIONS,
  SEX_OPTIONS,
  type DiscoveryPreferenceId,
  type ProfileVisibilitySettings,
  type SexOptionId,
} from "@/lib/profile/personalInfoConfig";
import {
  readSavedProfilePhotos,
  writeSavedProfilePhotos,
} from "@/lib/profile/photoStorage";
import { readDate2Storage, writeDate2Storage } from "@/lib/storage/date2Storage";
import {
  readProfilePromptV2,
  type DateIntentionOption,
  type ProfilePromptV2,
} from "@/lib/v2/date2V2State";
import type { AuthUser } from "@/services/auth/types";
import {
  profileService,
  type InterestCategory,
} from "@/services/profile/profileService";

interface LocalProfileExtras {
  displayName: string;
  bio: string;
  dob: string;
  pronouns: string;
  orientation: string;
  connectionIntent: DateIntentionOption;
}

const DEFAULT_EXTRAS: LocalProfileExtras = {
  displayName: "",
  bio: "",
  dob: "2000-05-15",
  pronouns: "They/Them",
  orientation: "Queer",
  connectionIntent: "Open to both",
};

function ProfileContent({ user }: { user?: AuthUser }) {
  const storageKey = `date2_v1_spectrum_${user?.id ?? "guest"}`;

  const [photos, setPhotos] = useState<string[]>([]);
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [dob, setDob] = useState("2000-05-15");
  const [pronouns, setPronouns] = useState("They/Them");
  const [orientation, setOrientation] = useState("Queer");
  const [connectionIntent, setConnectionIntent] =
    useState<DateIntentionOption>("Open to both");

  const [sex, setSex] = useState<SexOptionId | null>("FEMALE");
  const [interestedIn, setInterestedIn] = useState<DiscoveryPreferenceId[]>([
    "MEN",
    "WOMEN",
  ]);
  const [visibility, setVisibility] = useState<ProfileVisibilitySettings>(
    DEFAULT_VISIBILITY_SETTINGS
  );
  const [selectedInterestIds, setSelectedInterestIds] = useState<string[]>([]);

  const [categories, setCategories] = useState<InterestCategory[]>([]);
  const [loadingInterests, setLoadingInterests] = useState(true);
  const [interestsLoadError, setInterestsLoadError] = useState<string | null>(
    null
  );

  const [prompt, setPrompt] = useState<ProfilePromptV2 | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const loadInterests = useCallback(async (signal?: AbortSignal) => {
    setLoadingInterests(true);
    setInterestsLoadError(null);
    try {
      const res = await profileService.getInterests(signal);
      setCategories(res.categories);
    } catch {
      setInterestsLoadError("Unable to load interest categories right now.");
    } finally {
      setLoadingInterests(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void loadInterests(controller.signal);

    setPhotos(readSavedProfilePhotos());
    setPrompt(readProfilePromptV2());

    const extras = readDate2Storage<Partial<LocalProfileExtras> | null>(
      storageKey,
      null
    );
    setDisplayName(
      extras?.displayName || user?.username || DEFAULT_EXTRAS.displayName
    );
    setBio(extras?.bio ?? DEFAULT_EXTRAS.bio);
    setDob(extras?.dob ?? DEFAULT_EXTRAS.dob);
    setPronouns(extras?.pronouns ?? DEFAULT_EXTRAS.pronouns);
    setOrientation(extras?.orientation ?? DEFAULT_EXTRAS.orientation);
    setConnectionIntent(
      extras?.connectionIntent ?? DEFAULT_EXTRAS.connectionIntent
    );

    profileService
      .getPersonalInfo(controller.signal)
      .then((res) => {
        if (!res?.personalInfo) return;
        if (res.personalInfo.sex) setSex(res.personalInfo.sex);
        if (res.personalInfo.interestedIn?.length) {
          setInterestedIn(res.personalInfo.interestedIn);
        }
        if (res.personalInfo.visibility) {
          setVisibility(res.personalInfo.visibility);
        }
        if (res.personalInfo.interests?.length) {
          setSelectedInterestIds(res.personalInfo.interests);
        }
        if (res.personalInfo.photos?.length) {
          setPhotos(res.personalInfo.photos);
          writeSavedProfilePhotos(res.personalInfo.photos);
        }
      })
      .catch(() => {
        // Ignore abort
      });

    return () => controller.abort();
  }, [loadInterests, storageKey, user?.username]);

  const toggleInterestedIn = (optionId: DiscoveryPreferenceId) => {
    setInterestedIn((prev) =>
      prev.includes(optionId)
        ? prev.filter((item) => item !== optionId)
        : [...prev, optionId]
    );
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    setSaveMessage(null);

    if (!sex) {
      setSaveError("Please select how you identify.");
      return;
    }
    if (interestedIn.length === 0) {
      setSaveError("Please select at least one option under Interested In.");
      return;
    }

    setSaving(true);
    try {
      writeSavedProfilePhotos(photos);
      writeDate2Storage(storageKey, {
        firstName: displayName.trim() || user?.username || "Date² Member",
        displayName: displayName.trim() || user?.username || "Date² Member",
        bio: bio.trim(),
        shortBio: bio.trim(),
        dob,
        pronouns,
        orientation,
        connectionIntent,
      });

      await profileService.savePersonalInfo({
        sex,
        interestedIn,
        visibility,
        interests: selectedInterestIds,
        photos,
      });

      setSaveMessage("Profile saved locally.");
    } catch {
      setSaveError("Could not save profile changes. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const headingName = displayName.trim() || user?.username || "Your Profile";

  return (
    <AppShellV2
      activeNav="profile"
      eyebrow="PROFILE"
      title={headingName}
      subtitle="View and edit your photos, bio, personal info, and interests."
      backHref="/home"
    >
      <form
        onSubmit={(e) => void handleSaveProfile(e)}
        className="mx-auto max-w-2xl space-y-5"
      >
        {/* Profile Header Preview */}
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] border border-[#B8DDF0] bg-white p-5">
          <div className="flex items-center gap-4">
            {photos[0] ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={photos[0]}
                alt={headingName}
                className="h-16 w-16 rounded-full border-2 border-[#1C2134] object-cover"
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border-2 border-[#1C2134] bg-[#D6EEF8] text-xl font-semibold text-[#1C2134]">
                {headingName.slice(0, 1).toUpperCase()}
              </div>
            )}
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-semibold text-[#1C2134]">
                  {headingName}
                </h2>
                <span className="inline-flex items-center gap-1 rounded-[8px] bg-[#E8F4F8] px-2.5 py-0.5 text-xs font-semibold text-[#1C2134]">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#4F39CE]" />
                  <span>Verified</span>
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[#505A78]">
                {pronouns} · {orientation} · {connectionIntent}
              </p>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-[14px] bg-[#1C2134] px-5 text-xs font-semibold text-white hover:bg-[#2A304A] disabled:opacity-50"
          >
            <Save className="h-4 w-4 text-[#7DE8E8]" />
            <span>{saving ? "Saving..." : "Save Profile"}</span>
          </button>
        </div>

        {saveMessage && (
          <div className="rounded-[16px] border border-[#2ED8C8] bg-[#E8F4F8] px-4 py-3 text-xs font-semibold text-[#1C2134]">
            {saveMessage}
          </div>
        )}
        {saveError && (
          <div
            role="alert"
            className="rounded-[16px] border border-[#EE78A4] bg-[#EE78A4]/15 px-4 py-3 text-xs font-semibold text-[#9E2A45]"
          >
            {saveError}
          </div>
        )}

        {/* Photos */}
        <section className="rounded-[24px] border border-[#B8DDF0] bg-white p-5 space-y-3">
          <div>
            <h3 className="text-base font-semibold text-[#1C2134]">
              Profile Photos
            </h3>
            <p className="text-xs text-[#505A78]">
              Upload, reorder, crop, or remove photos shown on your profile.
            </p>
          </div>
          <ProfilePhotoManager
            photos={photos}
            onChange={(next) => {
              setPhotos(next);
              writeSavedProfilePhotos(next);
            }}
          />
        </section>

        {/* Name, Bio & Personal Info */}
        <section className="rounded-[24px] border border-[#B8DDF0] bg-white p-5 space-y-4">
          <h3 className="text-base font-semibold text-[#1C2134]">
            Name, Bio &amp; Personal Info
          </h3>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="profile-name"
                className="mb-1 block text-xs font-semibold text-[#1C2134]"
              >
                Display Name
              </label>
              <input
                id="profile-name"
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                placeholder="Your name"
                className="date2-input-base"
              />
            </div>

            <div>
              <label
                htmlFor="profile-dob"
                className="mb-1 block text-xs font-semibold text-[#1C2134]"
              >
                Date of Birth
              </label>
              <input
                id="profile-dob"
                type="date"
                value={dob}
                onChange={(e) => setDob(e.target.value)}
                className="date2-input-base"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="profile-bio"
              className="mb-1 block text-xs font-semibold text-[#1C2134]"
            >
              Bio
            </label>
            <textarea
              id="profile-bio"
              rows={3}
              maxLength={300}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Write a short bio about what you enjoy..."
              className="date2-input-base min-h-[88px] resize-y"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="profile-pronouns"
                className="mb-1 block text-xs font-semibold text-[#1C2134]"
              >
                Pronouns
              </label>
              <select
                id="profile-pronouns"
                value={pronouns}
                onChange={(e) => setPronouns(e.target.value)}
                className="date2-input-base"
              >
                <option value="She/Her">She/Her</option>
                <option value="He/Him">He/Him</option>
                <option value="They/Them">They/Them</option>
                <option value="Ask me">Ask me</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="profile-orientation"
                className="mb-1 block text-xs font-semibold text-[#1C2134]"
              >
                Orientation
              </label>
              <select
                id="profile-orientation"
                value={orientation}
                onChange={(e) => setOrientation(e.target.value)}
                className="date2-input-base"
              >
                <option value="Straight">Straight</option>
                <option value="Gay">Gay</option>
                <option value="Lesbian">Lesbian</option>
                <option value="Bisexual">Bisexual</option>
                <option value="Pansexual">Pansexual</option>
                <option value="Queer">Queer</option>
                <option value="Asexual">Asexual</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="profile-intent"
                className="mb-1 block text-xs font-semibold text-[#1C2134]"
              >
                Looking For
              </label>
              <select
                id="profile-intent"
                value={connectionIntent}
                onChange={(e) =>
                  setConnectionIntent(e.target.value as DateIntentionOption)
                }
                className="date2-input-base"
              >
                <option value="Long-term">Long-term</option>
                <option value="Short-term">Short-term</option>
                <option value="Open to both">Open to both</option>
              </select>
            </div>
          </div>
        </section>

        {/* Sex Selector (strictly Male, Female, Trans, Others) */}
        <section className="rounded-[24px] border border-[#B8DDF0] bg-white p-5 space-y-3">
          <div>
            <h3 className="text-base font-semibold text-[#1C2134]">Sex</h3>
            <p className="text-xs text-[#505A78]">
              Select one option for your profile.
            </p>
          </div>
          <div
            role="radiogroup"
            aria-label="Sex"
            className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
          >
            {SEX_OPTIONS.map((opt) => {
              const selected = sex === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => setSex(opt.id)}
                  className={`flex min-h-[52px] items-center justify-center gap-2 rounded-[14px] border px-3 text-sm font-semibold transition-colors ${
                    selected
                      ? "border-[#1C2134] bg-[#D6EEF8] text-[#1C2134]"
                      : "border-[#B8DDF0] bg-[#FBFBFB] text-[#505A78] hover:bg-[#E8F4F8]"
                  }`}
                >
                  <span>{opt.label}</span>
                  {selected && <Check className="h-4 w-4 text-[#4F39CE]" />}
                </button>
              );
            })}
          </div>
        </section>

        {/* Interested In Checkboxes */}
        <section className="rounded-[24px] border border-[#B8DDF0] bg-white p-5 space-y-3">
          <div>
            <h3 className="text-base font-semibold text-[#1C2134]">
              Interested In
            </h3>
            <p className="text-xs text-[#505A78]">
              Choose one or more groups you’d like to connect with.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {DISCOVERY_PREFERENCE_OPTIONS.map((opt) => {
              const checked = interestedIn.includes(opt.id);
              return (
                <label
                  key={opt.id}
                  className={`flex min-h-[56px] cursor-pointer items-center gap-3 rounded-[14px] border px-4 py-2.5 text-sm font-semibold transition-colors ${
                    checked
                      ? "border-[#1C2134] bg-[#E8F4F8] text-[#1C2134]"
                      : "border-[#B8DDF0] bg-white text-[#505A78] hover:bg-[#FBFBFB]"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleInterestedIn(opt.id)}
                    className="h-4 w-4 accent-[#1C2134]"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#1C2134]">
                      {opt.label}
                    </p>
                    <p className="text-[11px] font-normal text-[#505A78]">
                      {opt.description}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
        </section>

        {/* Profile Visibility */}
        <section className="rounded-[24px] border border-[#B8DDF0] bg-white p-5 space-y-3">
          <h3 className="text-base font-semibold text-[#1C2134]">
            Profile Visibility
          </h3>
          <div className="space-y-2.5">
            {PROFILE_VISIBILITY_OPTIONS.map((opt) => {
              const enabled = visibility[opt.key];
              return (
                <button
                  key={opt.key}
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() =>
                    setVisibility((prev) => ({
                      ...prev,
                      [opt.key]: !prev[opt.key],
                    }))
                  }
                  className="flex min-h-[60px] w-full items-center justify-between gap-3 rounded-[14px] border border-[#B8DDF0] bg-[#FBFBFB] px-4 py-3 text-left hover:bg-[#E8F4F8]"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#1C2134]">
                      {opt.label}
                    </p>
                    <p className="text-xs text-[#505A78]">{opt.description}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-[8px] px-3 py-1 text-xs font-semibold ${
                      enabled
                        ? "bg-[#2ED8C8]/25 text-[#1C2134]"
                        : "bg-white text-[#6B6D80] border border-[#B8DDF0]"
                    }`}
                  >
                    {enabled ? "On" : "Off"}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Active Profile Prompt Preview */}
        {prompt && (
          <section className="rounded-[24px] border border-[#1C2134] bg-[#DDF56B] p-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#4F39CE]">
                  {prompt.question.toUpperCase()} ·{" "}
                  {prompt.showOnProfile ? "VISIBLE" : "HIDDEN"}
                </p>
                <p className="mt-1.5 text-base font-semibold leading-relaxed text-[#1C2134]">
                  “{prompt.answer}”
                </p>
              </div>
              <Sparkles className="h-5 w-5 shrink-0 text-[#4F39CE]" />
            </div>
            <div className="mt-3">
              <Link
                href="/profile/prompts"
                className="inline-flex min-h-[48px] items-center gap-2 rounded-[10px] border border-[#1C2134] bg-white px-4 py-2 text-xs font-semibold text-[#1C2134] hover:bg-[#E8F4F8]"
              >
                <PencilLine className="h-4 w-4" />
                <span>Edit profile prompt</span>
              </Link>
            </div>
          </section>
        )}

        {/* Searchable, Categorized, Reorderable Interest Tags */}
        <section className="rounded-[24px] border border-[#B8DDF0] bg-white p-5">
          <InterestSelectionSection
            categories={categories}
            loading={loadingInterests}
            loadError={interestsLoadError}
            onRetryLoad={() => void loadInterests()}
            selectedInterestIds={selectedInterestIds}
            onChangeSelected={setSelectedInterestIds}
          />
        </section>

        <button
          type="submit"
          disabled={saving}
          className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[14px] border border-[#1C2134] bg-[#DDF56B] px-6 text-sm font-semibold text-[#1C2134] shadow-[0_3px_0_0_#1C2134] hover:bg-[#D2EC58] disabled:opacity-50"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? "Saving changes..." : "Save Profile Changes"}</span>
        </button>
      </form>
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
