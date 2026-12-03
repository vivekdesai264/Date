import React from "react";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { ROLE_META, type Role } from "@/portals/auth/roles";

export function AdminLoginShell({
  role,
  children,
}: {
  role: Role;
  children: React.ReactNode;
}) {
  const meta = ROLE_META[role];

  return (
    <div className="min-h-[100dvh] w-full overflow-x-hidden bg-[var(--a-canvas)] text-[var(--a-text)]">
      <div className="mx-auto grid min-h-[100dvh] w-full max-w-6xl grid-cols-1 items-center gap-6 px-4 py-6 sm:px-6 lg:grid-cols-12 lg:gap-8 lg:py-10">
        {/* Left Glanceable Gradient & Preview Column */}
        <section
          aria-label="Operations portal overview"
          style={{
            background:
              "linear-gradient(155deg, var(--a-tint) 0%, var(--a-sky) 100%)",
          }}
          className="flex flex-col justify-between gap-6 rounded-[20px] border border-[var(--a-line)] p-6 shadow-[var(--a-shadow)] sm:p-8 lg:col-span-5 lg:min-h-[540px]"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <Link
                href="/admin/login"
                className="inline-flex min-h-[40px] items-center rounded-[8px] px-1 text-lg font-extrabold tracking-tight text-[var(--a-ink)]"
              >
                date<sup className="text-xs font-bold">2</sup>
              </Link>
              <span className="rounded-full border border-[var(--a-line)] bg-[var(--a-surface)] px-3 py-1 text-xs font-bold uppercase tracking-[0.06em] text-[var(--a-ink)]">
                Admin Operations
              </span>
            </div>

            <div className="space-y-2 pt-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--a-aqua)] px-3 py-1 text-xs font-bold text-[var(--a-ink)]">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>{meta.shortLabel}</span>
              </span>
              <h2 className="text-2xl font-semibold tracking-tight text-[var(--a-ink)] sm:text-[28px]">
                {meta.label}
              </h2>
              <p className="text-sm leading-relaxed text-[var(--a-text-2)]">
                {meta.tagline}
              </p>
            </div>
          </div>

          <div className="space-y-3 rounded-[16px] border border-[var(--a-line)] bg-[var(--a-surface)] p-4 shadow-[var(--a-shadow)]">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-bold uppercase tracking-[0.08em] text-[var(--a-text-2)]">
                Isolated Session Boundary
              </p>
              <span className="h-2.5 w-8 rounded-full bg-[var(--a-aqua)]" />
            </div>
            <p className="text-sm font-medium text-[var(--a-ink)]">
              Role-scoped HMAC cookie · Dedicated landing route:{" "}
              <code className="rounded bg-[var(--a-tint)] px-1.5 py-0.5 font-mono text-xs text-[var(--a-ink)]">
                {meta.homePath}
              </code>
            </p>
          </div>
        </section>

        {/* Right Form Panel hosting read-only RoleLoginCard */}
        <section className="flex items-center justify-center rounded-[20px] border border-[var(--a-line)] bg-[var(--a-surface)] p-4 shadow-[var(--a-shadow)] sm:p-8 lg:col-span-7">
          <div className="admin-login-slot w-full max-w-md">{children}</div>
        </section>
      </div>
    </div>
  );
}
