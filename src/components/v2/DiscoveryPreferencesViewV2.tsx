"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import {
  DEFAULT_DISCOVERY_PREFERENCES_V2,
  readDiscoveryPreferencesV2,
  writeDiscoveryPreferencesV2,
  type DateIntentionOption,
  type DiscoveryPreferencesV2,
} from "@/lib/v2/date2V2State";

const INTEREST_CHOICES = [
  "Coffee",
  "Live music",
  "Indie films",
  "Hiking",
  "Baking",
  "Art",
  "Travel",
  "Co-op games",
];

const DISTANCE_PRESETS = [5, 10, 15, 25, 50];

export function DiscoveryPreferencesViewV2() {
  const router = useRouter();
  const [prefs, setPrefs] = useState<DiscoveryPreferencesV2>(
    DEFAULT_DISCOVERY_PREFERENCES_V2
  );
  const [activePanel, setActivePanel] = useState<
    "distance" | "age" | "interests" | null
  >(null);

  useEffect(() => {
    setPrefs(readDiscoveryPreferencesV2());
  }, []);

  const toggleInterest = (label: string) => {
    setPrefs((prev) => {
      const exists = prev.sharedInterests.includes(label);
      return {
        ...prev,
        sharedInterests: exists
          ? prev.sharedInterests.filter((i) => i !== label)
          : [...prev.sharedInterests, label],
      };
    });
  };

  const handleApply = () => {
    writeDiscoveryPreferencesV2(prefs);
    router.push("/explore");
  };

  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="explore"
        eyebrow="DISCOVERY"
        title="Find your kind."
        subtitle="Fine-tune who shows up in Explore."
        backHref="/explore"
      >
        <div className="mx-auto max-w-lg space-y-5">
          {/* Distance Row */}
          <div className="rounded-[16px] border border-[var(--line)] bg-white">
            <button
              type="button"
              onClick={() =>
                setActivePanel((p) => (p === "distance" ? null : "distance"))
              }
              className="flex min-h-[72px] w-full items-center justify-between px-5 py-4 text-left"
            >
              <div>
                <p className="text-sm font-semibold text-[var(--ink)]">Distance</p>
                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  Within {prefs.distanceKm} km
                </p>
              </div>
              <ChevronRight
                className={`h-5 w-5 text-[var(--blue)] transition-transform ${
                  activePanel === "distance" ? "rotate-90" : ""
                }`}
              />
            </button>

            {activePanel === "distance" && (
              <div className="border-t border-[var(--sage)] px-5 py-4 space-y-3">
                <input
                  type="range"
                  min={2}
                  max={50}
                  value={prefs.distanceKm}
                  onChange={(e) =>
                    setPrefs((p) => ({
                      ...p,
                      distanceKm: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-[var(--ink)]"
                />
                <div className="flex flex-wrap gap-2">
                  {DISTANCE_PRESETS.map((km) => (
                    <button
                      key={km}
                      type="button"
                      onClick={() =>
                        setPrefs((p) => ({ ...p, distanceKm: km }))
                      }
                      className={`min-h-[40px] rounded-full border px-3.5 text-xs font-semibold ${
                        prefs.distanceKm === km
                          ? "border-[var(--lime-soft)] bg-[var(--lime-soft)] text-[var(--blue)]"
                          : "border-[var(--line)] bg-white text-[var(--ink)]"
                      }`}
                    >
                      {km} km
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Age Range Row */}
          <div className="rounded-[16px] border border-[var(--line)] bg-white">
            <button
              type="button"
              onClick={() => setActivePanel((p) => (p === "age" ? null : "age"))}
              className="flex min-h-[72px] w-full items-center justify-between px-5 py-4 text-left"
            >
              <div>
                <p className="text-sm font-semibold text-[var(--ink)]">
                  Age range
                </p>
                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  {prefs.ageMin}–{prefs.ageMax}
                </p>
              </div>
              <ChevronRight
                className={`h-5 w-5 text-[var(--blue)] transition-transform ${
                  activePanel === "age" ? "rotate-90" : ""
                }`}
              />
            </button>

            {activePanel === "age" && (
              <div className="grid grid-cols-2 gap-4 border-t border-[var(--sage)] px-5 py-4">
                <div>
                  <label className="block text-xs font-semibold text-[var(--muted)]">
                    Min age
                  </label>
                  <input
                    type="number"
                    min={18}
                    max={prefs.ageMax}
                    value={prefs.ageMin}
                    onChange={(e) =>
                      setPrefs((p) => ({
                        ...p,
                        ageMin: Math.max(
                          18,
                          Math.min(p.ageMax, Number(e.target.value) || 18)
                        ),
                      }))
                    }
                    className="mt-1 w-full min-h-[48px] rounded-[8px] border border-[var(--line)] bg-white px-3 text-sm font-semibold text-[var(--ink)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[var(--muted)]">
                    Max age
                  </label>
                  <input
                    type="number"
                    min={prefs.ageMin}
                    max={80}
                    value={prefs.ageMax}
                    onChange={(e) =>
                      setPrefs((p) => ({
                        ...p,
                        ageMax: Math.max(
                          p.ageMin,
                          Math.min(80, Number(e.target.value) || 35)
                        ),
                      }))
                    }
                    className="mt-1 w-full min-h-[48px] rounded-[8px] border border-[var(--line)] bg-white px-3 text-sm font-semibold text-[var(--ink)]"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Date Intention Chips */}
          <div className="space-y-2.5 pt-1">
            <p className="text-xs font-semibold text-[var(--ink)]">
              Date intention
            </p>
            <div className="flex flex-wrap gap-2.5">
              {(
                ["Long-term", "Short-term", "Open to both"] as DateIntentionOption[]
              ).map((option) => {
                const selected = prefs.dateIntention === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() =>
                      setPrefs((p) => ({ ...p, dateIntention: option }))
                    }
                    className={`min-h-[44px] rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                      selected
                        ? "border-[var(--lime-soft)] bg-[var(--lime-soft)] text-[var(--blue)]"
                        : "border-[var(--line)] bg-white text-[var(--ink)] hover:bg-[var(--sage)]"
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Shared Interests Row */}
          <div className="rounded-[16px] border border-[var(--line)] bg-white">
            <button
              type="button"
              onClick={() =>
                setActivePanel((p) => (p === "interests" ? null : "interests"))
              }
              className="flex min-h-[72px] w-full items-center justify-between px-5 py-4 text-left"
            >
              <div>
                <p className="text-sm font-semibold text-[var(--ink)]">
                  Shared interests
                </p>
                <p className="mt-0.5 text-xs text-[var(--muted)]">
                  {prefs.sharedInterests.length > 0
                    ? `${prefs.sharedInterests.slice(0, 2).join(", ")}${
                        prefs.sharedInterests.length > 2 ? ", and more" : ""
                      }`
                    : "Any interests"}
                </p>
              </div>
              <ChevronRight
                className={`h-5 w-5 text-[var(--blue)] transition-transform ${
                  activePanel === "interests" ? "rotate-90" : ""
                }`}
              />
            </button>

            {activePanel === "interests" && (
              <div className="flex flex-wrap gap-2 border-t border-[var(--sage)] px-5 py-4">
                {INTEREST_CHOICES.map((label) => {
                  const selected = prefs.sharedInterests.includes(label);
                  return (
                    <button
                      key={label}
                      type="button"
                      onClick={() => toggleInterest(label)}
                      className={`min-h-[40px] rounded-full border px-3.5 text-xs font-semibold ${
                        selected
                          ? "border-[var(--lime-soft)] bg-[var(--lime-soft)] text-[var(--blue)]"
                          : "border-[var(--line)] bg-white text-[var(--ink)]"
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={handleApply}
              className="flex min-h-[52px] w-full items-center justify-center rounded-[14px] border border-[var(--ink)] bg-[var(--lime)] px-6 text-sm font-semibold text-[var(--ink)] shadow-[0_3px_0_0_var(--ink)] hover:bg-[var(--lime-hover)]"
            >
              Apply filters
            </button>
          </div>
        </div>
      </AppShellV2>
    </OnboardingGuard>
  );
}
