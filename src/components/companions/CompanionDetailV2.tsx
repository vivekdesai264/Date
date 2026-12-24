"use client";

import React from "react";
import Link from "next/link";
import { MapPin, ShieldCheck, Star } from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import { getCompanionByIdV2 } from "@/services/companions/companionService";

export function CompanionDetailV2({ companionId }: { companionId: string }) {
  const companion = getCompanionByIdV2(companionId);

  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="companions"
        topBarTitle="Companion profile"
        eyebrow="COMPANION ESCROW"
        title={companion ? `${companion.name}, ${companion.age}` : "Not found"}
        subtitle={
          companion?.tagLine ??
          "We could not find that companion profile."
        }
        backHref="/companions"
      >
        {!companion ? (
          <div className="rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-8 text-center">
            <Link href="/companions" className="v2-btn-primary inline-flex">
              Back to marketplace
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-5">
              <div className="overflow-hidden rounded-[22px] border border-[var(--d2-hairline)] bg-[var(--d2-card)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={companion.avatarUrl}
                  alt={companion.name}
                  className="aspect-[4/3] w-full object-cover object-[50%_20%]"
                />
                <div className="grid grid-cols-3 divide-x divide-[var(--d2-hairline)] border-t border-[var(--d2-hairline)] p-4 text-center">
                  <div>
                    <p className="inline-flex items-center gap-1 text-sm font-bold text-[var(--d2-ink)]">
                      <Star className="h-3.5 w-3.5 text-[var(--d2-blue)]" />
                      <span>{companion.rating}</span>
                    </p>
                    <p className="text-[11px] text-[var(--d2-muted)]">
                      {companion.reviewCount} reviews
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[var(--d2-ink)]">
                      Demo Escrow
                    </p>
                    <p className="text-[11px] text-[var(--d2-muted)]">
                      Protected
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[var(--d2-ink)]">
                      ID Verified
                    </p>
                    <p className="text-[11px] text-[var(--d2-muted)]">
                      Checked
                    </p>
                  </div>
                </div>
              </div>

              <Link
                href={`/companions/${encodeURIComponent(companion.id)}/book`}
                className="flex min-h-[48px] w-full items-center justify-center rounded-[12px] bg-[var(--d2-lime)] px-5 text-sm font-bold text-[var(--d2-ink-on-lime)] hover:bg-[var(--d2-lime-hover)]"
              >
                Book Safety Escrow · ₹{companion.hourlyRate}/hr
              </Link>
            </div>

            <div className="space-y-4 lg:col-span-7">
              <section className="space-y-3 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-[var(--d2-lime)] px-3 py-1 text-xs font-bold text-[var(--d2-ink-on-lime)]">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Background &amp; ID Checked
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs text-[var(--d2-muted)]">
                    <MapPin className="h-3.5 w-3.5" />
                    {companion.city}
                  </span>
                </div>

                <div>
                  <h2 className="text-xs font-bold uppercase tracking-[0.08em] text-[var(--d2-muted)]">
                    About Companion
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-[var(--d2-ink)]">
                    {companion.bio}
                  </p>
                </div>

                <div>
                  <h2 className="text-xs font-bold uppercase tracking-[0.08em] text-[var(--d2-muted)]">
                    Spoken Languages
                  </h2>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {companion.languages.map((l) => (
                      <span
                        key={l}
                        className="rounded-full bg-[var(--d2-muted-fill)] px-3 py-1 text-xs font-semibold text-[var(--d2-ink)]"
                      >
                        {l}
                      </span>
                    ))}
                  </div>
                </div>

                <div>
                  <h2 className="text-xs font-bold uppercase tracking-[0.08em] text-[var(--d2-muted)]">
                    Event Specialties
                  </h2>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {companion.specialties.map((s) => (
                      <span
                        key={s}
                        className="rounded-full bg-[var(--d2-pale-lime)] px-3 py-1 text-xs font-semibold text-[var(--d2-pale-lime-ink)]"
                      >
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              </section>

              <section className="space-y-3 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-5">
                <h2 className="text-xs font-bold uppercase tracking-[0.08em] text-[var(--d2-muted)]">
                  Client Reviews ({companion.reviews.length})
                </h2>
                <div className="space-y-3">
                  {companion.reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] p-4 text-xs"
                    >
                      <div className="flex items-center justify-between font-bold text-[var(--d2-ink)]">
                        <span>{rev.userName}</span>
                        <span>★ {rev.rating.toFixed(1)}</span>
                      </div>
                      <p className="mt-1 text-[var(--d2-ink)]">{rev.comment}</p>
                      <p className="mt-1 text-[var(--d2-muted)]">{rev.date}</p>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>
        )}
      </AppShellV2>
    </OnboardingGuard>
  );
}
