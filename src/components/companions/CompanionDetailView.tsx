"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Languages,
  Lock,
  ShieldCheck,
  Star,
} from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { ProfileAvatar } from "@/components/home/ProfileAvatar";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import {
  getCompanionById,
  type CompanionProfileV2,
} from "@/lib/companions/companionsService";

export function CompanionDetailView({
  companionId,
}: {
  companionId: string;
}) {
  const [companion, setCompanion] = useState<CompanionProfileV2 | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getCompanionById(companionId)
      .then((found) => {
        if (active) setCompanion(found);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [companionId]);

  if (loading) {
    return (
      <OnboardingGuard requiredStage="completed">
        <AppShellV2
          activeNav="companions"
          topBarTitle="Companion profile"
          eyebrow="COMPANIONS"
          title="Loading profile..."
          backHref="/companions"
        >
          <div className="rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-8 text-center text-sm text-[var(--d2-muted)]">
            Loading companion details...
          </div>
        </AppShellV2>
      </OnboardingGuard>
    );
  }

  if (!companion) {
    return (
      <OnboardingGuard requiredStage="completed">
        <AppShellV2
          activeNav="companions"
          topBarTitle="Companion not found"
          eyebrow="COMPANIONS"
          title="Companion not found"
          subtitle="Choose an available Demo companion from the marketplace."
          backHref="/companions"
        >
          <Link href="/companions" className="v2-btn-primary">
            Back to Companions
          </Link>
        </AppShellV2>
      </OnboardingGuard>
    );
  }

  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="companions"
        topBarTitle={companion.name}
        eyebrow="PLATONIC SAFETY ESCROW · DEMO"
        title={`${companion.name}, ${companion.age}`}
        subtitle={`${companion.city} · ₹${companion.hourlyRate}/hr · ${companion.tagLine}`}
        backHref="/companions"
      >
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="min-w-0 space-y-5 lg:col-span-8">
            {/* Photo Gallery */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {companion.photos.map((photo, idx) => (
                <div
                  key={`${photo}-${idx}`}
                  className="aspect-[4/3] overflow-hidden rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)]"
                >
                  <img
                    src={photo}
                    alt={`${companion.name} photo ${idx + 1}`}
                    className="h-full w-full object-cover object-top"
                  />
                </div>
              ))}
            </div>

            {/* Bio & Specialties */}
            <section className="space-y-4 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                {companion.isVerified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--d2-pale-lime)] px-3 py-1 text-xs font-bold text-[var(--d2-pale-lime-ink)]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[var(--d2-blue)]" />
                    ID Verified (Demo)
                  </span>
                )}
                {companion.isBackgroundChecked && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--d2-muted-fill)] px-3 py-1 text-xs font-bold text-[var(--d2-ink)]">
                    <ShieldCheck className="h-3.5 w-3.5 text-[var(--d2-blue)]" />
                    Background Affirmed
                  </span>
                )}
              </div>

              <div>
                <h2 className="text-sm font-bold uppercase tracking-[0.06em] text-[var(--d2-muted)]">
                  About
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-[var(--d2-ink)]">
                  {companion.bio}
                </p>
              </div>

              <div className="grid grid-cols-1 gap-4 border-t border-[var(--d2-hairline)] pt-4 sm:grid-cols-2">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--d2-muted)]">
                    Specialties
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {companion.specialties.map((item) => (
                      <span
                        key={item}
                        className="rounded-full bg-[var(--d2-muted-fill)] px-2.5 py-1 text-xs font-semibold text-[var(--d2-ink)]"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--d2-muted)]">
                    Languages
                  </p>
                  <p className="mt-2 flex items-center gap-1.5 text-sm font-medium text-[var(--d2-ink)]">
                    <Languages className="h-4 w-4 text-[var(--d2-blue)]" />
                    <span>{companion.languages.join(", ")}</span>
                  </p>
                </div>
              </div>
            </section>

            {/* Reviews */}
            <section className="space-y-3 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-bold text-[var(--d2-ink)]">
                  Member feedback (Demo)
                </h2>
                <span className="inline-flex items-center gap-1 text-xs font-bold tabular-nums text-[var(--d2-ink)]">
                  <Star className="h-4 w-4 text-[var(--d2-blue)]" />
                  {companion.rating.toFixed(2)} ({companion.reviewCount} reviews)
                </span>
              </div>

              <div className="space-y-3">
                {companion.reviews.map((rev) => (
                  <div
                    key={rev.id}
                    className="rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] p-4"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[var(--d2-ink)]">
                        {rev.userName}
                      </span>
                      <span className="text-[var(--d2-muted)]">
                        {rev.rating.toFixed(1)} · {rev.date}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs leading-relaxed text-[var(--d2-ink)]">
                      {rev.comment}
                    </p>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Right Booking Card */}
          <aside className="min-w-0 space-y-4 lg:col-span-4">
            <div className="space-y-4 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5">
              <div className="flex items-center gap-3">
                <ProfileAvatar
                  name={companion.name}
                  photoUrl={companion.avatarUrl}
                  size="md"
                />
                <div>
                  <p className="text-lg font-bold tabular-nums text-[var(--d2-ink)]">
                    ₹{companion.hourlyRate}
                    <span className="text-xs font-normal text-[var(--d2-muted)]">
                      {" "}
                      / hour
                    </span>
                  </p>
                  <p className="text-xs text-[var(--d2-muted)]">
                    Demo Escrow Protected
                  </p>
                </div>
              </div>

              <div className="rounded-[14px] bg-[var(--d2-pale-lime)] p-3.5 text-xs leading-relaxed text-[var(--d2-pale-lime-ink)]">
                <p className="flex items-center gap-1.5 font-bold">
                  <Lock className="h-3.5 w-3.5 text-[var(--d2-blue)]" />
                  Public Event Policy
                </p>
                <p className="mt-1 text-[var(--d2-pale-lime-muted)]">
                  Bookings apply strictly to verified public venues with OTP check-in and SOS controls. Demo mode does not process money.
                </p>
              </div>

              <Link
                href={`/companions/${encodeURIComponent(companion.id)}/book`}
                className="v2-btn-primary w-full"
              >
                Book Safety Escrow (Demo)
              </Link>
            </div>
          </aside>
        </div>
      </AppShellV2>
    </OnboardingGuard>
  );
}
