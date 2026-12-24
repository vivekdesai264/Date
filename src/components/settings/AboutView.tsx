"use client";

import React from "react";
import Link from "next/link";
import {
  Handshake,
  HeartHandshake,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Date2Logo } from "@/components/auth/Date2Logo";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { AppShellV2 } from "@/components/v2/AppShellV2";

const VALUES: readonly {
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    title: "Radical Inclusivity",
    description:
      "Express yourself without binary boundaries — custom pronouns, orientations, and connection intentions.",
    icon: HeartHandshake,
  },
  {
    title: "Identity Assurance",
    description:
      "Document verification for Indian and international accounts alongside client-side verification checks (with companion KYC demo status).",
    icon: ShieldCheck,
  },
  {
    title: "On-Demand Companion Escrow (Demo)",
    description:
      "Browse companions for public events with check-in codes and demo escrow workflows inside this web preview.",
    icon: Handshake,
  },
  {
    title: "Curated Date Planning (Demo)",
    description:
      "Build multi-stop date itineraries with shared voting and demo venue vouchers.",
    icon: Sparkles,
  },
];

export function AboutView() {
  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="profile"
        topBarTitle="About Date²"
        eyebrow="SUPPORT & TRUST"
        title="About Date²"
        subtitle="Inclusive romance & verified companionship — web companion."
        backHref="/profile/settings"
      >
        <div className="mx-auto max-w-2xl space-y-5">
          <section className="rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] p-6 text-center">
            <div className="flex justify-center">
              <Date2Logo height={42} />
            </div>
            <p className="mt-3 text-sm font-semibold text-[var(--d2-pale-lime-ink)]">
              Date Smart • Connect Meaningfully
            </p>
            <p className="mt-1 text-xs text-[var(--d2-pale-lime-muted)]">
              Web App Preview · Local client mode (no live backend connected)
            </p>
          </section>

          <section className="divide-y divide-[var(--d2-hairline)] rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-5">
            {VALUES.map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="flex items-start gap-3.5 py-4">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[var(--d2-muted-fill)] text-[var(--d2-blue)]">
                    <Icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="text-sm font-bold text-[var(--d2-ink)]">
                      {item.title}
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--d2-muted)]">
                      {item.description}
                    </p>
                  </div>
                </div>
              );
            })}
          </section>

          <div className="flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/terms"
              className="inline-flex min-h-[44px] items-center rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-4 text-xs font-semibold text-[var(--d2-ink)] hover:bg-[var(--d2-muted-fill)]"
            >
              Terms of Service
            </Link>
            <Link
              href="/privacy-policy"
              className="inline-flex min-h-[44px] items-center rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-4 text-xs font-semibold text-[var(--d2-ink)] hover:bg-[var(--d2-muted-fill)]"
            >
              Privacy Policy
            </Link>
          </div>

          <p className="text-center text-[11px] text-[var(--d2-muted)]">
            © 2026 Date² Technologies Inc. All rights reserved.
          </p>
        </div>
      </AppShellV2>
    </OnboardingGuard>
  );
}
