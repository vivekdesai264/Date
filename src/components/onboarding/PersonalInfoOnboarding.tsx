"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ChevronLeft, Plus } from "lucide-react";
import { StatusBanner } from "@/components/auth/StatusBanner";
import {
  DEFAULT_VISIBILITY_SETTINGS,
  DISCOVERY_PREFERENCE_OPTIONS,
  SEX_OPTIONS,
  type DiscoveryPreferenceId,
  type ProfileVisibilitySettings,
  type SexOptionId,
} from "@/lib/profile/personalInfoConfig";
import {
  readSavedProfilePhotos,
  writeSavedProfilePhotos,
} from "@/lib/profile/photoStorage";
import {
  purgeStaleDemoSeed,
  readDate2Storage,
  writeDate2Storage,
} from "@/lib/storage/date2Storage";
import {
  readDiscoveryPreferencesV2,
  writeDiscoveryPreferencesV2,
  type DateIntentionOption,
} from "@/lib/v2/date2V2State";
import type { AuthUser } from "@/services/auth/types";
import {
  ProfileServiceError,
  profileService,
  type InterestCategory,
} from "@/services/profile/profileService";
import { OnboardingLayout } from "./OnboardingLayout";
import { ProfilePhotoManager } from "./ProfilePhotoManager";
import { ProfilePreviewCard } from "./ProfilePreviewCard";

const V2_INTEREST_GROUPS = [
  {
    name: "Food & Cafes",
    tags: [
      { id: "coffee", label: "Coffee" },
      { id: "baking", label: "Baking" },
      { id: "street-food", label: "Street food" },
    ],
  },
  {
    name: "Music, Movies & Gaming",
    tags: [
      { id: "live-music", label: "Live music" },
      { id: "indie-films", label: "Indie films" },
      { id: "co-op-games", label: "Co-op games" },
    ],
  },
  {
    name: "Travel, Outdoors & Sports",
    tags: [
      { id: "road-trips", label: "Road trips" },
      { id: "hiking", label: "Hiking" },
      { id: "badminton", label: "Badminton" },
    ],
  },
  {
    name: "Art",
    tags: [
      { id: "pottery", label: "Pottery" },
      { id: "photography", label: "Photography" },
      { id: "sketching", label: "Sketching" },
    ],
  },
] as const;

const MEET_OPTIONS: readonly {
  id: DiscoveryPreferenceId;
  label: string;
}[] = [
  { id: "MEN", label: "Male" },
  { id: "WOMEN", label: "Female" },
  { id: "TRANS", label: "Trans" },
  { id: "OTHERS", label: "Others" },
] as const;

const GENDER_IDENTITY_OPTIONS = [
  "Woman",
  "Man",
  "Non-binary",
  "Transgender",
  "Genderfluid",
  "Agender",
  "Prefer to self-describe",
  "Prefer not to say",
] as const;

const PRONOUN_OPTIONS = [
  "She/Her",
  "He/Him",
  "They/Them",
  "Ask me",
  "Custom pronouns",
] as const;

const ORIENTATION_OPTIONS = [
  "Straight",
  "Queer",
  "Bisexual",
  "Pansexual",
  "Gay",
  "Lesbian",
  "Asexual",
  "Questioning",
  "Prefer to self-describe",
  "Prefer not to say",
] as const;

const CONNECTION_PREFERENCE_OPTIONS = [
  "Dating",
  "Long-term relationship",
  "Casual dating",
  "Platonic friendship",
  "Social companionship",
] as const;

interface PersonalInfoOnboardingProps {
  user?: AuthUser;
}

export function PersonalInfoOnboarding({ user }: PersonalInfoOnboardingProps) {
  const router = useRouter();

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [sex, setSex] = useState<SexOptionId | null>(null);
  const [interestedIn, setInterestedIn] = useState<DiscoveryPreferenceId[]>([]);
  const [visibility, setVisibility] = useState<ProfileVisibilitySettings>(
    DEFAULT_VISIBILITY_SETTINGS
  );
  const [selectedInterestIds, setSelectedInterestIds] = useState<string[]>([
    "coffee",
    "live-music",
    "hiking",
  ]);
  const [photos, setPhotos] = useState<string[]>([]);
  const [firstName, setFirstName] = useState("");
  const [shortBio, setShortBio] = useState("");
  const [dob, setDob] = useState("2000-05-15");
  const [dobError, setDobError] = useState<string | null>(null);
  const [genderIdentity, setGenderIdentity] = useState("Non-binary");
  const [customGenderIdentity, setCustomGenderIdentity] = useState("");
  const [pronouns, setPronouns] = useState("They/Them");
  const [customPronouns, setCustomPronouns] = useState("");
  const [orientation, setOrientation] = useState("Queer");
  const [customOrientation, setCustomOrientation] = useState("");
  const [connectionIntent, setConnectionIntent] =
    useState<DateIntentionOption>("Open to both");
  const [connectionPreferences, setConnectionPreferences] = useState<string[]>([
    "Dating",
  ]);
  const [distanceKm, setDistanceKm] = useState(15);
  const [ageMin, setAgeMin] = useState(23);
  const [ageMax, setAgeMax] = useState(31);
  const [interestSearch, setInterestSearch] = useState("");

  const [categories, setCategories] = useState<InterestCategory[]>([]);
  const [sexError, setSexError] = useState<string | null>(null);
  const [discoveryError, setDiscoveryError] = useState<string | null>(null);
  const [interestsError, setInterestsError] = useState<string | null>(null);
  const [isCompleting, setIsCompleting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const loadInterests = useCallback(async (signal?: AbortSignal) => {
    try {
      const response = await profileService.getInterests(signal);
      setCategories(response.categories);
    } catch {
      // Fallback to V2 groups
    }
  }, []);

  useEffect(() => {
    purgeStaleDemoSeed();
    const controller = new AbortController();
    void loadInterests(controller.signal);

    const localPhotos = readSavedProfilePhotos();
    if (localPhotos.length > 0) {
      setPhotos(localPhotos);
    }

    const savedSpectrum = readDate2Storage<{
      firstName?: string;
      shortBio?: string;
      dob?: string;
      genderIdentity?: string;
      customGenderIdentity?: string;
      pronouns?: string;
      customPronouns?: string;
      orientation?: string;
      customOrientation?: string;
      connectionIntent?: DateIntentionOption;
      connectionPreferences?: string[];
    } | null>(`date2_v1_spectrum_${user?.id ?? "guest"}`, null);
    if (savedSpectrum) {
      if (savedSpectrum.firstName) setFirstName(savedSpectrum.firstName);
      if (savedSpectrum.shortBio) setShortBio(savedSpectrum.shortBio);
      if (savedSpectrum.dob) setDob(savedSpectrum.dob);
      if (savedSpectrum.genderIdentity) {
        setGenderIdentity(savedSpectrum.genderIdentity);
      }
      if (savedSpectrum.customGenderIdentity) {
        setCustomGenderIdentity(savedSpectrum.customGenderIdentity);
      }
      if (savedSpectrum.pronouns) setPronouns(savedSpectrum.pronouns);
      if (savedSpectrum.customPronouns) {
        setCustomPronouns(savedSpectrum.customPronouns);
      }
      if (savedSpectrum.orientation) setOrientation(savedSpectrum.orientation);
      if (savedSpectrum.customOrientation) {
        setCustomOrientation(savedSpectrum.customOrientation);
      }
      if (savedSpectrum.connectionIntent) {
        setConnectionIntent(savedSpectrum.connectionIntent);
      }
      if (
        Array.isArray(savedSpectrum.connectionPreferences) &&
        savedSpectrum.connectionPreferences.length > 0
      ) {
        setConnectionPreferences(savedSpectrum.connectionPreferences);
      }
    }

    const savedPrefs = readDiscoveryPreferencesV2();
    setDistanceKm(savedPrefs.distanceKm);
    setAgeMin(savedPrefs.ageMin);
    setAgeMax(savedPrefs.ageMax);

    profileService
      .getPersonalInfo(controller.signal)
      .then((saved) => {
        if (!saved?.personalInfo) return;
        setSex(saved.personalInfo.sex);
        setInterestedIn(saved.personalInfo.interestedIn);
        setVisibility(saved.personalInfo.visibility);
        if (saved.personalInfo.interests.length > 0) {
          setSelectedInterestIds(saved.personalInfo.interests);
        }
        if (saved.personalInfo.photos && saved.personalInfo.photos.length > 0) {
          setPhotos(saved.personalInfo.photos);
          writeSavedProfilePhotos(saved.personalInfo.photos);
        }
      })
      .catch(() => {
        // Non-blocking preload
      });

    return () => controller.abort();
  }, [loadInterests, user?.id]);

  const handlePhotosChange = (nextPhotos: string[]) => {
    setPhotos(nextPhotos);
    writeSavedProfilePhotos(nextPhotos);
  };

  const toggleMeetOption = (id: DiscoveryPreferenceId) => {
    setDiscoveryError(null);
    setInterestedIn((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleInterest = (id: string) => {
    setInterestsError(null);
    setSelectedInterestIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleContinueStep1 = () => {
    setSubmitError(null);
    if (!sex) {
      setSexError("Choose one option for your profile.");
      return;
    }
    setStep(2);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleContinueStep2 = () => {
    setSubmitError(null);
    if (interestedIn.length === 0) {
      setDiscoveryError("Choose one or more options to continue.");
      return;
    }
    setStep(3);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleContinueStep3 = () => {
    setSubmitError(null);
    if (selectedInterestIds.length < 3) {
      setInterestsError("Pick at least 3 interests to get started.");
      return;
    }
    setStep(4);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleCompleteProfile = async () => {
    if (isCompleting) return;
    setSubmitError(null);

    if (!sex) {
      setStep(1);
      return;
    }
    if (interestedIn.length === 0) {
      setStep(2);
      return;
    }
    if (selectedInterestIds.length < 3) {
      setStep(3);
      return;
    }

    const resolvedPronouns =
      pronouns === "Custom pronouns" && customPronouns.trim()
        ? customPronouns.trim()
        : pronouns;
    const resolvedGender =
      genderIdentity === "Prefer to self-describe" &&
      customGenderIdentity.trim()
        ? customGenderIdentity.trim()
        : genderIdentity;
    const resolvedOrientation =
      orientation === "Prefer to self-describe" && customOrientation.trim()
        ? customOrientation.trim()
        : orientation;

    setIsCompleting(true);
    writeDate2Storage(`date2_v1_spectrum_${user?.id ?? "guest"}`, {
      firstName,
      shortBio,
      dob,
      genderIdentity: resolvedGender,
      customGenderIdentity,
      pronouns: resolvedPronouns,
      customPronouns,
      orientation: resolvedOrientation,
      customOrientation,
      connectionIntent,
      connectionPreferences,
    });
    const currentPrefs = readDiscoveryPreferencesV2();
    writeDiscoveryPreferencesV2({
      ...currentPrefs,
      distanceKm,
      ageMin,
      ageMax,
      dateIntention: connectionIntent,
    });

    try {
      const response = await profileService.savePersonalInfo({
        sex,
        interestedIn,
        interests: selectedInterestIds,
        visibility,
        photos,
        completeOnboarding: true,
      });

      if (response.profileCompleted) {
        router.push("/onboarding/complete");
      } else {
        setSubmitError(
          response.message ||
            "Profile was not marked complete. Please review and try again."
        );
      }
    } catch (err) {
      setSubmitError(
        err instanceof ProfileServiceError
          ? err.message
          : "Unable to save your personal information. Your selections are preserved."
      );
    } finally {
      setIsCompleting(false);
    }
  };

  const mergedCategories: InterestCategory[] = useMemo(() => {
    const v2Mapped: InterestCategory[] = V2_INTEREST_GROUPS.map((g, idx) => ({
      id: `v2-${idx}`,
      name: g.name,
      tags: g.tags.map((t) => ({
        id: t.id,
        label: t.label,
        categoryId: `v2-${idx}`,
      })),
    }));
    return categories.length > 0 ? [...v2Mapped, ...categories] : v2Mapped;
  }, [categories]);

  const layoutStep: 1 | 2 | 3 | 4 = step;
  const sexLabel = SEX_OPTIONS.find((opt) => opt.id === sex)?.label ?? "";
  const discoveryLabels = DISCOVERY_PREFERENCE_OPTIONS.filter((opt) =>
    interestedIn.includes(opt.id)
  ).map((opt) => opt.label);

  return (
    <OnboardingLayout currentStep={layoutStep}>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start lg:gap-8">
        {/* Main Card */}
        <div className="rounded-[24px] border border-[var(--line)] bg-[var(--white)] p-6 sm:p-8 lg:col-span-7">
          {submitError && (
            <div className="mb-5">
              <StatusBanner variant="error" message={submitError} />
            </div>
          )}

          {/* PAGE 18: ABOUT YOU · 1 OF 3 — How do you identify? */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">
                    ABOUT YOU
                  </p>
                  <span className="text-[11px] font-bold tracking-[0.06em] text-[var(--blue)]">
                    01 / 04
                  </span>
                </div>
                <h2 className="mt-1.5 text-[28px] font-extrabold leading-tight tracking-[-0.02em] text-[var(--ink)] sm:text-[32px]">
                  How do you identify?
                </h2>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Choose one option for your profile.
                </p>
              </div>

              <div className="space-y-3" role="radiogroup" aria-label="How do you identify?">
                {SEX_OPTIONS.map((option) => {
                  const selected = sex === option.id;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => {
                        setSex(option.id);
                        setSexError(null);
                      }}
                      className={`flex min-h-[60px] w-full items-center justify-between rounded-[12px] border px-5 py-3.5 text-left transition-colors ${
                        selected
                          ? "border-[var(--ink)] bg-[var(--lime-soft)]"
                          : "border-[var(--line)] bg-[var(--sage)] hover:bg-[var(--lime-soft)]/60"
                      }`}
                    >
                      <div>
                        <p className="text-base font-bold text-[var(--ink)]">
                          {option.label}
                        </p>
                        <p className="text-xs text-[var(--muted)]">
                          {selected ? "Selected" : "Select option"}
                        </p>
                      </div>
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                          selected
                            ? "border-[var(--ink)] bg-[var(--lime)]"
                            : "border-[var(--muted)] bg-[var(--white)]"
                        }`}
                      >
                        {selected && (
                          <span className="h-2 w-2 rounded-full bg-[var(--ink)]" />
                        )}
                      </span>
                    </button>
                  );
                })}
              </div>

              {sexError && (
                <p role="alert" className="text-xs font-semibold text-[var(--pink)]">
                  {sexError}
                </p>
              )}

              {/* DOB (18+ Check) & Pronouns */}
              <div className="grid grid-cols-1 gap-4 rounded-[16px] border border-[var(--line)] bg-[var(--sage)] p-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--ink)]">
                    Date of Birth (18+)
                  </label>
                  <input
                    type="date"
                    value={dob}
                    onChange={(e) => {
                      const val = e.target.value;
                      setDob(val);
                      if (val) {
                        const birth = new Date(val);
                        const age =
                          (Date.now() - birth.getTime()) /
                          (1000 * 60 * 60 * 24 * 365.25);
                        setDobError(
                          age < 18
                            ? "You must be at least 18 years old to join DaTe²."
                            : null
                        );
                      }
                    }}
                    className="min-h-[48px] w-full rounded-[12px] border border-[var(--line)] bg-white px-3 text-sm text-[var(--ink)]"
                  />
                  {dobError && (
                    <p role="alert" className="mt-1 text-xs font-semibold text-[var(--pink)]">
                      {dobError}
                    </p>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--ink)]">
                    Pronouns
                  </label>
                  <div className="flex flex-wrap gap-1.5">
                    {PRONOUN_OPTIONS.map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => setPronouns(p)}
                        className={`min-h-[40px] rounded-full border px-3 text-xs font-semibold ${
                          pronouns === p
                            ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                            : "border-[var(--line)] bg-white text-[var(--ink)]"
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                  {pronouns === "Custom pronouns" && (
                    <input
                      type="text"
                      value={customPronouns}
                      onChange={(e) => setCustomPronouns(e.target.value)}
                      placeholder="Enter your pronouns (e.g. ze/zir)"
                      className="mt-2 min-h-[44px] w-full rounded-[12px] border border-[var(--line)] bg-white px-3 text-xs text-[var(--ink)]"
                    />
                  )}
                </div>
              </div>

              {/* Gender Identity */}
              <div className="space-y-2.5 rounded-[16px] border border-[var(--line)] bg-[var(--sage)] p-4">
                <p className="text-xs font-semibold text-[var(--ink)]">
                  Gender identity
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {GENDER_IDENTITY_OPTIONS.map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGenderIdentity(g)}
                      className={`min-h-[40px] rounded-full border px-3 text-xs font-semibold ${
                        genderIdentity === g
                          ? "border-[var(--ink)] bg-[var(--lime-soft)] text-[var(--ink)]"
                          : "border-[var(--line)] bg-white text-[var(--ink)]"
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
                {genderIdentity === "Prefer to self-describe" && (
                  <input
                    type="text"
                    value={customGenderIdentity}
                    onChange={(e) => setCustomGenderIdentity(e.target.value)}
                    placeholder="Self-describe your gender identity"
                    className="min-h-[44px] w-full rounded-[12px] border border-[var(--line)] bg-white px-3 text-xs text-[var(--ink)]"
                  />
                )}
              </div>

              {/* Show on my profile toggle */}
              <button
                type="button"
                onClick={() =>
                  setVisibility((prev) => ({
                    ...prev,
                    showSexOnProfile: !prev.showSexOnProfile,
                  }))
                }
                className="flex min-h-[64px] w-full items-center justify-between rounded-[16px] border border-[var(--line)] bg-white px-5 py-3.5 text-left transition-colors hover:bg-[var(--sage)]"
              >
                <div>
                  <p className="text-sm font-semibold text-[var(--ink)]">
                    Show on my profile
                  </p>
                  <p className="text-xs text-[var(--muted)]">
                    You can change this in Settings
                  </p>
                </div>
                <span
                  className={`rounded-[8px] px-3 py-1 text-xs font-semibold ${
                    visibility.showSexOnProfile
                      ? "bg-[var(--lime-soft)] text-[var(--ink)]"
                      : "bg-[var(--sage)] text-[var(--muted)]"
                  }`}
                >
                  {visibility.showSexOnProfile ? "On" : "Off"}
                </span>
              </button>

              <button
                type="button"
                onClick={handleContinueStep1}
                className="v2-btn-primary w-full"
              >
                Continue
              </button>
            </div>
          )}

          {/* PAGE 19: ABOUT YOU · 2 OF 3 — Who would you meet? */}
          {step === 2 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[8px] px-2.5 text-xs font-semibold text-[var(--muted)] hover:bg-[var(--sage)] hover:text-[var(--ink)]"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Back</span>
                </button>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">
                    ABOUT YOU
                  </p>
                  <span className="text-[11px] font-bold tracking-[0.06em] text-[var(--blue)]">
                    02 / 04
                  </span>
                </div>
                <h2 className="mt-1.5 text-[28px] font-extrabold leading-tight tracking-[-0.02em] text-[var(--ink)] sm:text-[32px]">
                  Who would you meet?
                </h2>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Choose one or more options.
                </p>
              </div>

              <div className="space-y-3">
                {MEET_OPTIONS.map((opt) => {
                  const selected = interestedIn.includes(opt.id);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => toggleMeetOption(opt.id)}
                      className={`flex min-h-[60px] w-full items-center justify-between rounded-[12px] border px-5 py-3.5 text-left transition-colors ${
                        selected
                          ? "border-[var(--ink)] bg-[var(--lime-soft)]"
                          : "border-[var(--line)] bg-[var(--sage)] hover:bg-[var(--lime-soft)]/60"
                      }`}
                    >
                      <div>
                        <p className="text-base font-bold text-[var(--ink)]">
                          {opt.label}
                        </p>
                        <p className="text-xs text-[var(--muted)]">
                          {selected ? "Selected" : "Select option"}
                        </p>
                      </div>
                      {selected ? (
                        <Check className="h-5 w-5 text-[var(--ink)]" />
                      ) : (
                        <Plus className="h-5 w-5 text-[var(--muted)]" />
                      )}
                    </button>
                  );
                })}
              </div>

              {discoveryError && (
                <p role="alert" className="text-xs font-semibold text-[var(--pink)]">
                  {discoveryError}
                </p>
              )}

              {/* Orientation, Connection Intent & Distance/Age Sliders */}
              <div className="space-y-4 rounded-[16px] border border-[var(--line)] bg-[var(--sage)] p-4">
                <div>
                  <p className="mb-2 text-xs font-semibold text-[var(--ink)]">
                    Orientation
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {ORIENTATION_OPTIONS.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setOrientation(opt)}
                        className={`min-h-[40px] rounded-full border px-3.5 text-xs font-semibold ${
                          orientation === opt
                            ? "border-[var(--ink)] bg-[var(--ink)] text-white"
                            : "border-[var(--line)] bg-white text-[var(--ink)]"
                        }`}
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                  {orientation === "Prefer to self-describe" && (
                    <input
                      type="text"
                      value={customOrientation}
                      onChange={(e) => setCustomOrientation(e.target.value)}
                      placeholder="Self-describe your orientation"
                      className="mt-2 min-h-[44px] w-full rounded-[12px] border border-[var(--line)] bg-white px-3 text-xs text-[var(--ink)]"
                    />
                  )}
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold text-[var(--ink)]">
                    Connection Intent
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {(["Long-term", "Short-term", "Open to both"] as const).map(
                      (intent) => (
                        <button
                          key={intent}
                          type="button"
                          onClick={() => setConnectionIntent(intent)}
                          className={`min-h-[40px] rounded-full border px-3.5 text-xs font-semibold ${
                            connectionIntent === intent
                              ? "border-[var(--ink)] bg-[var(--lime-soft)] text-[var(--ink)]"
                              : "border-[var(--line)] bg-white text-[var(--ink)]"
                          }`}
                        >
                          {intent}
                        </button>
                      )
                    )}
                  </div>
                </div>

                <div>
                  <p className="mb-2 text-xs font-semibold text-[var(--ink)]">
                    Relationship preferences (select all that apply)
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {CONNECTION_PREFERENCE_OPTIONS.map((pref) => {
                      const active = connectionPreferences.includes(pref);
                      return (
                        <button
                          key={pref}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            setConnectionPreferences((prev) =>
                              prev.includes(pref)
                                ? prev.filter((item) => item !== pref)
                                : [...prev, pref]
                            )
                          }
                          className={`min-h-[40px] rounded-full border px-3.5 text-xs font-semibold ${
                            active
                              ? "border-[var(--ink)] bg-[var(--lime-soft)] text-[var(--ink)]"
                              : "border-[var(--line)] bg-white text-[var(--ink)]"
                          }`}
                        >
                          {pref}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold text-[var(--ink)]">
                      <span>Max distance</span>
                      <span>{distanceKm} km</span>
                    </div>
                    <input
                      type="range"
                      min={2}
                      max={100}
                      value={distanceKm}
                      onChange={(e) => setDistanceKm(Number(e.target.value))}
                      className="mt-1.5 w-full accent-[var(--ink)]"
                    />
                  </div>
                  <div>
                    <div className="flex items-center justify-between text-xs font-semibold text-[var(--ink)]">
                      <span>Age range</span>
                      <span>
                        {ageMin}–{ageMax}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <input
                        type="range"
                        min={18}
                        max={ageMax - 1}
                        value={ageMin}
                        onChange={(e) => setAgeMin(Number(e.target.value))}
                        className="w-full accent-[var(--ink)]"
                      />
                      <input
                        type="range"
                        min={ageMin + 1}
                        max={65}
                        value={ageMax}
                        onChange={(e) => setAgeMax(Number(e.target.value))}
                        className="w-full accent-[var(--blue)]"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={handleContinueStep2}
                className="v2-btn-primary w-full"
              >
                Continue
              </button>
            </div>
          )}

          {/* PAGE 20: ABOUT YOU · 3 OF 3 — What's your thing? */}
          {step === 3 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[8px] px-2.5 text-xs font-semibold text-[var(--muted)] hover:bg-[var(--sage)] hover:text-[var(--ink)]"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Back</span>
                </button>
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">
                    ABOUT YOU
                  </p>
                  <span className="text-[11px] font-bold tracking-[0.06em] text-[var(--blue)]">
                    03 / 04
                  </span>
                </div>
                <h2 className="mt-1.5 text-[28px] font-extrabold leading-tight tracking-[-0.02em] text-[var(--ink)] sm:text-[32px]">
                  What’s your thing?
                </h2>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Pick at least 3 interests to get started.
                </p>
              </div>

              <input
                type="text"
                value={interestSearch}
                onChange={(e) => setInterestSearch(e.target.value)}
                placeholder="Search interests (e.g. Coffee, Hiking, Pottery)..."
                className="date2-input-base"
              />

              <div className="space-y-5">
                {V2_INTEREST_GROUPS.map((group) => {
                  const filteredTags = group.tags.filter((tag) =>
                    tag.label
                      .toLowerCase()
                      .includes(interestSearch.trim().toLowerCase())
                  );
                  if (filteredTags.length === 0) return null;
                  return (
                  <div key={group.name} className="space-y-2.5">
                    <h3 className="text-xs font-semibold text-[var(--ink)]">
                      {group.name}
                    </h3>
                    <div className="flex flex-wrap gap-2.5">
                      {filteredTags.map((tag) => {
                        const selected = selectedInterestIds.includes(tag.id);
                        return (
                          <button
                            key={tag.id}
                            type="button"
                            aria-pressed={selected}
                            onClick={() => toggleInterest(tag.id)}
                            className={`min-h-[44px] rounded-full border px-4 py-2 text-sm font-semibold transition-all ${
                              selected
                                ? "border-[var(--ink)] bg-[var(--lime-soft)] text-[var(--ink)]"
                                : "border-[var(--line)] bg-[var(--sage)] text-[var(--ink)] hover:bg-[var(--lime-soft)]"
                            }`}
                          >
                            {tag.label}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                  );
                })}
              </div>

              {interestsError && (
                <p role="alert" className="text-xs font-semibold text-[var(--pink)]">
                  {interestsError}
                </p>
              )}

              <div className="space-y-3 pt-2">
                <p className="text-center text-xs font-semibold text-[var(--blue)]">
                  {selectedInterestIds.length} interest
                  {selectedInterestIds.length === 1 ? "" : "s"} selected
                </p>
                <button
                  type="button"
                  onClick={handleContinueStep3}
                  className="v2-btn-primary w-full"
                >
                  Continue to photos
                </button>
              </div>
            </div>
          )}

          {/* Step 4: Photos & Quick Profile Essentials */}
          {step === 4 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[8px] px-2.5 text-xs font-semibold text-[var(--muted)] hover:bg-[var(--sage)] hover:text-[var(--ink)]"
                >
                  <ChevronLeft className="h-4 w-4" />
                  <span>Back to interests</span>
                </button>
              </div>

              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
                  FINAL STEP · PHOTOS & DETAILS
                </p>
                <h2 className="mt-1 text-[28px] font-semibold leading-9 text-[var(--ink)]">
                  Add your photos
                </h2>
                <p className="mt-1 text-sm text-[var(--muted)]">
                  Finish your profile so matches can see what you’re about.
                </p>
              </div>

              <ProfilePhotoManager
                photos={photos}
                onChange={handlePhotosChange}
                disabled={isCompleting}
              />

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--ink)]">
                    First Name (Optional)
                  </label>
                  <input
                    type="text"
                    value={firstName}
                    onChange={(e) => setFirstName(e.target.value)}
                    placeholder="Your first name"
                    className="w-full min-h-[48px] rounded-[8px] border border-[var(--line)] bg-white px-4 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--ink)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[var(--ink)]">
                    Short Bio (Optional)
                  </label>
                  <input
                    type="text"
                    value={shortBio}
                    onChange={(e) => setShortBio(e.target.value)}
                    placeholder="Coffee & live music on weekends"
                    className="w-full min-h-[48px] rounded-[8px] border border-[var(--line)] bg-white px-4 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:border-[var(--ink)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="rounded-[16px] border border-[var(--line)] bg-[var(--sage)] p-4 text-xs text-[var(--muted)] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-semibold text-[var(--ink)]">Review Draft</p>
                  <span className="rounded-full bg-[var(--lime-soft)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--ink)]">
                    {[
                      Boolean(sex),
                      Boolean(genderIdentity),
                      Boolean(dob),
                      interestedIn.length > 0,
                      selectedInterestIds.length >= 3,
                      photos.length > 0 || Boolean(firstName.trim()),
                    ].filter(Boolean).length * 16 + 4}
                    % complete
                  </span>
                </div>
                <p>
                  Identifying as <strong>{sexLabel || "—"}</strong> ·{" "}
                  <strong>
                    {genderIdentity === "Prefer to self-describe" &&
                    customGenderIdentity.trim()
                      ? customGenderIdentity.trim()
                      : genderIdentity}
                  </strong>{" "}
                  (
                  {pronouns === "Custom pronouns" && customPronouns.trim()
                    ? customPronouns.trim()
                    : pronouns}
                  ) · Orientation:{" "}
                  <strong>
                    {orientation === "Prefer to self-describe" &&
                    customOrientation.trim()
                      ? customOrientation.trim()
                      : orientation}
                  </strong>{" "}
                  · Intent:{" "}
                  <strong>
                    {connectionPreferences.length > 0
                      ? connectionPreferences.join(", ")
                      : connectionIntent}
                  </strong>
                </p>
                <p>
                  Open to <strong>{discoveryLabels.join(", ") || "—"}</strong> ·{" "}
                  {distanceKm} km, Ages {ageMin}–{ageMax} ·{" "}
                  <strong>{selectedInterestIds.length} interests</strong> ·{" "}
                  <strong>{photos.length} photos</strong>
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="rounded-full border border-[var(--line)] bg-white px-3 py-1 text-[11px] font-semibold text-[var(--ink)] hover:bg-[var(--lime-soft)]"
                  >
                    Edit identity
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="rounded-full border border-[var(--line)] bg-white px-3 py-1 text-[11px] font-semibold text-[var(--ink)] hover:bg-[var(--lime-soft)]"
                  >
                    Edit matching
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep(3)}
                    className="rounded-full border border-[var(--line)] bg-white px-3 py-1 text-[11px] font-semibold text-[var(--ink)] hover:bg-[var(--lime-soft)]"
                  >
                    Edit interests
                  </button>
                </div>
              </div>

              <button
                type="button"
                disabled={isCompleting}
                onClick={() => void handleCompleteProfile()}
                className="v2-btn-indigo w-full"
              >
                {isCompleting ? "Saving profile..." : "Complete profile"}
              </button>
            </div>
          )}
        </div>

        {/* Live Profile Preview Sidebar */}
        <div className="lg:col-span-5">
          <ProfilePreviewCard
            username={firstName.trim() || user?.username}
            sex={sex}
            interestedIn={interestedIn}
            selectedInterestIds={selectedInterestIds}
            categories={mergedCategories}
            visibility={visibility}
            photos={photos}
          />
        </div>
      </div>
    </OnboardingLayout>
  );
}
