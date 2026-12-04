"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Lock, QrCode, Store } from "lucide-react";
import { ROLE_META, type PartnerRole } from "@/portals/auth/roles";
import { PartnerBrandMark } from "./PartnerPrimitives";

export function PartnerLoginCard({ role }: { role: PartnerRole }) {
  const router = useRouter();
  const meta = ROLE_META[role];
  const [email, setEmail] = useState(meta.demoEmail);
  const [password, setPassword] = useState(meta.demoPassword);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/portal/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role, email, password }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        redirectTo?: string;
      };
      if (!res.ok || !data.ok) {
        setError(data.error ?? "Sign-in failed.");
        return;
      }
      router.push(data.redirectTo ?? meta.homePath);
      router.refresh();
    } catch {
      setError("Network error signing into partner portal.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] w-full overflow-x-hidden bg-[var(--pt-warm-canvas)] text-[var(--pt-ink)]">
      <div className="mx-auto flex min-h-[100dvh] max-w-5xl flex-col justify-center gap-6 px-4 py-8 sm:px-6 lg:grid lg:grid-cols-12 lg:items-center lg:gap-8">
        {/* Left Client-Family Soft Lime / White Summary Card */}
        <section className="space-y-5 rounded-[24px] border border-[var(--pt-line)] bg-[var(--pt-lime-soft)] p-6 sm:p-8 lg:col-span-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <PartnerBrandMark />
          </div>

          <div className="space-y-2 pt-2">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--pt-muted)]">
              DATE SMART · PARTNER STUDIO
            </p>
            <h2 className="text-2xl font-bold tracking-tight text-[var(--pt-ink)] sm:text-[28px]">
              {role === "PARTNER_OWNER"
                ? "Run your verified Date² venue."
                : "Fast front-desk voucher check-ins."}
            </h2>
            <p className="text-sm leading-relaxed text-[var(--pt-muted)]">
              {meta.tagline}
            </p>
          </div>

          <div className="space-y-2.5 rounded-[16px] border border-[var(--pt-line)] bg-[var(--pt-white)] p-4 text-xs">
            <div className="flex items-center gap-2 font-semibold text-[var(--pt-ink)]">
              {role === "PARTNER_OWNER" ? (
                <Store className="h-4 w-4 shrink-0 text-[var(--pt-blue)]" />
              ) : (
                <QrCode className="h-4 w-4 shrink-0 text-[var(--pt-blue)]" />
              )}
              <span>
                {role === "PARTNER_OWNER"
                  ? "Onboarding studio, 10–15% statements & ROI"
                  : "Server-validated 10% instant voucher check-in"}
              </span>
            </div>
            <div className="flex items-center gap-2 text-[var(--pt-muted)]">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--pt-success)]" />
              <span>Isolated HMAC partner session cookie · Zero admin access</span>
            </div>
          </div>
        </section>

        {/* Right Form Card */}
        <section className="rounded-[24px] border border-[var(--pt-line)] bg-[var(--pt-white)] p-6 sm:p-8 lg:col-span-7">
          <div className="space-y-5">
            <div>
              <span className="inline-block rounded-full bg-[var(--pt-magenta)] px-3 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--pt-white)]">
                {meta.shortLabel}
              </span>
              <h1 className="mt-2.5 text-2xl font-bold text-[var(--pt-ink)]">
                Log in to {meta.label}
              </h1>
              <p className="mt-1 text-sm text-[var(--pt-muted)]">
                Good to see you. Use the demo credentials below or sign in cleanly.
              </p>
            </div>

            <div className="rounded-[14px] border border-[var(--pt-line)] bg-[var(--pt-sage)] p-3.5 text-xs text-[var(--pt-ink)]">
              <p className="font-bold">Demo Credentials (UI Preview)</p>
              <p className="mt-1 font-mono">
                Email: {meta.demoEmail}
                <br />
                Password: {meta.demoPassword}
              </p>
            </div>

            <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="partner-login-email"
                  className="block text-xs font-semibold uppercase tracking-[0.06em] text-[var(--pt-muted)]"
                >
                  Partner Email
                </label>
                <input
                  id="partner-login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="min-h-[48px] w-full rounded-[12px] border border-[var(--pt-line)] bg-[var(--pt-white)] px-3.5 text-sm text-[var(--pt-ink)]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="partner-login-password"
                  className="block text-xs font-semibold uppercase tracking-[0.06em] text-[var(--pt-muted)]"
                >
                  Password
                </label>
                <input
                  id="partner-login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="min-h-[48px] w-full rounded-[12px] border border-[var(--pt-line)] bg-[var(--pt-white)] px-3.5 text-sm text-[var(--pt-ink)]"
                />
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-[12px] border border-[var(--pt-danger)] bg-[var(--pt-danger-soft)] px-3.5 py-2.5 text-xs font-semibold text-[var(--pt-danger)]"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="flex min-h-[52px] w-full items-center justify-center gap-2 rounded-[12px] bg-[var(--pt-lime)] px-5 text-sm font-bold text-[var(--pt-ink)] transition-colors hover:bg-[var(--pt-lime-hover)] disabled:opacity-50"
              >
                <Lock className="h-4 w-4" />
                <span>{submitting ? "Logging in..." : "Log in"}</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--pt-line)] pt-3 text-xs">
              <Link
                href="/partner/login"
                className="font-semibold text-[var(--pt-ink)] underline-offset-4 hover:underline"
              >
                ← All partner roles
              </Link>
              <span className="font-mono text-[var(--pt-muted)]">
                Route: {meta.homePath}
              </span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
