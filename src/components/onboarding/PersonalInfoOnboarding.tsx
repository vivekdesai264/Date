"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  Camera,
  Check,
  ChevronDown,
  Coffee,
  Compass,
  Heart,
  Lightbulb,
  Pencil,
  Search,
  User,
  Users,
} from "lucide-react";
import { StatusBanner } from "@/components/auth/StatusBanner";
import { SubmitButton } from "@/components/auth/SubmitButton";
import { FRAME_TOKENS } from "@/lib/auth/frameTokens";
import {
  DEFAULT_VISIBILITY_SETTINGS,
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
import type { AuthUser } from "@/services/auth/types";
import {
  ProfileServiceError,
  profileService,
  type InterestCategory,
} from "@/services/profile/profileService";
import { DiscoveryPreferencesSection } from "./DiscoveryPreferencesSection";
import { InterestSelectionSection } from "./InterestSelectionSection";
import { OnboardingLayout } from "./OnboardingLayout";
import { ProfilePhotoManager } from "./ProfilePhotoManager";
import { ProfilePreviewCard } from "./ProfilePreviewCard";
import { ProfileVisibilitySection } from "./ProfileVisibilitySection";

const IDENTITY_OPTIONS: readonly {
  label: string;
  sex: SexOptionId;
}[] = [
  { label: "Woman", sex: "FEMALE" },
  { label: "Man", sex: "MALE" },
  { label: "Non-binary", sex: "OTHERS" },
  { label: "Transgender", sex: "TRANS" },
  { label: "Genderfluid", sex: "OTHERS" },
  { label: "Agender", sex: "OTHERS" },
  { label: "Prefer to self-describe", sex: "OTHERS" },
  { label: "Prefer not to say", sex: "OTHERS" },
] as const;

const PRONOUN_OPTIONS = [
  "She/Her",
  "He/Him",
  "They/Them",
  "Custom pronouns",
] as const;

const INTENT_OPTIONS = [
  {
    id: "Dating",
    label: "Dating",
    description: "Open to meeting new people and going on dates",
    icon: Heart,
  },
  {
    id: "Long-term relationship",
    label: "Long-term relationship",
    description: "Looking for a committed, lasting emotional bond",
    icon: Heart,
  },
  {
    id: "Casual dating",
    label: "Casual dating",
    description: "Connecting with no high pressure or commitments",
    icon: Coffee,
  },
  {
    id: "Platonic friendship",
    label: "Platonic friendship",
    description: "Seeking genuine friends, shared activities, and talk",
    icon: Users,
  },
  {
    id: "Social companionship",
    label: "Social companionship",
    description: "Safe company for events, dining, hobbies, or community",
    icon: Compass,
  },
] as const;

const ORIENTATION_OPTIONS = [
  "Straight",
  "Gay",
  "Lesbian",
  "Bisexual",
  "Pansexual",
  "Asexual",
  "Queer",
  "Questioning",
] as const;

interface PersonalInfoOnboardingProps {
  user?: AuthUser;
}

export function PersonalInfoOnboarding({ user }: PersonalInfoOnboardingProps) {
  const router = useRouter();
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const dateInputRef = useRef<HTMLInputElement | null>(null);

  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5 | 6>(1);
  const [step6View, setStep6View] = useState<
    "interests" | "matching" | "review"
  >("interests");
  const [maxDistance, setMaxDistance] = useState(30);
  const [minAge, setMinAge] = useState(18);
  const [maxAge, setMaxAge] = useState(50);
  const [sex, setSex] = useState<SexOptionId | null>(null);
  const [identityLabel, setIdentityLabel] = useState<string>("");
  const [customIdentity, setCustomIdentity] = useState<string>("");
  const [interestedIn, setInterestedIn] = useState<DiscoveryPreferenceId[]>([]);
  const [visibility, setVisibility] = useState<ProfileVisibilitySettings>(
    DEFAULT_VISIBILITY_SETTINGS
  );
  const [selectedInterestIds, setSelectedInterestIds] = useState<string[]>([]);
  const [photos, setPhotos] = useState<string[]>([]);

  const [firstName, setFirstName] = useState("");
  const [birthDate, setBirthDate] = useState("2002-01-01");
  const [shortBio, setShortBio] = useState("");
  const [intents, setIntents] = useState<string[]>([]);
  const [pronoun, setPronoun] = useState<string>("");
  const [customPronoun, setCustomPronoun] = useState("");
  const [orientation, setOrientation] = useState<string>("");
  const [interestSearch, setInterestSearch] = useState("");
  const [activeInterestCat, setActiveInterestCat] = useState<string>("all");

  const [categories, setCategories] = useState<InterestCategory[]>([]);
  const [loadingInterests, setLoadingInterests] = useState(true);
  const [interestsLoadError, setInterestsLoadError] = useState<string | null>(
    null
  );

  const [stepError, setStepError] = useState<string | null>(null);
  const [discoveryError, setDiscoveryError] = useState<string | null>(null);
  const [interestsError, setInterestsError] = useState<string | null>(null);

  const [savingVisibility, setSavingVisibility] = useState(false);
  const [visibilitySaveStatus, setVisibilitySaveStatus] = useState<{
    variant: "success" | "error";
    message: string;
  } | null>(null);

  const [isCompleting, setIsCompleting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const loadInterests = useCallback(async (signal?: AbortSignal) => {
    setLoadingInterests(true);
    setInterestsLoadError(null);
    try {
      const response = await profileService.getInterests(signal);
      setCategories(response.categories);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setInterestsLoadError(
        err instanceof ProfileServiceError
          ? err.message
          : "Unable to load interests. Please try again."
      );
    } finally {
      setLoadingInterests(false);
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
      birthDate?: string;
      shortBio?: string;
      identityLabel?: string;
      customIdentity?: string;
      intents?: string[];
      pronoun?: string;
      customPronoun?: string;
      orientation?: string;
    } | null>(`date2_v1_spectrum_${user?.id ?? "guest"}`, null);

    if (savedSpectrum) {
      if (savedSpectrum.firstName) setFirstName(savedSpectrum.firstName);
      if (savedSpectrum.birthDate) setBirthDate(savedSpectrum.birthDate);
      if (savedSpectrum.shortBio) setShortBio(savedSpectrum.shortBio);
      if (savedSpectrum.identityLabel)
        setIdentityLabel(savedSpectrum.identityLabel);
      if (savedSpectrum.customIdentity)
        setCustomIdentity(savedSpectrum.customIdentity);
      if (savedSpectrum.intents) setIntents(savedSpectrum.intents);
      if (savedSpectrum.pronoun) setPronoun(savedSpectrum.pronoun);
      if (savedSpectrum.customPronoun)
        setCustomPronoun(savedSpectrum.customPronoun);
      if (savedSpectrum.orientation)
        setOrientation(savedSpectrum.orientation);
    }

    profileService
      .getPersonalInfo(controller.signal)
      .then((saved) => {
        if (!saved?.personalInfo) return;
        setSex(saved.personalInfo.sex);
        setInterestedIn(saved.personalInfo.interestedIn);
        setVisibility(saved.personalInfo.visibility);
        setSelectedInterestIds(saved.personalInfo.interests);
        if (saved.personalInfo.photos && saved.personalInfo.photos.length > 0) {
          setPhotos(saved.personalInfo.photos);
          writeSavedProfilePhotos(saved.personalInfo.photos);
        }
      })
      .catch(() => {});

    return () => controller.abort();
  }, [loadInterests, user?.id]);

  const handlePhotosChange = (nextPhotos: string[]) => {
    setPhotos(nextPhotos);
    writeSavedProfilePhotos(nextPhotos);
  };

  const handleSinglePhotoPick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        const next = [reader.result, ...photos.slice(1)];
        handlePhotosChange(next);
      }
    };
    reader.readAsDataURL(file);
  };

  const tagLabelMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const cat of categories) {
      for (const tag of cat.tags) {
        map.set(tag.id, tag.label);
      }
    }
    return map;
  }, [categories]);

  const [birthYear, birthMonth, birthDay] = useMemo(() => {
    const parts = (birthDate || "2002-01-01").split("-");
    return [parts[0] ?? "2002", parts[1] ?? "01", parts[2] ?? "01"];
  }, [birthDate]);

  const persistSpectrumDraft = () => {
    writeDate2Storage(`date2_v1_spectrum_${user?.id ?? "guest"}`, {
      firstName,
      birthDate,
      shortBio,
      identityLabel,
      customIdentity,
      intents,
      pronoun,
      customPronoun,
      orientation,
    });
  };

  const goToStep = (next: 1 | 2 | 3 | 4 | 5 | 6) => {
    setStepError(null);
    setStep(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleStep1Continue = () => {
    if (!firstName.trim()) {
      setStepError("Please enter your first name to continue.");
      return;
    }
    persistSpectrumDraft();
    goToStep(2);
  };

  const handleStep2Continue = () => {
    if (!sex && !identityLabel) {
      setStepError("Please choose how you identify to continue.");
      return;
    }
    persistSpectrumDraft();
    goToStep(3);
  };

  const handleStep3Continue = () => {
    if (!pronoun) {
      setStepError("Please select your pronouns to continue.");
      return;
    }
    persistSpectrumDraft();
    goToStep(4);
  };

  const handleStep4Continue = () => {
    if (!orientation) {
      setStepError("Please select your orientation to continue.");
      return;
    }
    setStepError(null);
    persistSpectrumDraft();
    goToStep(5);
  };

  const handleStep5Continue = () => {
    if (intents.length === 0) {
      setStepError("Please choose at least one intention to continue.");
      return;
    }
    setStepError(null);
    persistSpectrumDraft();
    goToStep(6);
  };

  const handleSaveVisibility = async () => {
    if (savingVisibility || isCompleting || !sex) return;
    setVisibilitySaveStatus(null);
    setSavingVisibility(true);
    try {
      const response = await profileService.savePersonalInfo({
        sex,
        interestedIn,
        interests: selectedInterestIds,
        visibility,
        photos,
        completeOnboarding: false,
      });
      setVisibilitySaveStatus({
        variant: "success",
        message: response.message,
      });
    } catch (err) {
      setVisibilitySaveStatus({
        variant: "error",
        message:
          err instanceof ProfileServiceError
            ? err.message
            : "Unable to save visibility settings.",
      });
    } finally {
      setSavingVisibility(false);
    }
  };

  const handleCompleteProfile = async () => {
    if (isCompleting) return;
    setSubmitError(null);

    const effectiveSex: SexOptionId = sex ?? "OTHERS";
    const effectiveInterestedIn: DiscoveryPreferenceId[] =
      interestedIn.length > 0 ? interestedIn : ["MEN", "WOMEN"];

    setIsCompleting(true);
    persistSpectrumDraft();
    try {
      const response = await profileService.savePersonalInfo({
        sex: effectiveSex,
        interestedIn: effectiveInterestedIn,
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
            "Profile was not marked complete by the server. Please review and try again."
        );
      }
    } catch (err) {
      setSubmitError(
        err instanceof ProfileServiceError
          ? err.message
          : "Unable to save your personal information. Your selections have been preserved."
      );
    } finally {
      setIsCompleting(false);
    }
  };

  const handleBack = () => {
    if (step === 6 && step6View === "review") {
      setStep6View("matching");
      return;
    }
    if (step === 6 && step6View === "matching") {
      setStep6View("interests");
      return;
    }
    if (step > 1) {
      goToStep((step - 1) as 1 | 2 | 3 | 4 | 5 | 6);
    } else {
      router.push("/security-check");
    }
  };

  return (
    <OnboardingLayout
      currentStep={step}
      totalSteps={6}
      wide={false}
      onBack={handleBack}
    >
      {stepError && (
        <div className="mb-4">
          <StatusBanner variant="error" message={stepError} />
        </div>
      )}

      {submitError && (
        <div className="mb-4">
          <StatusBanner variant="error" message={submitError} />
        </div>
      )}

      {/* STEP 1 OF 6: The Essentials */}
      {step === 1 && (
        <div className="space-y-6">
          <div>
            <h1 className="text-[28px] font-extrabold leading-[1.15] tracking-[-0.02em] text-[#2A2230]">
              The Essentials
            </h1>
            <p className="mt-1.5 text-[14px] leading-relaxed text-[#6E6570]">
              Introduce yourself with the basics so your potential connections
              can get to know you.
            </p>
          </div>

          {/* Add Profile Photo */}
          <div className="flex flex-col items-center gap-3 py-1">
            <div className="relative">
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="flex h-28 w-28 items-center justify-center overflow-hidden rounded-full bg-[#E6EFF5] text-[#2A2230] transition-opacity hover:opacity-90"
              >
                {photos[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={photos[0]}
                    alt="Profile avatar preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-11 w-11 stroke-[1.7]" />
                )}
              </button>
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                aria-label="Upload profile photo"
                className="absolute bottom-0 right-0 flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#2A2230] text-white shadow-sm"
              >
                <Camera className="h-4 w-4" />
              </button>
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                onChange={handleSinglePhotoPick}
                className="hidden"
              />
            </div>
            <span className="text-[14px] font-bold text-[#2A2230]">
              Add Profile Photo
            </span>
          </div>

          {/* First Name */}
          <div className="space-y-1.5">
            <label
              htmlFor="onboarding-first-name"
              className="block text-[14px] font-bold text-[#2A2230]"
            >
              First Name
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E6570]" />
              <input
                id="onboarding-first-name"
                type="text"
                value={firstName}
                onChange={(e) => {
                  setFirstName(e.target.value);
                  if (stepError) setStepError(null);
                }}
                placeholder="What should others call you?"
                className={`${FRAME_TOKENS.layout.inputClass} !pl-11`}
              />
            </div>
          </div>

          {/* Date of Birth */}
          <div className="space-y-3">
            <label className="block text-[14px] font-bold text-[#2A2230]">
              Date of Birth
            </label>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div>
                <select
                  aria-label="Birth day"
                  value={birthDay}
                  onChange={(e) =>
                    setBirthDate(`${birthYear}-${birthMonth}-${e.target.value}`)
                  }
                  className="h-14 w-full cursor-pointer appearance-none rounded-[16px] border border-[#E5E0E5] bg-white text-center text-[18px] font-bold text-[#2A2230] focus:border-[#1A5FD9] focus:outline-none"
                >
                  {Array.from({ length: 31 }, (_, i) =>
                    String(i + 1).padStart(2, "0")
                  ).map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
                <span className="mt-1 block text-[12px] text-[#6E6570]">
                  Day
                </span>
              </div>
              <div>
                <select
                  aria-label="Birth month"
                  value={birthMonth}
                  onChange={(e) =>
                    setBirthDate(`${birthYear}-${e.target.value}-${birthDay}`)
                  }
                  className="h-14 w-full cursor-pointer appearance-none rounded-[16px] border border-[#E5E0E5] bg-white text-center text-[18px] font-bold text-[#2A2230] focus:border-[#1A5FD9] focus:outline-none"
                >
                  {Array.from({ length: 12 }, (_, i) =>
                    String(i + 1).padStart(2, "0")
                  ).map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
                <span className="mt-1 block text-[12px] text-[#6E6570]">
                  Month
                </span>
              </div>
              <div>
                <select
                  aria-label="Birth year"
                  value={birthYear}
                  onChange={(e) =>
                    setBirthDate(`${e.target.value}-${birthMonth}-${birthDay}`)
                  }
                  className="h-14 w-full cursor-pointer appearance-none rounded-[16px] border border-[#E5E0E5] bg-white text-center text-[18px] font-bold text-[#2A2230] focus:border-[#1A5FD9] focus:outline-none"
                >
                  {Array.from(
                    { length: 70 },
                    (_, i) => new Date().getFullYear() - 18 - i
                  ).map((y) => (
                    <option key={y} value={String(y)}>
                      {y}
                    </option>
                  ))}
                </select>
                <span className="mt-1 block text-[12px] text-[#6E6570]">
                  Year
                </span>
              </div>
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  const input = dateInputRef.current;
                  if (!input) return;
                  input.focus();
                  if (typeof input.showPicker === "function") {
                    try {
                      input.showPicker();
                    } catch {
                      input.click();
                    }
                  } else {
                    input.click();
                  }
                }}
                className="flex h-[52px] w-full items-center justify-between rounded-[16px] border border-[#E5E0E5] bg-white px-4 text-[14px] text-[#2A2230] transition-colors hover:border-[#1A5FD9]"
              >
                <span className="flex items-center gap-2.5">
                  <Calendar className="h-4 w-4 text-[#E86F3A]" />
                  <span>
                    Select your birthday (18+ only) ·{" "}
                    <strong className="font-semibold">
                      {birthDay}/{birthMonth}/{birthYear}
                    </strong>
                  </span>
                </span>
                <ChevronDown className="h-4 w-4 text-[#6E6570]" />
              </button>
              <input
                ref={dateInputRef}
                type="date"
                value={birthDate}
                max={new Date(
                  new Date().setFullYear(new Date().getFullYear() - 18)
                )
                  .toISOString()
                  .slice(0, 10)}
                onChange={(e) => {
                  if (e.target.value) setBirthDate(e.target.value);
                }}
                aria-label="Select your birthday"
                className="pointer-events-none absolute inset-0 opacity-0"
              />
            </div>
          </div>

          {/* About You (Short Bio) */}
          <div className="space-y-1.5">
            <label
              htmlFor="onboarding-short-bio"
              className="block text-[14px] font-bold text-[#2A2230]"
            >
              About You (Short Bio)
            </label>
            <textarea
              id="onboarding-short-bio"
              rows={3}
              value={shortBio}
              onChange={(e) => setShortBio(e.target.value)}
              placeholder="A sentence or two about what makes you tick..."
              className="w-full rounded-[16px] border border-[#E5E0E5] bg-white p-4 text-[14px] text-[#2A2230] placeholder:text-[#6E6570] focus:border-[#1A5FD9] focus:outline-none focus:ring-4 focus:ring-[#1A5FD9]/15"
            />
          </div>

          <button
            type="button"
            onClick={handleStep1Continue}
            className="h-[54px] w-full rounded-full bg-[#2A2230] px-6 text-[15px] font-semibold text-white transition-opacity hover:opacity-95"
          >
            Continue
          </button>
        </div>
      )}

      {/* STEP 2 OF 6: How do you identify? */}
      {step === 2 && (
        <div className="space-y-5">
          <div>
            <h1 className="text-[28px] font-extrabold leading-[1.15] tracking-[-0.02em] text-[#2A2230]">
              How do you identify?
            </h1>
            <p className="mt-1.5 text-[14px] leading-relaxed text-[#6E6570]">
              Date² is built on respectful identity affirmation. Choose the
              identity term that best affirms who you are.
            </p>
          </div>

          <div role="radiogroup" aria-label="Identity" className="space-y-2.5">
            {IDENTITY_OPTIONS.map((opt) => {
              const selected = identityLabel === opt.label;
              return (
                <button
                  key={opt.label}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    setIdentityLabel(opt.label);
                    setSex(opt.sex);
                    if (stepError) setStepError(null);
                  }}
                  className={`flex min-h-[54px] w-full items-center justify-between rounded-[16px] border px-4 py-3 text-left transition-all ${
                    selected
                      ? "border-2 border-[#2A2230] bg-[#E6EFF5]"
                      : "border-[#E5E0E5] bg-white hover:border-[#2A2230]/40"
                  }`}
                >
                  <span className="text-[15px] font-semibold text-[#2A2230]">
                    {opt.label}
                  </span>
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                      selected
                        ? "border-[#2A2230] bg-[#2A2230]"
                        : "border-[#9CA3AF] bg-white"
                    }`}
                  >
                    {selected && (
                      <span className="h-2 w-2 rounded-full bg-white" />
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          {identityLabel === "Prefer to self-describe" && (
            <input
              type="text"
              value={customIdentity}
              onChange={(e) => setCustomIdentity(e.target.value)}
              placeholder="Describe your identity..."
              className={FRAME_TOKENS.layout.inputClass}
            />
          )}

          <button
            type="button"
            onClick={handleStep2Continue}
            className="h-[54px] w-full rounded-full bg-[#2A2230] px-6 text-[15px] font-semibold text-white transition-opacity hover:opacity-95"
          >
            Continue
          </button>
        </div>
      )}

      {/* STEP 3 OF 6: What are your pronouns? */}
      {step === 3 && (
        <div className="space-y-5">
          <div>
            <h1 className="text-[28px] font-extrabold leading-[1.15] tracking-[-0.02em] text-[#2A2230]">
              What are your pronouns?
            </h1>
            <p className="mt-1.5 text-[14px] leading-relaxed text-[#6E6570]">
              Your pronouns help others address and respect you accurately across
              conversations and profiles.
            </p>
          </div>

          <div role="radiogroup" aria-label="Pronouns" className="space-y-2.5">
            {PRONOUN_OPTIONS.map((item) => {
              const selected = pronoun === item;
              return (
                <button
                  key={item}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    setPronoun(item);
                    if (stepError) setStepError(null);
                  }}
                  className={`flex min-h-[54px] w-full items-center justify-between rounded-[16px] border px-4 py-3 text-left transition-all ${
                    selected
                      ? "border-2 border-[#2A2230] bg-[#E6EFF5]"
                      : "border-[#E5E0E5] bg-white hover:border-[#2A2230]/40"
                  }`}
                >
                  <span className="text-[15px] font-semibold text-[#2A2230]">
                    {item}
                  </span>
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                      selected
                        ? "border-[#2A2230] bg-[#2A2230]"
                        : "border-[#9CA3AF] bg-white"
                    }`}
                  >
                    {selected && (
                      <span className="h-2 w-2 rounded-full bg-white" />
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          {pronoun === "Custom pronouns" && (
            <input
              type="text"
              value={customPronoun}
              onChange={(e) => setCustomPronoun(e.target.value)}
              placeholder="e.g. she/they, ze/zir"
              className={FRAME_TOKENS.layout.inputClass}
            />
          )}

          <button
            type="button"
            onClick={handleStep3Continue}
            className="h-[54px] w-full rounded-full bg-[#2A2230] px-6 text-[15px] font-semibold text-white transition-opacity hover:opacity-95"
          >
            Continue
          </button>
        </div>
      )}

      {/* STEP 4 OF 6: What is your orientation? */}
      {step === 4 && (
        <div className="space-y-5">
          <div>
            <h1 className="text-[28px] font-extrabold leading-[1.15] tracking-[-0.02em] text-[#2A2230]">
              What is your orientation?
            </h1>
            <p className="mt-1.5 text-[14px] leading-relaxed text-[#6E6570]">
              Share how you experience attraction. You can always update or
              adjust your visibility later in settings.
            </p>
          </div>

          <div role="radiogroup" aria-label="Orientation" className="space-y-2.5">
            {ORIENTATION_OPTIONS.map((item) => {
              const selected = orientation === item;
              return (
                <button
                  key={item}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => {
                    setOrientation(item);
                    if (stepError) setStepError(null);
                  }}
                  className={`flex min-h-[54px] w-full items-center justify-between rounded-[16px] border px-4 py-3 text-left transition-all ${
                    selected
                      ? "border-2 border-[#2A2230] bg-[#E6EFF5]"
                      : "border-[#E5E0E5] bg-white hover:border-[#2A2230]/40"
                  }`}
                >
                  <span className="text-[15px] font-semibold text-[#2A2230]">
                    {item}
                  </span>
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-full border-2 ${
                      selected
                        ? "border-[#2A2230] bg-[#2A2230]"
                        : "border-[#9CA3AF] bg-white"
                    }`}
                  >
                    {selected && (
                      <span className="h-2 w-2 rounded-full bg-white" />
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleStep4Continue}
            className="h-[54px] w-full rounded-full bg-[#2A2230] px-6 text-[15px] font-semibold text-white transition-opacity hover:opacity-95"
          >
            Continue
          </button>
        </div>
      )}

      {/* STEP 5 OF 6: What are you looking for? */}
      {step === 5 && (
        <div className="space-y-5">
          <div>
            <h1 className="text-[28px] font-extrabold leading-[1.15] tracking-[-0.02em] text-[#2A2230]">
              What are you looking for?
            </h1>
            <p className="mt-1.5 text-[14px] leading-relaxed text-[#6E6570]">
              Be upfront with your intentions so you connect with people seeking
              the same experience. You can choose more than one.
            </p>
          </div>

          <div className="space-y-2.5">
            {INTENT_OPTIONS.map((opt) => {
              const Icon = opt.icon;
              const selected = intents.includes(opt.id);
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => {
                    setIntents((prev) =>
                      prev.includes(opt.id)
                        ? prev.filter((item) => item !== opt.id)
                        : [...prev, opt.id]
                    );
                    if (stepError) setStepError(null);
                  }}
                  className={`flex w-full items-center justify-between gap-3 rounded-[16px] border p-4 text-left transition-all ${
                    selected
                      ? "border-2 border-[#2A2230] bg-[#E6EFF5]"
                      : "border-[#E5E0E5] bg-white hover:border-[#2A2230]/40"
                  }`}
                >
                  <div className="flex items-center gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#F2F1EA] text-[#2A2230]">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[15px] font-bold text-[#2A2230]">
                        {opt.label}
                      </p>
                      <p className="mt-0.5 text-[12px] leading-snug text-[#6E6570]">
                        {opt.description}
                      </p>
                    </div>
                  </div>
                  <span
                    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[6px] border-2 ${
                      selected
                        ? "border-[#2A2230] bg-[#2A2230] text-white"
                        : "border-[#9CA3AF] bg-white"
                    }`}
                  >
                    {selected && <Check className="h-3.5 w-3.5" strokeWidth={2.5} />}
                  </span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={handleStep5Continue}
            className="h-[54px] w-full rounded-full bg-[#2A2230] px-6 text-[15px] font-semibold text-white transition-opacity hover:opacity-95"
          >
            Continue
          </button>
        </div>
      )}

      {/* STEP 6 OF 6: What do you like? */}
      {step === 6 && (
        <div className="space-y-5">
          <div>
            <h1 className="text-[28px] font-extrabold leading-[1.15] tracking-[-0.02em] text-[#2A2230]">
              What do you like?
            </h1>
            <p className="mt-1.5 text-[14px] leading-relaxed text-[#6E6570]">
              Select at least 3 interests to help our discovery engine find
              like-minded matches who share your lifestyle and passions.
            </p>
          </div>

          {/* Minimum 3 Selected Banner */}
          <div className="flex items-center gap-3 rounded-[16px] bg-[#EFECE3] p-3.5">
            <Lightbulb className="h-5 w-5 shrink-0 text-[#6E6570]" />
            <div>
              <p className="text-[13px] font-bold text-[#2A2230]">
                {selectedInterestIds.length} of 3 selected (minimum)
              </p>
              <p className="text-[12px] text-[#6E6570]">
                {selectedInterestIds.length >= 3
                  ? "Great! You can add more or continue."
                  : `Choose ${3 - selectedInterestIds.length} more to continue.`}
              </p>
            </div>
          </div>

          {/* Search Interests */}
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E6570]" />
            <input
              type="text"
              value={interestSearch}
              onChange={(e) => setInterestSearch(e.target.value)}
              placeholder="Search interests..."
              className={`${FRAME_TOKENS.layout.inputClass} !pl-11`}
            />
          </div>

          {/* Category Filter Pills */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActiveInterestCat("all")}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
                activeInterestCat === "all"
                  ? "border-[#89D4E3] bg-[#89D4E3] text-[#2A2230]"
                  : "border-[#E5E0E5] bg-white text-[#6E6570]"
              }`}
            >
              {activeInterestCat === "all" && <Check className="h-3.5 w-3.5" />}
              <span>All</span>
            </button>
            {categories.map((cat) => {
              const active = activeInterestCat === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveInterestCat(cat.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-[13px] font-semibold transition-colors ${
                    active
                      ? "border-[#89D4E3] bg-[#89D4E3] text-[#2A2230]"
                      : "border-[#E5E0E5] bg-white text-[#6E6570]"
                  }`}
                >
                  {active && <Check className="h-3.5 w-3.5" />}
                  <span>{cat.name}</span>
                </button>
              );
            })}
          </div>

          {/* Interest Chips by Category */}
          {loadingInterests ? (
            <p className="py-4 text-center text-[13px] text-[#6E6570]">
              Loading interests...
            </p>
          ) : interestsLoadError ? (
            <StatusBanner
              variant="error"
              message={interestsLoadError}
              action={
                <button
                  type="button"
                  onClick={() => void loadInterests()}
                  className="text-xs font-bold underline"
                >
                  Retry
                </button>
              }
            />
          ) : (
            <div className="space-y-4">
              {categories
                .filter(
                  (cat) =>
                    activeInterestCat === "all" || cat.id === activeInterestCat
                )
                .map((cat) => {
                  const filteredTags = cat.tags.filter((tag) =>
                    tag.label
                      .toLowerCase()
                      .includes(interestSearch.trim().toLowerCase())
                  );
                  if (filteredTags.length === 0) return null;
                  return (
                    <div key={cat.id} className="space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#6E6570]">
                        {cat.name}
                      </p>
                      <div className="flex flex-wrap gap-2">
                        {filteredTags.map((tag) => {
                          const selected = selectedInterestIds.includes(tag.id);
                          return (
                            <button
                              key={tag.id}
                              type="button"
                              onClick={() =>
                                setSelectedInterestIds((prev) =>
                                  prev.includes(tag.id)
                                    ? prev.filter((id) => id !== tag.id)
                                    : [...prev, tag.id]
                                )
                              }
                              className={`rounded-full border px-4 py-2 text-[13px] font-semibold transition-colors ${
                                selected
                                  ? "border-[#2A2230] bg-[#2A2230] text-white"
                                  : "border-[#E5E0E5] bg-white text-[#2A2230] hover:border-[#2A2230]/40"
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
          )}

          <button
            type="button"
            disabled={selectedInterestIds.length < 3}
            onClick={() => {
              persistSpectrumDraft();
              setStep6View("matching");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="h-[54px] w-full rounded-full bg-[#2A2230] px-6 text-[15px] font-semibold text-white transition-opacity hover:opacity-95 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Continue
          </button>
        </div>
      )}

      {/* STEP 6B: Matching preferences */}
      {step === 6 && step6View === "matching" && (
        <div className="space-y-6">
          <div>
            <h1 className="text-[28px] font-extrabold leading-[1.15] tracking-[-0.02em] text-[#2A2230]">
              Matching preferences
            </h1>
            <p className="mt-1.5 text-[14px] leading-relaxed text-[#6E6570]">
              Set your preferences so Date² can curate matches aligned with your
              intentions and lifestyle.
            </p>
          </div>

          <div className="space-y-2.5">
            <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-[#6E6570]">
              WHO DO YOU WANT TO BE MATCHED WITH?
            </p>
            <p className="text-[13px] text-[#6E6570]">
              Select all that apply to tailor your discovery queue.
            </p>
            <div className="flex flex-wrap gap-2.5 pt-1">
              {(
                [
                  { id: "MEN", label: "Male" },
                  { id: "WOMEN", label: "Female" },
                  { id: "TRANS", label: "Trans" },
                  { id: "OTHERS", label: "Others" },
                ] as const
              ).map((opt) => {
                const active = interestedIn.includes(opt.id);
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() =>
                      setInterestedIn((prev) =>
                        prev.includes(opt.id)
                          ? prev.filter((item) => item !== opt.id)
                          : [...prev, opt.id]
                      )
                    }
                    className={`rounded-full border px-5 py-2.5 text-[14px] font-semibold transition-colors ${
                      active
                        ? "border-[#2A2230] bg-[#2A2230] text-white"
                        : "border-[#E5E0E5] bg-white text-[#2A2230] hover:border-[#2A2230]/40"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-bold uppercase tracking-[0.06em] text-[#6E6570]">
                MAXIMUM DISTANCE
              </span>
              <span className="rounded-full bg-[#E6EFF5] px-3 py-1 text-[12px] font-bold text-[#2A2230]">
                {maxDistance} km
              </span>
            </div>
            <input
              type="range"
              min={5}
              max={150}
              value={maxDistance}
              onChange={(e) => setMaxDistance(Number(e.target.value))}
              aria-label="Maximum distance"
              className="w-full accent-[#5CC2CE]"
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[12px] font-bold uppercase tracking-[0.06em] text-[#6E6570]">
                AGE PREFERENCE
              </span>
              <span className="rounded-full bg-[#E6EFF5] px-3 py-1 text-[12px] font-bold text-[#2A2230]">
                {minAge} - {maxAge}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <input
                type="range"
                min={18}
                max={maxAge - 1}
                value={minAge}
                onChange={(e) => setMinAge(Number(e.target.value))}
                aria-label="Minimum age"
                className="w-full accent-[#5CC2CE]"
              />
              <input
                type="range"
                min={minAge + 1}
                max={75}
                value={maxAge}
                onChange={(e) => setMaxAge(Number(e.target.value))}
                aria-label="Maximum age"
                className="w-full accent-[#5CC2CE]"
              />
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              persistSpectrumDraft();
              setStep6View("review");
              window.scrollTo({ top: 0, behavior: "smooth" });
            }}
            className="h-[54px] w-full rounded-full bg-[#2A2230] px-6 text-[15px] font-semibold text-white transition-opacity hover:opacity-95"
          >
            Review Profile
          </button>
        </div>
      )}

      {/* STEP 6C: Review Profile */}
      {step === 6 && step6View === "review" && (
        <div className="space-y-4">
          <div>
            <h1 className="text-[28px] font-extrabold leading-[1.15] tracking-[-0.02em] text-[#2A2230]">
              Ready to step in?
            </h1>
            <p className="mt-1.5 text-[14px] leading-relaxed text-[#6E6570]">
              Take a moment to review how your profile will appear to the
              community. You can adjust any detail below.
            </p>
          </div>

          {/* Profile Completion */}
          <div className="space-y-2 rounded-[16px] border border-[#E5E0E5] bg-white p-4">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#6E6570]">
                PROFILE COMPLETION
              </span>
              <span className="rounded-full bg-[#EFECE3] px-2.5 py-0.5 text-[12px] font-bold text-[#2A2230]">
                100%
              </span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E5E0E5]">
              <div className="h-full w-full rounded-full bg-[#2A2230]" />
            </div>
          </div>

          {/* Basic Profile */}
          <div className="space-y-3 rounded-[16px] border border-[#E5E0E5] bg-white p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E6EFF5] text-[#2A2230]">
                  <User className="h-4 w-4" />
                </span>
                <span className="text-[14px] font-bold text-[#2A2230]">
                  Basic Profile
                </span>
              </div>
              <button
                type="button"
                onClick={() => goToStep(1)}
                className="inline-flex items-center gap-1 text-[13px] font-bold text-[#2A2230] hover:underline"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit</span>
              </button>
            </div>
            <div className="flex items-center gap-3.5 border-t border-[#E5E0E5] pt-3">
              <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-[14px] bg-[#E6EFF5] text-[#2A2230]">
                {photos[0] ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={photos[0]}
                    alt="Profile preview"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-6 w-6" />
                )}
              </div>
              <div>
                <p className="text-[15px] font-bold text-[#2A2230]">
                  {firstName || user?.username || "Your Name"},{" "}
                  {Math.max(
                    18,
                    new Date().getFullYear() - Number(birthYear || 2002)
                  )}
                </p>
                {shortBio && (
                  <p className="mt-0.5 text-[12px] text-[#6E6570]">
                    {shortBio}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Sex & Gender Identity */}
          <div className="space-y-3 rounded-[16px] border border-[#E5E0E5] bg-white p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#E6EFF5] text-[#2A2230]">
                  <Users className="h-4 w-4" />
                </span>
                <span className="text-[14px] font-bold text-[#2A2230]">
                  Sex &amp; Gender Identity
                </span>
              </div>
              <button
                type="button"
                onClick={() => goToStep(2)}
                className="inline-flex items-center gap-1 text-[13px] font-bold text-[#2A2230] hover:underline"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-2 border-t border-[#E5E0E5] pt-3">
              <span className="rounded-full border border-[#89D4E3] bg-[#E6EFF5] px-3 py-1 text-[12px] font-semibold text-[#2A2230]">
                Sex: {sex ?? "Not specified"} (Visible)
              </span>
              <span className="rounded-full bg-[#EFECE3] px-3 py-1 text-[12px] font-semibold text-[#2A2230]">
                Identity: {identityLabel || "Not specified"}
              </span>
            </div>
          </div>

          {/* Pronouns */}
          <div className="space-y-3 rounded-[16px] border border-[#E5E0E5] bg-white p-4">
            <div className="flex items-center justify-between">
              <span className="text-[14px] font-bold text-[#2A2230]">
                # Pronouns
              </span>
              <button
                type="button"
                onClick={() => goToStep(3)}
                className="inline-flex items-center gap-1 text-[13px] font-bold text-[#2A2230] hover:underline"
              >
                <Pencil className="h-3.5 w-3.5" />
                <span>Edit</span>
              </button>
            </div>
            <div className="border-t border-[#E5E0E5] pt-3">
              <span className="inline-block rounded-full border border-[#E5E0E5] bg-[#F8F8F3] px-3 py-1 text-[12px] font-semibold text-[#2A2230]">
                {pronoun === "Custom pronouns"
                  ? customPronoun || "Custom"
                  : pronoun || "Not specified"}
              </span>
            </div>
          </div>

          <button
            type="button"
            disabled={isCompleting}
            onClick={() => void handleCompleteProfile()}
            className="inline-flex h-[54px] w-full items-center justify-center gap-2 rounded-full bg-[#2A2230] px-6 text-[15px] font-semibold text-white transition-opacity hover:opacity-95 disabled:opacity-60"
          >
            <Check className="h-4 w-4" />
            <span>{isCompleting ? "Completing..." : "Complete Profile"}</span>
          </button>
        </div>
      )}
    </OnboardingLayout>
  );
}
