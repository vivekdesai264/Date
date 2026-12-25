"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, Save } from "lucide-react";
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
  genderIdentity: string;
  customGenderIdentity: string;
  pronouns: string;
  customPronouns: string;
  orientation: string;
  connectionIntent: DateIntentionOption;
}

const DEFAULT_EXTRAS: LocalProfileExtras = {
  displayName: "",
  bio: "",
  dob: "2000-05-15",
  genderIdentity: "Non-binary",
  customGenderIdentity: "",
  pronouns: "They/Them",
  customPronouns: "",
  orientation: "Queer",
  connectionIntent: "Open to both",
};

function useSharedProfileEditorState(user?: AuthUser) {
  const storageKey = `date2_v1_spectrum_${user?.id ?? "guest"}`;

  const [photos, setPhotos] = useState<string[]>([]);
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [dob, setDob] = useState(DEFAULT_EXTRAS.dob);
  const [genderIdentity, setGenderIdentity] = useState(
    DEFAULT_EXTRAS.genderIdentity
  );
  const [customGenderIdentity, setCustomGenderIdentity] = useState("");
  const [pronouns, setPronouns] = useState(DEFAULT_EXTRAS.pronouns);
  const [customPronouns, setCustomPronouns] = useState("");
  const [orientation, setOrientation] = useState(DEFAULT_EXTRAS.orientation);
  const [connectionIntent, setConnectionIntent] =
    useState<DateIntentionOption>(DEFAULT_EXTRAS.connectionIntent);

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
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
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
    setGenderIdentity(extras?.genderIdentity ?? DEFAULT_EXTRAS.genderIdentity);
    setCustomGenderIdentity(
      extras?.customGenderIdentity ?? DEFAULT_EXTRAS.customGenderIdentity
    );
    setPronouns(extras?.pronouns ?? DEFAULT_EXTRAS.pronouns);
    setCustomPronouns(extras?.customPronouns ?? DEFAULT_EXTRAS.customPronouns);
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
      .catch(() => {});

    return () => controller.abort();
  }, [loadInterests, storageKey, user?.username]);

  const persistAll = async (successText: string) => {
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
    if (dob) {
      const birth = new Date(dob);
      const age = (Date.now() - birth.getTime()) / (1000 * 60 * 60 * 24 * 365.25);
      if (age < 18) {
        setSaveError("You must be at least 18 years old.");
        return;
      }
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
        genderIdentity:
          genderIdentity === "Prefer to self-describe" &&
          customGenderIdentity.trim()
            ? customGenderIdentity.trim()
            : genderIdentity,
        customGenderIdentity: customGenderIdentity.trim(),
        pronouns:
          pronouns === "Custom pronouns" && customPronouns.trim()
            ? customPronouns.trim()
            : pronouns,
        customPronouns: customPronouns.trim(),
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

      setSaveMessage(successText);
    } catch {
      setSaveError("Could not save changes. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return {
    photos,
    setPhotos,
    displayName,
    setDisplayName,
    bio,
    setBio,
    dob,
    setDob,
    genderIdentity,
    setGenderIdentity,
    customGenderIdentity,
    setCustomGenderIdentity,
    pronouns,
    setPronouns,
    customPronouns,
    setCustomPronouns,
    orientation,
    setOrientation,
    connectionIntent,
    setConnectionIntent,
    sex,
    setSex,
    interestedIn,
    setInterestedIn,
    visibility,
    setVisibility,
    selectedInterestIds,
    setSelectedInterestIds,
    categories,
    loadingInterests,
    interestsLoadError,
    loadInterests,
    prompt,
    saving,
    saveMessage,
    saveError,
    persistAll,
  };
}

function EditProfileContent({ user }: { user?: AuthUser }) {
  const editor = useSharedProfileEditorState(user);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void editor.persistAll("Profile updated.");
  };

  return (
    <AppShellV2
      activeNav="profile"
      topBarTitle="Edit profile"
      eyebrow="YOUR SPACE"
      title="Edit profile"
      subtitle="Update your photos, bio, prompt, and interests."
      backHref="/profile"
      headerRightSlot={
        <Link
          href="/profile/personal-info"
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-3 text-xs font-semibold text-[var(--d2-ink)] hover:bg-[var(--d2-muted-fill)]"
        >
          <span>Personal Info</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      }
    >
      <form onSubmit={handleSubmit} className="mx-auto max-w-3xl space-y-5">
        {editor.saveMessage && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] px-4 py-3 text-xs font-semibold text-[var(--d2-pale-lime-ink)]"
          >
            {editor.saveMessage}
          </div>
        )}
        {editor.saveError && (
          <div
            role="alert"
            className="rounded-[14px] border border-[var(--d2-danger)] bg-[var(--d2-danger-soft)] px-4 py-3 text-xs font-semibold text-[var(--d2-danger)]"
          >
            {editor.saveError}
          </div>
        )}

        <section className="rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5">
          <ProfilePhotoManager
            photos={editor.photos}
            onChange={(next) => {
              editor.setPhotos(next);
              writeSavedProfilePhotos(next);
            }}
          />
        </section>

        <section className="space-y-4 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5">
          <h2 className="text-base font-bold text-[var(--d2-ink)]">
            Display Name &amp; Bio
          </h2>
          <div>
            <label
              htmlFor="edit-profile-name"
              className="mb-1 block text-xs font-semibold text-[var(--d2-ink)]"
            >
              Display Name
            </label>
            <input
              id="edit-profile-name"
              type="text"
              value={editor.displayName}
              onChange={(e) => editor.setDisplayName(e.target.value)}
              placeholder="Your name"
              className="date2-input-base"
            />
          </div>
          <div>
            <label
              htmlFor="edit-profile-bio"
              className="mb-1 block text-xs font-semibold text-[var(--d2-ink)]"
            >
              Bio
            </label>
            <textarea
              id="edit-profile-bio"
              rows={3}
              maxLength={300}
              value={editor.bio}
              onChange={(e) => editor.setBio(e.target.value)}
              placeholder="Write a short bio about what you enjoy..."
              className="date2-input-base min-h-[88px] resize-y"
            />
          </div>
        </section>

        <section className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] p-5">
          <div className="min-w-0 flex-1">
            <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--d2-pale-lime-muted)]">
              PROFILE PROMPT
            </p>
            <p className="mt-1 text-sm font-semibold text-[var(--d2-pale-lime-ink)]">
              {editor.prompt?.answer
                ? `${editor.prompt.question}: ${editor.prompt.answer}`
                : "No profile prompt answered yet."}
            </p>
          </div>
          <Link
            href="/profile/prompts"
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-3.5 text-xs font-semibold text-[var(--d2-ink)] hover:bg-[var(--d2-muted-fill)]"
          >
            <span>Edit prompt</span>
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </section>

        <section className="rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5">
          <InterestSelectionSection
            categories={editor.categories}
            loading={editor.loadingInterests}
            loadError={editor.interestsLoadError}
            onRetryLoad={() => void editor.loadInterests()}
            selectedInterestIds={editor.selectedInterestIds}
            onChangeSelected={editor.setSelectedInterestIds}
          />
        </section>

        <button
          type="submit"
          disabled={editor.saving}
          className="v2-btn-primary w-full"
        >
          <Save className="h-4 w-4" />
          <span>{editor.saving ? "Saving..." : "Save Profile"}</span>
        </button>
      </form>
    </AppShellV2>
  );
}

function PersonalInfoContent({ user }: { user?: AuthUser }) {
  const editor = useSharedProfileEditorState(user);

  const toggleInterestedIn = (optionId: DiscoveryPreferenceId) => {
    editor.setInterestedIn((prev) =>
      prev.includes(optionId)
        ? prev.filter((item) => item !== optionId)
        : [...prev, optionId]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void editor.persistAll("Personal information saved.");
  };

  return (
    <AppShellV2
      activeNav="profile"
      topBarTitle="Personal information"
      eyebrow="IDENTITY & PREFERENCES"
      title="Personal information"
      subtitle="Manage your identity, pronouns, orientation, and profile visibility."
      backHref="/profile"
      headerRightSlot={
        <Link
          href="/profile/edit"
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-3 text-xs font-semibold text-[var(--d2-ink)] hover:bg-[var(--d2-muted-fill)]"
        >
          <span>Edit Profile</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      }
    >
      <form onSubmit={handleSubmit} className="mx-auto max-w-3xl space-y-5">
        {editor.saveMessage && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] px-4 py-3 text-xs font-semibold text-[var(--d2-pale-lime-ink)]"
          >
            {editor.saveMessage}
          </div>
        )}
        {editor.saveError && (
          <div
            role="alert"
            className="rounded-[14px] border border-[var(--d2-danger)] bg-[var(--d2-danger-soft)] px-4 py-3 text-xs font-semibold text-[var(--d2-danger)]"
          >
            {editor.saveError}
          </div>
        )}

        <section className="space-y-4 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5">
          <h2 className="text-base font-bold text-[var(--d2-ink)]">
            Identity &amp; Demographics
          </h2>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="pi-dob"
                className="mb-1 block text-xs font-semibold text-[var(--d2-ink)]"
              >
                Date of Birth (18+)
              </label>
              <input
                id="pi-dob"
                type="date"
                value={editor.dob}
                onChange={(e) => editor.setDob(e.target.value)}
                className="date2-input-base"
              />
            </div>

            <div>
              <label
                htmlFor="pi-intent"
                className="mb-1 block text-xs font-semibold text-[var(--d2-ink)]"
              >
                Connection Intent
              </label>
              <select
                id="pi-intent"
                value={editor.connectionIntent}
                onChange={(e) =>
                  editor.setConnectionIntent(
                    e.target.value as DateIntentionOption
                  )
                }
                className="date2-input-base"
              >
                <option value="Long-term">Long-term</option>
                <option value="Short-term">Short-term</option>
                <option value="Open to both">Open to both</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="pi-gender"
                className="mb-1 block text-xs font-semibold text-[var(--d2-ink)]"
              >
                Gender Identity
              </label>
              <select
                id="pi-gender"
                value={editor.genderIdentity}
                onChange={(e) => editor.setGenderIdentity(e.target.value)}
                className="date2-input-base"
              >
                <option value="Woman">Woman</option>
                <option value="Man">Man</option>
                <option value="Non-binary">Non-binary</option>
                <option value="Transgender">Transgender</option>
                <option value="Genderfluid">Genderfluid</option>
                <option value="Agender">Agender</option>
                <option value="Prefer to self-describe">
                  Prefer to self-describe
                </option>
                <option value="Prefer not to say">Prefer not to say</option>
              </select>
              {editor.genderIdentity === "Prefer to self-describe" && (
                <input
                  type="text"
                  value={editor.customGenderIdentity}
                  onChange={(e) =>
                    editor.setCustomGenderIdentity(e.target.value)
                  }
                  placeholder="Self-describe gender"
                  className="date2-input-base mt-2"
                />
              )}
            </div>

            <div>
              <label
                htmlFor="pi-pronouns"
                className="mb-1 block text-xs font-semibold text-[var(--d2-ink)]"
              >
                Pronouns
              </label>
              <select
                id="pi-pronouns"
                value={editor.pronouns}
                onChange={(e) => editor.setPronouns(e.target.value)}
                className="date2-input-base"
              >
                <option value="She/Her">She/Her</option>
                <option value="He/Him">He/Him</option>
                <option value="They/Them">They/Them</option>
                <option value="Ask me">Ask me</option>
                <option value="Custom pronouns">Custom pronouns</option>
              </select>
              {editor.pronouns === "Custom pronouns" && (
                <input
                  type="text"
                  value={editor.customPronouns}
                  onChange={(e) => editor.setCustomPronouns(e.target.value)}
                  placeholder="Custom pronouns"
                  className="date2-input-base mt-2"
                />
              )}
            </div>

            <div>
              <label
                htmlFor="pi-orientation"
                className="mb-1 block text-xs font-semibold text-[var(--d2-ink)]"
              >
                Sexual Orientation
              </label>
              <select
                id="pi-orientation"
                value={editor.orientation}
                onChange={(e) => editor.setOrientation(e.target.value)}
                className="date2-input-base"
              >
                <option value="Straight">Straight</option>
                <option value="Gay">Gay</option>
                <option value="Lesbian">Lesbian</option>
                <option value="Bisexual">Bisexual</option>
                <option value="Pansexual">Pansexual</option>
                <option value="Queer">Queer</option>
                <option value="Asexual">Asexual</option>
                <option value="Questioning">Questioning</option>
                <option value="Prefer not to say">Prefer not to say</option>
              </select>
            </div>
          </div>
        </section>

        <section className="space-y-3 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5">
          <h2 className="text-base font-bold text-[var(--d2-ink)]">Sex</h2>
          <div
            role="radiogroup"
            aria-label="Sex"
            className="grid grid-cols-2 gap-2.5 sm:grid-cols-4"
          >
            {SEX_OPTIONS.map((opt) => {
              const selected = editor.sex === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => editor.setSex(opt.id)}
                  className={`flex min-h-[52px] items-center justify-center gap-2 rounded-[12px] border px-3 text-sm font-semibold transition-colors ${
                    selected
                      ? "border-[var(--d2-ink)] bg-[var(--d2-pale-lime)] text-[var(--d2-pale-lime-ink)]"
                      : "border-[var(--d2-hairline)] bg-[var(--d2-card)] text-[var(--d2-muted)] hover:bg-[var(--d2-muted-fill)]"
                  }`}
                >
                  <span>{opt.label}</span>
                  {selected && (
                    <Check className="h-4 w-4 text-[var(--d2-blue)]" />
                  )}
                </button>
              );
            })}
          </div>
        </section>

        <section className="space-y-3 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5">
          <h2 className="text-base font-bold text-[var(--d2-ink)]">
            Interested In
          </h2>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {DISCOVERY_PREFERENCE_OPTIONS.map((opt) => {
              const checked = editor.interestedIn.includes(opt.id);
              return (
                <label
                  key={opt.id}
                  className={`flex min-h-[56px] cursor-pointer items-center gap-3 rounded-[12px] border px-4 py-2.5 text-sm font-semibold transition-colors ${
                    checked
                      ? "border-[var(--d2-ink)] bg-[var(--d2-muted-fill)] text-[var(--d2-ink)]"
                      : "border-[var(--d2-hairline)] bg-[var(--d2-card)] text-[var(--d2-muted)]"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleInterestedIn(opt.id)}
                    className="h-4 w-4 accent-[var(--d2-ink)]"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[var(--d2-ink)]">
                      {opt.label}
                    </p>
                    <p className="text-[11px] font-normal text-[var(--d2-muted)]">
                      {opt.description}
                    </p>
                  </div>
                </label>
              );
            })}
          </div>
        </section>

        <section className="space-y-3 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5">
          <h2 className="text-base font-bold text-[var(--d2-ink)]">
            Profile Visibility
          </h2>
          <div className="space-y-2.5">
            {PROFILE_VISIBILITY_OPTIONS.map((opt) => {
              const enabled = editor.visibility[opt.key];
              return (
                <button
                  key={opt.key}
                  type="button"
                  role="switch"
                  aria-checked={enabled}
                  onClick={() =>
                    editor.setVisibility((prev) => ({
                      ...prev,
                      [opt.key]: !prev[opt.key],
                    }))
                  }
                  className="flex min-h-[60px] w-full items-center justify-between gap-3 rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-4 py-3 text-left hover:bg-[var(--d2-muted-fill)]"
                >
                  <div>
                    <p className="text-sm font-semibold text-[var(--d2-ink)]">
                      {opt.label}
                    </p>
                    <p className="text-xs text-[var(--d2-muted)]">
                      {opt.description}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-[8px] px-3 py-1 text-xs font-semibold ${
                      enabled
                        ? "bg-[var(--d2-blue-soft)] text-[var(--d2-blue)]"
                        : "border border-[var(--d2-hairline)] bg-[var(--d2-card)] text-[var(--d2-muted)]"
                    }`}
                  >
                    {enabled ? "On" : "Off"}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        <button
          type="submit"
          disabled={editor.saving}
          className="v2-btn-primary w-full"
        >
          <Save className="h-4 w-4" />
          <span>{editor.saving ? "Saving..." : "Save Personal Information"}</span>
        </button>
      </form>
    </AppShellV2>
  );
}

export function EditProfileScreen() {
  return (
    <OnboardingGuard requiredStage="completed">
      {({ user }) => <EditProfileContent user={user} />}
    </OnboardingGuard>
  );
}

export function PersonalInfoScreen() {
  return (
    <OnboardingGuard requiredStage="completed">
      {({ user }) => <PersonalInfoContent user={user} />}
    </OnboardingGuard>
  );
}
