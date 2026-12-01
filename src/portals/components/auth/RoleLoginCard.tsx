"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, KeyRound, Lock, ShieldCheck, Store, Tags, UserCheck, Wallet } from "lucide-react";
import { ROLE_META, type Role } from "@/portals/auth/roles";

function RoleIcon({ role }: { role: Role }) {
  const cls = "h-5 w-5 text-[var(--p-ink)]";
  switch (role) {
    case "SUPER_ADMIN":
      return <KeyRound className={cls} />;
    case "MODERATOR":
      return <ShieldCheck className={cls} />;
    case "TAXONOMY_MANAGER":
      return <Tags className={cls} />;
    case "FINANCE_OPS":
      return <Wallet className={cls} />;
    case "PARTNER_OWNER":
      return <Store className={cls} />;
    case "PARTNER_STAFF":
      return <UserCheck className={cls} />;
  }
}

export function RoleLoginCard({ role }: { role: Role }) {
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
      setError("Network error signing into portal.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[100dvh] items-center justify-center bg-[var(--p-warm-paper)] p-4">
      <div className="w-full max-w-md space-y-5 rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-white)] p-6 sm:p-8">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-lg font-extrabold tracking-tight text-[var(--p-ink)]">
              date<sup className="text-xs font-bold">2</sup>{" "}
              <span className="ml-1 rounded-[8px] bg-[var(--p-mist)] px-2 py-0.5 text-xs font-bold uppercase text-[var(--p-ink)]">
                {meta.portal}
              </span>
            </p>
            <h1 className="mt-2 text-2xl font-bold text-[var(--p-ink)]">
              {meta.label}
            </h1>
            <p className="mt-1 text-sm text-[var(--p-slate)]">{meta.tagline}</p>
          </div>
          <div
            style={{ backgroundColor: meta.accentHex }}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[8px] border border-[var(--p-ink-border)]"
          >
            <RoleIcon role={role} />
          </div>
        </div>

        <div className="rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-mist)] p-3.5 text-sm text-[var(--p-ink)]">
          <p className="font-bold">Demo Credentials (Pre-filled, UI Mock Mode)</p>
          <p className="mt-1 font-mono text-xs">
            Email: {meta.demoEmail}
            <br />
            Password: {meta.demoPassword}
          </p>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="portal-login-email"
              className="block text-sm font-semibold text-[var(--p-ink)]"
            >
              Role Email
            </label>
            <input
              id="portal-login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="min-h-[48px] w-full rounded-[8px] border border-[var(--p-sky-border)] bg-[var(--p-paper)] px-3 text-sm text-[var(--p-ink)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--p-lilac)]"
            />
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="portal-login-password"
              className="block text-sm font-semibold text-[var(--p-ink)]"
            >
              Password
            </label>
            <input
              id="portal-login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="min-h-[48px] w-full rounded-[8px] border border-[var(--p-sky-border)] bg-[var(--p-paper)] px-3 text-sm text-[var(--p-ink)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--p-lilac)]"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-[8px] bg-[var(--p-pink)] px-3 py-2 text-sm font-semibold text-[var(--p-ink)]"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[8px] bg-[var(--p-ink)] px-4 text-sm font-bold text-[var(--p-white)] hover:opacity-90 disabled:opacity-50"
          >
            <Lock className="h-4 w-4" />
            <span>
              {submitting ? "Signing in..." : `Sign in as ${meta.shortLabel}`}
            </span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="flex items-center justify-between border-t border-[var(--p-sky-border)] pt-3 text-sm">
          <Link
            href={meta.portal === "admin" ? "/admin/login" : "/partner/login"}
            className="font-semibold text-[var(--p-ink)] underline-offset-4 hover:underline"
          >
            All {meta.portal} logins
          </Link>
          <span className="text-[var(--p-muted)]">Target: {meta.homePath}</span>
        </div>
      </div>
    </div>
  );
}
