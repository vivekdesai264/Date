import React from "react";
import Link from "next/link";
import { PARTNER_ROLES, ROLE_META } from "@/portals/auth/roles";
import { PartnerBrandMark } from "@/components/partner/PartnerPrimitives";

export default function PartnerLoginChooserPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[var(--pt-warm-canvas)] p-4 sm:p-6">
      <div className="w-full max-w-2xl space-y-6 rounded-[24px] border border-[var(--pt-line)] bg-[var(--pt-white)] p-6 sm:p-8">
        <div className="space-y-3 rounded-[20px] border border-[var(--pt-line)] bg-[var(--pt-lime-soft)] p-5">
          <PartnerBrandMark />
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-[var(--pt-ink)]">
              Select Partner Role Login
            </h1>
            <p className="mt-1 text-sm text-[var(--pt-muted)]">
              Partner sessions use a separate cookie from admin operations and
              only open authorized venue pages.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {PARTNER_ROLES.map((role) => {
            const meta = ROLE_META[role];
            return (
              <Link
                key={role}
                href={meta.loginPath}
                className="flex min-h-[48px] flex-col justify-between rounded-[20px] border border-[var(--pt-line)] bg-[var(--pt-white)] p-5 transition-colors hover:bg-[var(--pt-sage)]"
              >
                <div>
                  <span className="inline-block rounded-full bg-[var(--pt-magenta)] px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--pt-white)]">
                    {meta.shortLabel}
                  </span>
                  <h2 className="mt-2.5 text-base font-bold text-[var(--pt-ink)]">
                    {meta.label}
                  </h2>
                  <p className="mt-1 text-xs leading-relaxed text-[var(--pt-muted)]">
                    {meta.tagline}
                  </p>
                </div>
                <span className="mt-4 inline-flex items-center justify-center rounded-[12px] bg-[var(--pt-lime)] px-3.5 py-2 text-xs font-bold text-[var(--pt-ink)]">
                  Log in at {meta.loginPath} →
                </span>
              </Link>
            );
          })}
        </div>

        <div className="border-t border-[var(--pt-line)] pt-3 text-xs text-[var(--pt-muted)]">
          Date² internal staff?{" "}
          <Link
            href="/admin/login"
            className="font-bold text-[var(--pt-ink)] underline underline-offset-4"
          >
            Go to Admin Logins
          </Link>
        </div>
      </div>
    </div>
  );
}
