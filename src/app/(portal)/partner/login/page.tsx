import React from "react";
import Link from "next/link";
import { PARTNER_ROLES, ROLE_META } from "@/portals/auth/roles";

export default function PartnerLoginChooserPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[var(--p-warm-paper)] p-4">
      <div className="w-full max-w-2xl space-y-6 rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-white)] p-6 sm:p-8">
        <div>
          <p className="text-lg font-extrabold text-[var(--p-ink)]">
            date<sup className="text-xs font-bold">2</sup> · Partner Portal
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[var(--p-ink)]">
            Select Partner Role Login
          </h1>
          <p className="mt-1 text-sm text-[var(--p-slate)]">
            Partner sessions use a separate cookie from admin operations and
            only open authorized venue pages.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {PARTNER_ROLES.map((role) => {
            const meta = ROLE_META[role];
            return (
              <Link
                key={role}
                href={meta.loginPath}
                className="flex flex-col justify-between rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-paper)] p-4 transition-colors hover:bg-[var(--p-mist)]"
              >
                <div>
                  <span
                    style={{ backgroundColor: meta.accentHex }}
                    className="inline-block rounded-[8px] border border-[var(--p-ink-border)] px-2.5 py-0.5 text-xs font-bold text-[var(--p-ink)]"
                  >
                    {role}
                  </span>
                  <h2 className="mt-2 text-base font-bold text-[var(--p-ink)]">
                    {meta.label}
                  </h2>
                  <p className="mt-1 text-sm text-[var(--p-slate)]">
                    {meta.tagline}
                  </p>
                </div>
                <span className="mt-3 text-xs font-bold text-[var(--p-ink)] underline">
                  Sign in at {meta.loginPath} →
                </span>
              </Link>
            );
          })}
        </div>

        <div className="border-t border-[var(--p-sky-border)] pt-3 text-sm text-[var(--p-slate)]">
          Date² internal staff?{" "}
          <Link href="/admin/login" className="font-bold text-[var(--p-ink)] underline">
            Go to Admin Logins
          </Link>
        </div>
      </div>
    </div>
  );
}
