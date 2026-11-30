"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Check, Compass, RotateCcw, ShieldCheck } from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { FRAME_TOKENS } from "@/lib/auth/frameTokens";
import { readDate2Storage } from "@/lib/storage/date2Storage";
import {
  profileService,
  type PersonalInfoResponse,
} from "@/services/profile/profileService";

export function OnboardingCompleteView() {
  const [saved, setSaved] = useState<PersonalInfoResponse | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    profileService
      .getPersonalInfo(controller.signal)
      .then((profileRes) => setSaved(profileRes))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  return (
    <OnboardingGuard requiredStage="completed">
      {({ user }) => {
        const spectrum = readDate2Storage<{
          firstName?: string;
          identityLabel?: string;
          pronoun?: string;
          orientation?: string;
          intents?: string[];
        } | null>(`date2_v1_spectrum_${user?.id ?? "guest"}`, null);

        const displayName =
          spectrum?.firstName?.trim() || user?.username || "there";
        const identityText = `${spectrum?.identityLabel || "Not specified"} • ${spectrum?.pronoun || "Not specified"}`;
        const orientationText = spectrum?.orientation || "Not specified";
        const intentText =
          spectrum?.intents && spectrum.intents.length > 0
            ? spectrum.intents.join(", ")
            : saved?.personalInfo.interestedIn?.join(", ") || "—";

        return (
          <div
            className="flex min-h-dvh flex-col items-center justify-center overflow-x-hidden px-4 py-8 pt-[max(2rem,env(safe-area-inset-top))] pb-[max(2rem,env(safe-area-inset-bottom))] font-sans text-[#2A2230]"
            style={{ backgroundColor: FRAME_TOKENS.colors.canvas }}
          >
            <div className="w-full min-[600px]:max-w-[460px] min-[600px]:rounded-[24px] min-[600px]:border min-[600px]:border-[#E5E0E5] min-[600px]:bg-white min-[600px]:p-8 min-[600px]:shadow-sm">
              <div className="flex flex-col items-center text-center">
                <div className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-emerald-500 bg-emerald-50 text-emerald-600">
                  <Check className="h-9 w-9" strokeWidth={2.5} />
                </div>

                <h1 className="mt-5 text-[28px] font-extrabold tracking-[-0.02em] text-[#2A2230]">
                  Welcome, {displayName}!
                </h1>
                <p className="mt-2 text-[14px] leading-relaxed text-[#6E6570]">
                  Your profile is complete and safely saved. You are ready to
                  experience respectful dating and companionship.
                </p>
              </div>

              {/* Profile Verified & Ready Card */}
              <div className="mt-6 rounded-[18px] border border-[#E5E0E5] bg-white p-5">
                <div className="flex items-center justify-center gap-2 border-b border-[#E5E0E5] pb-3.5 text-[14px] font-bold text-[#2A2230]">
                  <ShieldCheck className="h-4 w-4 text-[#2A2230]" />
                  <span>Profile Verified &amp; Ready</span>
                </div>

                <dl className="mt-3.5 space-y-2.5 text-[13px]">
                  <div className="flex items-start justify-between gap-4">
                    <dt className="text-[#6E6570]">Identity</dt>
                    <dd className="text-right font-semibold text-[#2A2230]">
                      {identityText}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <dt className="text-[#6E6570]">Orientation</dt>
                    <dd className="text-right font-semibold text-[#2A2230]">
                      {orientationText}
                    </dd>
                  </div>
                  <div className="flex items-start justify-between gap-4">
                    <dt className="text-[#6E6570]">Intent</dt>
                    <dd className="text-right font-semibold text-[#2A2230]">
                      {intentText}
                    </dd>
                  </div>
                </dl>
              </div>

              {/* Actions */}
              <div className="mt-8 space-y-3">
                <Link
                  href="/home"
                  className="inline-flex min-h-[54px] w-full items-center justify-center gap-2 rounded-full bg-[#2A2230] px-6 py-3 text-center text-[15px] font-semibold leading-snug text-white transition-opacity hover:opacity-95"
                >
                  <Compass className="h-4 w-4" />
                  <span>Begin Discovering Connections</span>
                </Link>

                <Link
                  href="/onboarding/personal-info"
                  className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full border border-[#E5E0E5] bg-white px-6 py-3 text-center text-[14px] font-semibold leading-snug text-[#2A2230] transition-colors hover:bg-[#EFEAF0]"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Edit Answers or Reset Onboarding</span>
                </Link>
              </div>
            </div>
          </div>
        );
      }}
    </OnboardingGuard>
  );
}
