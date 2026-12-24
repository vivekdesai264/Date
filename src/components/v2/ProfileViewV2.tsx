"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Check,
  CheckCircle2,
  Eye,
  PencilLine,
  Save,
  ShieldCheck,
  X,
} from "lucide-react";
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

function computeAge(dob?: string): number | null {
  if (!dob) return null;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age >= 18 && age <= 120 ? age : null;
}

function ProfileContent({ user }: { user?: AuthUser }) {
  const storageKey = `date2_v1_spectrum_${user?.id ?? "guest"}`;

  const [photos, setPhotos] = useState<string[]>([]);
  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [dob, setDob] = useState("2000-05-15");
  const [genderIdentity, setGenderIdentity] = useState("Non-binary");
  const [customGenderIdentity, setCustomGenderIdentity] = useState("");
  const [pronouns, setPronouns] = useState("They/Them");
  const [customPronouns, setCustomPronouns] = useState("");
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
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [profileLoadError, setProfileLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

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

    setLoadingProfile(true);
    setProfileLoadError(null);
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
      .catch((err) => {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setProfileLoadError("Some saved profile details could not be loaded.");
      })
      .finally(() => {
        setLoadingProfile(false);
      });

    return () => {
      controller.abort();
    };
  }, [loadInterests, storageKey, user?.username]);

  useEffect(() => {
    if (!previewOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPreviewOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [previewOpen]);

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

      setSaveMessage("Profile saved.");
    } catch {
      setSaveError("Could not save profile changes. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const headingName = displayName.trim() || user?.username || "Your Profile";
  const age = computeAge(dob);

  // Strength = 20% each for photos, bio, prompt, interests, personal info
  const strength = useMemo(() => {
    const checks = [
      { label: "Add at least one photo", done: photos.length > 0 },
      { label: "Write a short bio", done: bio.trim().length > 0 },
      {
        label: "Answer a profile prompt",
        done: Boolean(prompt && prompt.answer.trim().length > 0),
      },
      { label: "Pick your interests", done: selectedInterestIds.length > 0 },
      {
        label: "Complete personal info",
        done: Boolean(
          displayName.trim() && dob && sex && interestedIn.length > 0
        ),
      },
    ];
    const pct = checks.filter((c) => c.done).length * 20;
    const nextHint =
      checks.find((c) => !c.done)?.label ?? "Your profile is 100% complete.";
    return { pct, nextHint };
  }, [photos.length, bio, prompt, selectedInterestIds.length, displayName, dob, sex, interestedIn.length]);

  const resolvedInterestLabels = useMemo(() => {
    const map = new Map<string, string>();
    for (const cat of categories) {
      for (const tag of cat.tags) {
        map.set(tag.id, tag.label);
      }
    }
    return selectedInterestIds.map((id) => map.get(id) ?? id);
  }, [categories, selectedInterestIds]);

  const scrollToSection = (sectionId: string, focusId?: string) => {
    const el = document.getElementById(sectionId);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
    if (focusId) {
      const target = document.getElementById(focusId);
      target?.focus();
    }
  };

  return (
    <AppShellV2
      activeNav="profile"
      topBarTitle="Profile"
      eyebrow="YOUR SPACE"
      title="Profile"
      subtitle="Make it feel like you."
      headerRightSlot={
        <button
          type="submit"
          form="profile-edit-form"
          disabled={saving}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-[12px] bg-[var(--d2-lime)] px-4 text-xs font-bold text-[var(--d2-ink-on-lime)] transition-colors hover:bg-[var(--d2-lime-hover)] disabled:opacity-50"
        >
          <Save className="h-3.5 w-3.5" />
          <span>{saving ? "Saving..." : "Save Profile"}</span>
        </button>
      }
    >
      <div className="space-y-6">
        {profileLoadError && (
          <div className="rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-warning-soft)] px-4 py-3 text-xs font-semibold text-[var(--d2-warning)]">
            {profileLoadError}
          </div>
        )}

        {saveMessage && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] px-4 py-3 text-xs font-semibold text-[var(--d2-pale-lime-ink)]"
          >
            {saveMessage}
          </div>
        )}

        {saveError && (
          <div
            role="alert"
            className="rounded-[14px] border border-[var(--d2-danger)] bg-[var(--d2-danger-soft)] px-4 py-3 text-xs font-semibold text-[var(--d2-danger)]"
          >
            {saveError}
          </div>
        )}

        {/* Top Summary Layout: Identity + Prompt + Preview on left; Strength + Interests on right */}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Left Column */}
          <div className="min-w-0 space-y-4 lg:col-span-7">
            {/* Lime Identity Card */}
            <section className="flex flex-col gap-4 rounded-[20px] bg-[var(--d2-lime)] p-5 text-[var(--d2-ink-on-lime)] sm:flex-row sm:items-center sm:p-6">
              {photos[0] ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={photos[0]}
                  alt={headingName}
                  className="h-24 w-24 shrink-0 rounded-[16px] border-2 border-[var(--d2-card)] object-cover sm:h-28 sm:w-28"
                />
              ) : (
                <div className="flex h-24 w-24 shrink-0 items-center justify-center rounded-[16px] border-2 border-[var(--d2-card)] bg-[var(--d2-card)] text-2xl font-bold text-[var(--d2-ink)] sm:h-28 sm:w-28">
                  {headingName.slice(0, 1).toUpperCase()}
                </div>
              )}

              <div className="min-w-0 flex-1 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-[var(--d2-ink-on-lime)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.06em] text-[var(--d2-lime)]">
                    THIS IS YOU
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--d2-card)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--d2-ink)]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[var(--d2-blue)]" />
                    <span>Verified</span>
                  </span>
                </div>

                <div>
                  <h2 className="truncate text-2xl font-bold tracking-[-0.02em] text-[var(--d2-ink-on-lime)]">
                    {headingName}
                    {age ? `, ${age}` : ""}
                  </h2>
                  <p className="mt-0.5 text-xs font-medium text-[var(--d2-ink-on-lime)] opacity-80">
                    {pronouns} · {orientation} · {connectionIntent}
                  </p>
                </div>

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() =>
                      scrollToSection("profile-edit-form", "profile-name")
                    }
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] bg-[var(--d2-card)] px-3.5 text-xs font-bold text-[var(--d2-ink)] transition-opacity hover:opacity-90"
                  >
                    <PencilLine className="h-3.5 w-3.5" />
                    <span>Edit profile</span>
                  </button>
                </div>
              </div>
            </section>

            {/* Prompt Card */}
            {prompt ? (
              <section className="rounded-[18px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--d2-pale-lime-muted)]">
                      {prompt.question.toUpperCase()} ·{" "}
                      {prompt.showOnProfile ? "VISIBLE" : "HIDDEN"}
                    </p>
                    <p className="mt-1.5 text-base font-semibold leading-snug text-[var(--d2-pale-lime-ink)]">
                      {prompt.answer}
                    </p>
                  </div>
                  <Link
                    href="/profile/prompts"
                    className="inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-3 text-xs font-semibold text-[var(--d2-ink)] hover:bg-[var(--d2-muted-fill)]"
                  >
                    <PencilLine className="h-3.5 w-3.5" />
                    <span>Edit prompt</span>
                  </Link>
                </div>
              </section>
            ) : (
              <Link
                href="/profile/prompts"
                className="flex min-h-[64px] items-center justify-between rounded-[18px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] px-5 py-4 text-sm font-semibold text-[var(--d2-pale-lime-ink)] hover:opacity-90"
              >
                <span>Add a profile prompt</span>
                <ArrowUpRight className="h-4 w-4" />
              </Link>
            )}

            {/* Preview Profile Button Row */}
            <button
              type="button"
              onClick={() => setPreviewOpen(true)}
              className="flex min-h-[52px] w-full items-center justify-between rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-5 py-3 text-left transition-colors hover:bg-[var(--d2-muted-fill)]"
            >
              <span className="flex items-center gap-2.5 text-sm font-semibold text-[var(--d2-ink)]">
                <Eye className="h-4 w-4 text-[var(--d2-muted)]" />
                <span>Preview profile</span>
              </span>
              <ArrowUpRight className="h-4 w-4 text-[var(--d2-muted)]" />
            </button>
          </div>

          {/* Right Side Column: Profile Strength + Interests */}
          <div className="min-w-0 space-y-4 lg:col-span-5">
            {/* Profile Strength */}
            <section className="rounded-[18px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[var(--d2-ink)]">
                  Profile strength
                </h3>
                <span className="text-sm font-bold tabular-nums text-[var(--d2-ink)]">
                  {loadingProfile ? "—" : `${strength.pct}%`}
                </span>
              </div>
              <div
                role="progressbar"
                aria-valuenow={strength.pct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Profile strength"
                className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--d2-muted-fill)]"
              >
                <div
                  className="h-full rounded-full bg-[var(--d2-blue)] transition-all duration-300"
                  style={{ width: `${strength.pct}%` }}
                />
              </div>
              <p className="mt-2.5 text-xs text-[var(--d2-muted)]">
                {strength.nextHint}
              </p>
            </section>

            {/* Interests Summary Card */}
            <section className="rounded-[18px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-[var(--d2-ink)]">
                  Interests
                </h3>
                <button
                  type="button"
                  onClick={() => scrollToSection("profile-interests-section")}
                  className="text-xs font-semibold text-[var(--d2-blue)] hover:underline"
                >
                  Edit
                </button>
              </div>
              {resolvedInterestLabels.length === 0 ? (
                <p className="mt-3 text-xs text-[var(--d2-muted)]">
                  No interests selected yet. Pick a few below to improve matches.
                </p>
              ) : (
                <div className="mt-3 flex flex-wrap gap-2">
                  {resolvedInterestLabels.map((label) => (
                    <span
                      key={label}
                      className="rounded-full bg-[var(--d2-muted-fill)] px-3 py-1 text-xs font-semibold text-[var(--d2-ink)]"
                    >
                      {label}
                    </span>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>

        {/* Full Editable Profile Form */}
        <form
          id="profile-edit-form"
          onSubmit={(e) => void handleSaveProfile(e)}
          className="space-y-5"
        >
          {/* Photos */}
          <section className="space-y-3 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5">
            <div>
              <h3 className="text-base font-bold text-[var(--d2-ink)]">
                Profile Photos
              </h3>
              <p className="text-xs text-[var(--d2-muted)]">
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
          <section className="space-y-4 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5">
            <h3 className="text-base font-bold text-[var(--d2-ink)]">
              Name, Bio &amp; Personal Info
            </h3>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="profile-name"
                  className="mb-1 block text-xs font-semibold text-[var(--d2-ink)]"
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
                  className="mb-1 block text-xs font-semibold text-[var(--d2-ink)]"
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
                className="mb-1 block text-xs font-semibold text-[var(--d2-ink)]"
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

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label
                  htmlFor="profile-gender-identity"
                  className="mb-1 block text-xs font-semibold text-[var(--d2-ink)]"
                >
                  Gender Identity
                </label>
                <select
                  id="profile-gender-identity"
                  value={genderIdentity}
                  onChange={(e) => setGenderIdentity(e.target.value)}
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
                {genderIdentity === "Prefer to self-describe" && (
                  <input
                    type="text"
                    value={customGenderIdentity}
                    onChange={(e) => setCustomGenderIdentity(e.target.value)}
                    placeholder="Self-describe gender"
                    className="date2-input-base mt-2"
                  />
                )}
              </div>

              <div>
                <label
                  htmlFor="profile-pronouns"
                  className="mb-1 block text-xs font-semibold text-[var(--d2-ink)]"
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
                  <option value="Custom pronouns">Custom pronouns</option>
                </select>
                {pronouns === "Custom pronouns" && (
                  <input
                    type="text"
                    value={customPronouns}
                    onChange={(e) => setCustomPronouns(e.target.value)}
                    placeholder="Custom pronouns (e.g. ze/zir)"
                    className="date2-input-base mt-2"
                  />
                )}
              </div>

              <div>
                <label
                  htmlFor="profile-orientation"
                  className="mb-1 block text-xs font-semibold text-[var(--d2-ink)]"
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
                  <option value="Questioning">Questioning</option>
                  <option value="Prefer not to say">Prefer not to say</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="profile-intent"
                  className="mb-1 block text-xs font-semibold text-[var(--d2-ink)]"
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
          <section className="space-y-3 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5">
            <div>
              <h3 className="text-base font-bold text-[var(--d2-ink)]">Sex</h3>
              <p className="text-xs text-[var(--d2-muted)]">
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

          {/* Interested In Checkboxes */}
          <section className="space-y-3 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5">
            <div>
              <h3 className="text-base font-bold text-[var(--d2-ink)]">
                Interested In
              </h3>
              <p className="text-xs text-[var(--d2-muted)]">
                Choose one or more groups you’d like to connect with.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              {DISCOVERY_PREFERENCE_OPTIONS.map((opt) => {
                const checked = interestedIn.includes(opt.id);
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

          {/* Profile Visibility */}
          <section className="space-y-3 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5">
            <h3 className="text-base font-bold text-[var(--d2-ink)]">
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

          {/* Searchable, Categorized, Reorderable Interest Tags */}
          <section
            id="profile-interests-section"
            className="rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5"
          >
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
            className="v2-btn-primary w-full"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? "Saving changes..." : "Save Profile Changes"}</span>
          </button>
        </form>

        {/* Read-only Profile Preview Modal */}
        {previewOpen && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Profile preview"
            onClick={() => setPreviewOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--d2-scrim)] p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-[22px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] text-[var(--d2-ink)] shadow-xl"
            >
              <div className="relative aspect-[16/10] w-full bg-[var(--d2-muted-fill)]">
                {photos[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={photos[0]}
                    alt={headingName}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-4xl font-bold text-[var(--d2-ink)]">
                    {headingName.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  aria-label="Close preview"
                  className="absolute right-4 top-4 inline-flex h-10 w-10 items-center justify-center rounded-full bg-[var(--d2-scrim)] text-[var(--d2-on-dark)] hover:opacity-90"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-4 p-6">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-xl font-bold text-[var(--d2-ink)]">
                      {headingName}
                      {age ? `, ${age}` : ""}
                    </h3>
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--d2-lime)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--d2-ink-on-lime)]">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      Verified
                    </span>
                  </div>
                  <p className="mt-1 text-xs font-medium text-[var(--d2-muted)]">
                    {pronouns} · {orientation} · {connectionIntent}
                  </p>
                </div>

                {bio.trim() ? (
                  <p className="text-sm leading-relaxed text-[var(--d2-ink)]">
                    {bio}
                  </p>
                ) : (
                  <p className="text-xs italic text-[var(--d2-muted)]">
                    No bio added yet.
                  </p>
                )}

                {prompt && prompt.showOnProfile && prompt.answer.trim() && (
                  <div className="rounded-[14px] bg-[var(--d2-pale-lime)] p-4">
                    <p className="text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--d2-pale-lime-muted)]">
                      {prompt.question}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-[var(--d2-pale-lime-ink)]">
                      {prompt.answer}
                    </p>
                  </div>
                )}

                {resolvedInterestLabels.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {resolvedInterestLabels.map((label) => (
                      <span
                        key={label}
                        className="rounded-full bg-[var(--d2-muted-fill)] px-3 py-1 text-xs font-semibold text-[var(--d2-ink)]"
                      >
                        {label}
                      </span>
                    ))}
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setPreviewOpen(false)}
                  className="v2-btn-secondary w-full"
                >
                  Close preview
                </button>
              </div>
            </div>
          </div>
        )}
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
