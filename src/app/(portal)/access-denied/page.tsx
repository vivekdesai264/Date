import React from "react";
import Link from "next/link";
import { ShieldAlert } from "lucide-react";

export default async function AccessDeniedPage({
  searchParams,
}: {
  searchParams: Promise<{ role?: string; home?: string; from?: string }>;
}) {
  const params = await searchParams;
  const roleLabel = params.role ?? "Current Session";
  const homeHref = params.home?.startsWith("/") ? params.home : "/admin/login";
  const attempted = params.from ?? "restricted route";

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[var(--p-warm-paper)] p-4">
      <div className="w-full max-w-md space-y-5 rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-white)] p-6 text-center sm:p-8">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[12px] bg-[var(--danger-soft)]">
          <ShieldAlert className="h-6 w-6 text-[var(--danger)]" />
        </div>
        <div>
          <p className="inline-block rounded-full bg-[var(--magenta)] px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--white)]">
            403 · ROLE ACCESS DENIED
          </p>
          <h1 className="mt-2 text-2xl font-bold text-[var(--ink)]">
            Access Restricted
          </h1>
          <p className="mt-2 text-sm text-[var(--muted)]">
            Role <strong className="text-[var(--ink)]">{roleLabel}</strong> is
            not authorized to open{" "}
            <code className="font-mono text-xs">{attempted}</code>.
          </p>
        </div>

        <div className="space-y-2.5">
          <Link
            href={homeHref}
            className="flex min-h-[48px] w-full items-center justify-center rounded-[12px] bg-[var(--lime)] px-4 text-sm font-bold text-[var(--ink)] hover:bg-[var(--lime-hover)]"
          >
            Go to Your Role Home ({homeHref})
          </Link>
          <div className="flex justify-center gap-4 pt-1 text-sm font-semibold text-[var(--p-ink)]">
            <Link href="/admin/login" className="underline">
              Admin Logins
            </Link>
            <Link href="/partner/login" className="underline">
              Partner Logins
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
