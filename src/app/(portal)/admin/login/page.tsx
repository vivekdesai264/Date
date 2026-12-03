import React from "react";
import Link from "next/link";
import { ADMIN_ROLES, ROLE_META } from "@/portals/auth/roles";

export default function AdminLoginChooserPage() {
  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[var(--a-canvas)] p-4 sm:p-6">
      <div className="w-full max-w-4xl space-y-6 rounded-[20px] border border-[var(--a-line)] bg-[var(--a-surface)] p-6 shadow-[var(--a-shadow)] sm:p-8">
        <div
          style={{
            background:
              "linear-gradient(135deg, var(--a-tint) 0%, var(--a-tint-2) 100%)",
          }}
          className="rounded-[16px] border border-[var(--a-line)] p-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-lg font-extrabold text-[var(--a-ink)]">
              date<sup className="text-xs font-bold">2</sup> · Admin Portal
            </p>
            <span className="rounded-full bg-[var(--a-aqua)] px-3 py-1 text-xs font-bold text-[var(--a-ink)]">
              Operations Governance
            </span>
          </div>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[var(--a-ink)] sm:text-[28px]">
            Select Your Operations Role
          </h1>
          <p className="mt-1 text-sm text-[var(--a-text-2)]">
            Separate HMAC-signed session per role. Admin cookies cannot access
            partner routes.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {ADMIN_ROLES.map((role) => {
            const meta = ROLE_META[role];
            return (
              <Link
                key={role}
                href={meta.loginPath}
                className="flex min-h-[48px] flex-col justify-between rounded-[16px] border border-[var(--a-line)] bg-[var(--a-surface)] p-4 shadow-[var(--a-shadow)] transition-colors hover:bg-[var(--a-tint-2)]"
              >
                <div>
                  <span className="inline-block rounded-full bg-[var(--a-tint)] px-2.5 py-0.5 text-[11px] font-bold uppercase text-[var(--a-ink)] border border-[var(--a-line)]">
                    {role}
                  </span>
                  <h2 className="mt-2 text-base font-bold text-[var(--a-ink)]">
                    {meta.label}
                  </h2>
                  <p className="mt-1 text-sm text-[var(--a-text-2)]">
                    {meta.tagline}
                  </p>
                </div>
                <span className="mt-3 text-xs font-bold text-[var(--a-ink)] underline decoration-[var(--a-aqua)] decoration-2 underline-offset-4">
                  Sign in at {meta.loginPath} →
                </span>
              </Link>
            );
          })}
        </div>

        <div className="border-t border-[var(--a-line)] pt-3 text-sm text-[var(--a-text-2)]">
          Looking for the venue B2B portal?{" "}
          <Link
            href="/partner/login"
            className="font-bold text-[var(--a-ink)] underline decoration-[var(--a-aqua)] decoration-2 underline-offset-4"
          >
            Switch to Partner Logins
          </Link>
        </div>
      </div>
    </div>
  );
}
