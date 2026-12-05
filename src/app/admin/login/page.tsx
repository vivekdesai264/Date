"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, ShieldCheck } from "lucide-react";
import {
  ADMIN_ROLE_LABELS,
  canAccessAdminRoute,
  getDefaultAdminRoute,
  setAdminSessionCookies,
  type AdminRole,
} from "@/lib/roles";

const ROLE_EMAILS: Record<AdminRole, { email: string; summary: string }> = {
  SUPER_ADMIN: {
    email: "superadmin@date2.app",
    summary: "Full console access and live taxonomy publishing.",
  },
  PRODUCT_MANAGER: {
    email: "community@date2.app",
    summary: "Inclusive taxonomy schema and staging preview.",
  },
  MODERATOR: {
    email: "trust.ops@date2.app",
    summary: "Moderation incident feed and violation review.",
  },
  SENIOR_MODERATOR: {
    email: "senior.mod@date2.app",
    summary: "Appeal adjudication, KYC review, and SOS monitoring.",
  },
  KYC_REVIEWER: {
    email: "kyc@date2.app",
    summary: "Government ID OCR fields and confidence queue.",
  },
  FINANCE_ADMIN: {
    email: "finance@date2.app",
    summary: "Double-entry ledger, CSV export, and refunds.",
  },
  DISPATCH_OPERATOR: {
    email: "dispatch@date2.app",
    summary: "Live SOS dispatch map and escrow dispute freeze.",
  },
};

function AdminLoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedNext = searchParams.get("next");

  const [selectedRole, setSelectedRole] = useState<AdminRole>("SUPER_ADMIN");
  const [email, setEmail] = useState(ROLE_EMAILS.SUPER_ADMIN.email);
  const [password, setPassword] = useState("••••••••••••");
  const [error, setError] = useState("");

  const handleRoleChange = (nextRole: AdminRole) => {
    setSelectedRole(nextRole);
    setEmail(ROLE_EMAILS[nextRole].email);
    setError("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError("Please enter your operator email and passphrase.");
      return;
    }

    setAdminSessionCookies(selectedRole, email.trim());

    const target =
      requestedNext && canAccessAdminRoute(selectedRole, requestedNext)
        ? requestedNext
        : getDefaultAdminRoute(selectedRole);

    router.replace(target);
  };

  return (
    <div className="min-h-dvh bg-[#F8FAFC] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-4xl rounded-2xl bg-white border border-slate-200/80 shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* Left Overview Panel */}
        <div className="md:col-span-5 bg-[#FCFAF7] border-b md:border-b-0 md:border-r border-slate-200/80 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-[#165CE0] text-white text-sm font-semibold flex items-center justify-center">
                d²
              </span>
              <span className="text-base font-medium tracking-tight text-slate-900">
                date² Console
              </span>
            </div>

            <div className="space-y-2 pt-2">
              <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-slate-900">
                Operations &amp; Safety
              </h1>
              <p className="text-sm font-normal leading-relaxed text-slate-500">
                Role-locked workspace for taxonomy, moderation appeals, financial reconciliation, OCR-only KYC, and live SOS dispatch.
              </p>
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-slate-200/80">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-600">
              <ShieldCheck className="w-4 h-4 text-[#165CE0] shrink-0" />
              <span>Single-role locked session upon sign in</span>
            </div>
            <Link
              href="/partner/login"
              className="inline-flex text-xs font-medium text-[#165CE0] hover:underline"
            >
              Switch to Partner Cafe Portal →
            </Link>
          </div>
        </div>

        {/* Right Sign-In Form */}
        <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
          <div className="mb-6">
            <h2 className="text-lg font-medium tracking-tight text-slate-900">
              Sign in to your account
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Choose your assigned staff role to initialize a locked session.
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-sm font-medium text-rose-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">
                Staff role
              </span>
              <select
                value={selectedRole}
                onChange={(e) => handleRoleChange(e.target.value as AdminRole)}
                className="w-full min-h-[48px] px-3.5 rounded-xl bg-white border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:border-[#165CE0]"
              >
                {(Object.keys(ADMIN_ROLE_LABELS) as AdminRole[]).map((role) => (
                  <option key={role} value={role}>
                    {ADMIN_ROLE_LABELS[role]}
                  </option>
                ))}
              </select>
              <p className="text-xs text-slate-500">
                {ROLE_EMAILS[selectedRole].summary}
              </p>
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">
                Work email
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full min-h-[48px] px-3.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#165CE0]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">
                Passphrase
              </span>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full min-h-[48px] px-3.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-900 focus:outline-none focus:border-[#165CE0]"
              />
            </label>

            <button
              type="submit"
              className="w-full min-h-[48px] rounded-xl bg-[#165CE0] text-white text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-[#124EC2] transition-colors cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              Sign in
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-[#F8FAFC] flex items-center justify-center text-sm text-slate-500">
          Loading sign in...
        </div>
      }
    >
      <AdminLoginContent />
    </Suspense>
  );
}
