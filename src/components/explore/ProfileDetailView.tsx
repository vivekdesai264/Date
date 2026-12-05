"use client";

import React from "react";
import { Check, ChevronLeft } from "lucide-react";
import type { CoreProfile } from "@/lib/app/coreAppData";

interface ProfileDetailViewProps {
  profile: CoreProfile;
  alreadyLiked: boolean;
  onBack: () => void;
  onLike: (profile: CoreProfile) => void;
  onReportOrBlock?: (profile: CoreProfile) => void;
}

export function ProfileDetailView({
  profile,
  alreadyLiked,
  onBack,
  onLike,
  onReportOrBlock,
}: ProfileDetailViewProps) {
  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Top Back Bar */}
      <button
        type="button"
        onClick={onBack}
        className="min-h-[48px] inline-flex items-center gap-1.5 text-[15px] font-semibold text-[#302436] hover:text-[#165CE0] transition-colors cursor-pointer"
      >
        <ChevronLeft className="w-5 h-5" />
        Discover
      </button>

      {/* Main Layout */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
        {/* Photo */}
        <div className="md:col-span-6 aspect-[4/5] rounded-[24px] overflow-hidden bg-[#EFEBF5]">
          <img
            src={profile.image}
            alt={`${profile.name}, ${profile.age}`}
            className="w-full h-full object-cover"
          />
        </div>

        {/* Details */}
        <div className="md:col-span-6 space-y-5">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-[30px] sm:text-[32px] font-bold tracking-[-0.02em] text-[#302436]">
                {profile.name}, {profile.age}
              </h1>
              {profile.verified && (
                <Check className="w-5 h-5 text-[#302436]" strokeWidth={2.75} />
              )}
            </div>
            <p className="mt-1 text-[14px] text-[#6E6570]">
              {profile.headline} · {profile.location} · {profile.distanceLabel}
            </p>
          </div>

          <div className="rounded-[16px] bg-[#EFEBF5] px-4 py-3 text-[14px] font-semibold text-[#165CE0]">
            {profile.basics.intent}
          </div>

          <div>
            <h2 className="text-[16px] font-bold text-[#302436]">
              A little about me
            </h2>
            <p className="mt-1.5 text-[15px] leading-[1.55] text-[#6E6570]">
              {profile.bio}
            </p>
          </div>

          <div>
            <h2 className="text-[16px] font-bold text-[#302436]">
              Your common ground
            </h2>
            <p className="mt-1.5 text-[14px] font-semibold text-[#165CE0]">
              {profile.commonGround.join(" · ")}
            </p>
          </div>

          <div className="pt-2 space-y-3">
            <button
              type="button"
              disabled={alreadyLiked}
              onClick={() => onLike(profile)}
              className={`w-full min-h-[52px] rounded-[18px] text-[15px] font-semibold transition-colors ${alreadyLiked
                ? "bg-[#EBF7EE] text-[#0EA13B] cursor-default"
                : "bg-[#165CE0] text-white hover:bg-[#124EC2] cursor-pointer"
                }`}
            >
              {alreadyLiked ? `Liked ${profile.name}` : `Like ${profile.name}`}
            </button>

            <button
              type="button"
              onClick={() => onReportOrBlock?.(profile)}
              className="w-full text-center text-[13px] font-medium text-[#6E6570] hover:text-[#302436] cursor-pointer"
            >
              Report or block
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
