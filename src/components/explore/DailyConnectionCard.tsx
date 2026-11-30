"use client";

import React from "react";
import { Check } from "lucide-react";
import type { CoreProfile } from "@/lib/app/coreAppData";

interface DailyConnectionCardProps {
  profile: CoreProfile;
  alreadyLiked: boolean;
  onPass: (profile: CoreProfile) => void;
  onLike: (profile: CoreProfile) => void;
  onViewProfile: (profile: CoreProfile) => void;
}

export function DailyConnectionCard({
  profile,
  alreadyLiked,
  onPass,
  onLike,
  onViewProfile,
}: DailyConnectionCardProps) {
  return (
    <section className="max-w-4xl rounded-[28px] bg-white border border-[#E5E0E5] p-4 sm:p-6 shadow-sm">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left: Rounded Portrait Card */}
        <button
          type="button"
          onClick={() => onViewProfile(profile)}
          className="lg:col-span-6 relative aspect-[4/5] w-full rounded-[24px] overflow-hidden bg-[#EFEBF5] text-left cursor-pointer group"
        >
          <img
            src={profile.image}
            alt={`${profile.name}, ${profile.age}`}
            className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#302436]/75 via-transparent to-transparent" />

          <div className="absolute bottom-5 left-5 right-5 text-white">
            <div className="flex items-center gap-2">
              <h2 className="text-[28px] sm:text-[32px] font-bold tracking-[-0.02em] leading-tight">
                {profile.name}, {profile.age}
              </h2>
              {profile.verified && (
                <Check className="w-5 h-5 text-white" strokeWidth={2.75} />
              )}
            </div>
            <p className="mt-1 text-[14px] text-white/90">
              {profile.location} · {profile.distanceLabel}
            </p>
          </div>
        </button>

        {/* Right: Soft Lavender Quote + Actions */}
        <div className="lg:col-span-6 flex flex-col justify-between gap-5">
          <div className="rounded-[20px] bg-[#EFEBF5] p-5 sm:p-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#165CE0]">
              {profile.promptQuestion}
            </p>
            <p className="mt-2 text-[17px] sm:text-[18px] leading-[1.45] font-semibold text-[#302436]">
              &ldquo;{profile.promptAnswer}&rdquo;
            </p>
          </div>

          <div className="grid grid-cols-12 gap-3">
            <button
              type="button"
              onClick={() => onPass(profile)}
              className="col-span-4 min-h-[52px] rounded-[18px] bg-[#EFEBF5] text-[#165CE0] text-[15px] font-semibold hover:bg-[#E4DDF0] transition-colors cursor-pointer"
            >
              Pass
            </button>
            <button
              type="button"
              disabled={alreadyLiked}
              onClick={() => onLike(profile)}
              className={`col-span-8 min-h-[52px] rounded-[18px] text-[15px] font-semibold transition-colors ${alreadyLiked
                ? "bg-[#EBF7EE] text-[#0EA13B] cursor-default"
                : "bg-[#165CE0] text-white hover:bg-[#124EC2] cursor-pointer"
                }`}
            >
              {alreadyLiked ? `Liked ${profile.name}` : `Like ${profile.name}`}
            </button>
          </div>

          <button
            type="button"
            onClick={() => onViewProfile(profile)}
            className="text-center text-[13px] font-semibold text-[#165CE0] hover:underline cursor-pointer"
          >
            View {profile.name}&apos;s full profile
          </button>
        </div>
      </div>
    </section>
  );
}
