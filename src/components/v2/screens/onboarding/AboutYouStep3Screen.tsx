"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/v2/ui/Button";
import { FlowShellV2 } from "@/components/v2/shell/FlowShellV2";
import { Header } from "@/components/v2/ui/Header";
import { useV2State } from "@/hooks/useV2State";
import { writeLocalOnboarding } from "@/lib/local/localDataLayer";

// ─── Interest data (exact text from PDF page 20) ────────────────────────────
interface InterestGroup {
  label: string;
  items: string[];
}

const INTEREST_GROUPS: InterestGroup[] = [
  {
    label: "Food & Cafes",
    items: ["Coffee", "Baking", "Street food"],
  },
  {
    label: "Music, Movies & Gaming",
    items: ["Live music", "Indie films", "Co-op games"],
  },
  {
    label: "Travel, Outdoors & Sports",
    items: ["Road trips", "Hiking", "Badminton"],
  },
  {
    label: "Art",
    items: ["Pottery", "Photography", "Sketching"],
  },
];

const MIN_INTERESTS = 3;

// ─── Component ───────────────────────────────────────────────────────────────
export function AboutYouStep3Screen() {
  const router = useRouter();
  const { updateState } = useV2State();

  const [selected, setSelected] = useState<Set<string>>(
    () => new Set<string>(["Coffee", "Live music", "Hiking"])
  );
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("onboarding_interests");
      if (raw) {
        const parsed = JSON.parse(raw) as string[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setSelected(new Set<string>(parsed));
        }
      }
    } catch { }
  }, []);

  const toggle = (item: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(item)) {
        next.delete(item);
      } else {
        next.add(item);
      }
      return next;
    });
  };

  const count = selected.size;
  const canContinue = count >= MIN_INTERESTS;

  const handleContinue = () => {
    if (!canContinue) return;
    const picked = Array.from(selected);
    try {
      sessionStorage.setItem("onboarding_interests", JSON.stringify(picked));
    } catch { }
    updateState((prev) => ({
      ...prev,
      onboarding: {
        ...prev.onboarding,
        interests: picked,
      },
    }));
    writeLocalOnboarding({
      step1Complete: true,
      step2Complete: true,
      step3Complete: true,
      completed: true,
    });
    router.push("/home");
  };

  return (
    <FlowShellV2 guard="onboarding">
      <div className="flex flex-1 flex-col justify-between gap-[24px]">
        {/* ── Header ── */}
        <div className="space-y-[24px]">
          <Header
            accentBar
            eyebrow="ABOUT YOU · 3 OF 3"
            title="What’s your thing?"
            subtitle="Pick at least 3 interests to get started."
            onBack={() => router.push("/onboarding/photos")}
          />

          {/* ── Searchable interest filter ── */}
          <div>
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search interests (e.g. coffee, music, hiking)..."
              aria-label="Search interests"
              style={{
                minHeight: "var(--touch-min)",
                backgroundColor: "var(--white)",
                borderColor: "var(--sky-border)",
                color: "var(--ink)",
                borderRadius: "var(--radius-control)",
              }}
              className="w-full border px-4 text-[0.9375rem] placeholder:text-[var(--muted)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-purple)]"
            />
          </div>

          {/* ── Interest groups ── */}
          <div className="space-y-[20px]">
            {INTEREST_GROUPS.map((group) => {
              const q = searchQuery.trim().toLowerCase();
              const filteredItems = q
                ? group.items.filter(
                  (item) =>
                    item.toLowerCase().includes(q) ||
                    group.label.toLowerCase().includes(q)
                )
                : group.items;
              if (filteredItems.length === 0) return null;
              return (
                <div key={group.label} className="space-y-[10px]">
                  {/* Group heading */}
                  <p
                    className="text-[0.75rem] font-semibold uppercase leading-[1rem] tracking-[0.08em]"
                    style={{ color: "var(--slate)" }}
                  >
                    {group.label}
                  </p>

                  {/* Chip row — wraps on narrow screens */}
                  <div className="flex flex-wrap gap-[8px]">
                    {filteredItems.map((item) => {
                      const isSelected = selected.has(item);
                      return (
                        <button
                          key={item}
                          type="button"
                          aria-pressed={isSelected}
                          onClick={() => toggle(item)}
                          style={{
                            backgroundColor: isSelected
                              ? "var(--accent-purple)"
                              : "var(--white)",
                            color: isSelected ? "var(--white)" : "var(--ink)",
                            border: isSelected
                              ? "1.5px solid var(--accent-purple)"
                              : "1px solid var(--sky-border)",
                            borderRadius: "var(--radius-control)",
                            // Chip-sized — height ≥ 48 for touch target
                            minHeight: "var(--touch-min)",
                            minWidth: "var(--touch-min)",
                            fontFamily: "var(--font-v2)",
                          }}
                          className="box-border inline-flex cursor-pointer items-center justify-center px-[16px] py-[10px] text-[0.9375rem] font-semibold leading-[1.375rem] transition-colors hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sky-border)] focus-visible:ring-offset-2"
                        >
                          {item}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>

          {/* ── Live selection counter ── */}
          <p
            className="text-[0.875rem] leading-[1.25rem]"
            style={{
              color: canContinue ? "var(--ink)" : "var(--slate)",
              fontWeight: canContinue ? 600 : 400,
            }}
            aria-live="polite"
            aria-atomic="true"
          >
            {count === 0
              ? "No interests selected"
              : `${count} interest${count === 1 ? "" : "s"} selected`}
          </p>
        </div>

        {/* ── CTA ── */}
        <Button
          variant="sky"
          disabled={!canContinue}
          onClick={handleContinue}
        >
          Continue to photos
        </Button>
      </div>
    </FlowShellV2>
  );
}
