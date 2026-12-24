"use client";

import React from "react";
import { CalendarHeart, Handshake, ShieldCheck, Users } from "lucide-react";
import { Date2Logo } from "@/components/auth/Date2Logo";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { AppShellV2 } from "@/components/v2/AppShellV2";

const VALUES = [
  {
    title: "Radical Inclusivity",
    description:
      "Express yourself without binary boundaries with custom pronouns, gender identities, orientations, and connection intents.",
    icon: Users,
  },
  {
    title: "Identity Assurance & Privacy",
    description:
      "Camera verification checks are designed around transient browser memory without permanent raw biometric uploads.",
    icon: ShieldCheck,
  },
  {
    title: "On-Demand Companion Escrow",
    description:
      "Vetted platonic companions for public events with check-in OTP verification and emergency SOS access (Demo mode).",
    icon: Handshake,
  },
  {
    title: "AI Date Planning",
    description:
      "Budget-first chronological itineraries with partner discount vouchers.",
    icon: CalendarHeart,
  },
] as const;

export default function AboutPage() {
  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="profile"
        topBarTitle="About Date²"
        eyebrow="ABOUT"
        title="About Date²"
        subtitle="Talk to real souls! Version 1.0.0"
        backHref="/profile/settings"
      >
        <div className="mx-auto max-w-2xl space-y-6">
          <div className="flex flex-col items-center gap-2 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] p-6 text-center">
            <Date2Logo height={32} />
            <p className="mt-1 text-xs font-semibold text-[var(--d2-pale-lime-ink)]">
              Inclusive dating, genuine friendships, and curated real-world plans.
            </p>
            <p className="text-[11px] text-[var(--d2-pale-lime-muted)]">
              Web App Preview · Version 1.0.0
            </p>
          </div>

          <div className="space-y-3 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5">
            {VALUES.map((val) => {
              const Icon = val.icon;
              return (
                <div
                  key={val.title}
                  className="flex items-start gap-3.5 rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] p-4"
                >
                  <Icon className="mt-0.5 h-5 w-5 shrink-0 text-[var(--d2-blue)]" />
                  <div>
                    <h2 className="text-sm font-bold text-[var(--d2-ink)]">
                      {val.title}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--d2-muted)]">
                      {val.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <p className="text-center text-xs text-[var(--d2-muted)]">
            © 2026 Date² Technologies Inc. All rights reserved.
          </p>
        </div>
      </AppShellV2>
    </OnboardingGuard>
  );
}
