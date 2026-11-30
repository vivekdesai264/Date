"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, MapPin, ShieldCheck } from "lucide-react";
import { setPartnerSessionCookies } from "@/lib/roles";
import {
  DEFAULT_PARTNER_PROFILE,
  readPartnerVenueProfile,
  writePartnerVenueProfile,
  type PartnerVenueProfile,
  type SpendTier,
} from "@/services/partner";

const SPEND_TIERS: SpendTier[] = [
  "₹500–₹1,000",
  "₹1,000–₹2,500",
  "₹2,500–₹5,000",
];

const DIETARY_OPTIONS = [
  "Vegan",
  "Jain",
  "Gluten-Free",
  "Halal",
  "Nut-Free",
  "Oat Milk",
];

const SAFETY_BADGES = [
  "All-Gender Restrooms",
  "Staff Sensitization Trained",
  "Safe Space Certified",
  "Well-Lit Entrance",
];

export function PartnerOnboardingForm() {
  const router = useRouter();
  const [profile, setProfile] = useState<PartnerVenueProfile>(
    DEFAULT_PARTNER_PROFILE
  );
  const [savedMsg, setSavedMsg] = useState("");

  useEffect(() => {
    setProfile(readPartnerVenueProfile());
  }, []);

  const toggleTag = (
    field: "dietaryOptions" | "queerFriendlyBadges",
    value: string
  ) => {
    setProfile((prev) => {
      const exists = prev[field].includes(value);
      return {
        ...prev,
        [field]: exists
          ? prev[field].filter((v) => v !== value)
          : [...prev[field], value],
      };
    });
  };

  const handleSaveAndActivate = (e: React.FormEvent) => {
    e.preventDefault();
    writePartnerVenueProfile(profile);
    setPartnerSessionCookies("PARTNER_OWNER", profile.venueId);
    setSavedMsg("Venue profile saved.");
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <header>
        <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-slate-900">
          Venue Profile &amp; Safety
        </h1>
        <p className="mt-1 text-sm font-normal text-slate-500">
          Configure cafe location coordinates, spend tier, dietary options, and queer-friendly safety badges.
        </p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl bg-white border border-slate-200/80 p-4">
          <p className="text-xs font-medium text-slate-500">Venue ID</p>
          <p className="mt-1 font-mono text-base font-medium text-slate-900">
            {profile.venueId}
          </p>
        </div>
        <div className="rounded-xl bg-white border border-slate-200/80 p-4">
          <p className="text-xs font-medium text-slate-500">Spend tier</p>
          <p className="mt-1 text-base font-medium text-[#165CE0]">
            {profile.spendTier}
          </p>
        </div>
        <div className="rounded-xl bg-white border border-slate-200/80 p-4">
          <p className="text-xs font-medium text-slate-500">Safety badges</p>
          <p className="mt-1 text-base font-medium text-emerald-600">
            {profile.queerFriendlyBadges.length} active
          </p>
        </div>
      </div>

      {savedMsg && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-medium text-emerald-700 flex flex-wrap items-center justify-between gap-3">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            {savedMsg}
          </span>
          <button
            type="button"
            onClick={() => router.push("/partner/validator")}
            className="text-xs font-medium underline cursor-pointer"
          >
            Open Voucher Validator →
          </button>
        </div>
      )}

      <form onSubmit={handleSaveAndActivate} className="space-y-6">
        <div className="rounded-xl bg-white border border-slate-200/80 p-5 sm:p-6 space-y-4">
          <h2 className="text-sm font-medium text-slate-900">Venue details</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600">
                Venue name
              </span>
              <input
                type="text"
                value={profile.venueName}
                onChange={(e) =>
                  setProfile((p) => ({ ...p, venueName: e.target.value }))
                }
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200/80 text-sm text-slate-900 focus:outline-none focus:border-[#165CE0]"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600">City</span>
              <input
                type="text"
                value={profile.city}
                onChange={(e) =>
                  setProfile((p) => ({ ...p, city: e.target.value }))
                }
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200/80 text-sm text-slate-900 focus:outline-none focus:border-[#165CE0]"
              />
            </label>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-slate-600">
              Street address
            </span>
            <input
              type="text"
              value={profile.address}
              onChange={(e) =>
                setProfile((p) => ({ ...p, address: e.target.value }))
              }
              className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200/80 text-sm text-slate-900 focus:outline-none focus:border-[#165CE0]"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#165CE0]" />
                Latitude
              </span>
              <input
                type="number"
                step="0.0001"
                value={profile.lat}
                onChange={(e) =>
                  setProfile((p) => ({ ...p, lat: Number(e.target.value) }))
                }
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200/80 font-mono text-sm text-slate-900 focus:outline-none focus:border-[#165CE0]"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-slate-600 inline-flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-[#165CE0]" />
                Longitude
              </span>
              <input
                type="number"
                step="0.0001"
                value={profile.lng}
                onChange={(e) =>
                  setProfile((p) => ({ ...p, lng: Number(e.target.value) }))
                }
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200/80 font-mono text-sm text-slate-900 focus:outline-none focus:border-[#165CE0]"
              />
            </label>
          </div>
        </div>

        <div className="rounded-xl bg-white border border-slate-200/80 p-5 sm:p-6 space-y-3">
          <h2 className="text-sm font-medium text-slate-900">
            Average spend for two
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {SPEND_TIERS.map((tier) => {
              const active = profile.spendTier === tier;
              return (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setProfile((p) => ({ ...p, spendTier: tier }))}
                  className={`min-h-[44px] px-4 rounded-xl text-sm font-medium cursor-pointer ${active
                    ? "bg-[#165CE0] text-white"
                    : "bg-[#F8FAFC] border border-slate-200/80 text-slate-700"
                    }`}
                >
                  {tier}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-xl bg-white border border-slate-200/80 p-5 sm:p-6 space-y-3">
            <h2 className="text-sm font-medium text-slate-900">
              Dietary options
            </h2>
            <div className="flex flex-wrap gap-2">
              {DIETARY_OPTIONS.map((opt) => {
                const active = profile.dietaryOptions.includes(opt);
                return (
                  <button
                    key={opt}
                    type="button"
                    onClick={() => toggleTag("dietaryOptions", opt)}
                    className={`min-h-[38px] px-3.5 rounded-full text-xs font-medium cursor-pointer ${active
                      ? "bg-[#165CE0] text-white"
                      : "bg-[#F8FAFC] border border-slate-200/80 text-slate-700"
                      }`}
                  >
                    {opt}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl bg-white border border-slate-200/80 p-5 sm:p-6 space-y-3">
            <h2 className="text-sm font-medium text-slate-900 inline-flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              Queer-friendly safety badges
            </h2>
            <div className="flex flex-wrap gap-2">
              {SAFETY_BADGES.map((badge) => {
                const active = profile.queerFriendlyBadges.includes(badge);
                return (
                  <button
                    key={badge}
                    type="button"
                    onClick={() => toggleTag("queerFriendlyBadges", badge)}
                    className={`min-h-[38px] px-3.5 rounded-full text-xs font-medium cursor-pointer ${active
                      ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                      : "bg-[#F8FAFC] border border-slate-200/80 text-slate-700"
                      }`}
                  >
                    {badge}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <button
          type="submit"
          className="w-full min-h-[48px] rounded-xl bg-[#165CE0] text-white text-sm font-medium hover:bg-[#124EC2] transition-colors cursor-pointer"
        >
          Save venue profile
        </button>
      </form>
    </div>
  );
}
