"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Coffee, Lock } from "lucide-react";
import {
  PARTNER_ROLE_LABELS,
  canAccessPartnerRoute,
  getDefaultPartnerRoute,
  setPartnerSessionCookies,
  type PartnerRole,
} from "@/lib/roles";
import { DEFAULT_PARTNER_PROFILE } from "@/services/partner";

const PARTNER_META: Record<PartnerRole, { email: string; summary: string }> = {
  PARTNER_OWNER: {
    email: "owner@thirdwave-partner.example",
    summary: "Manage venue profile, monthly commission statements, and voucher check-ins.",
  },
  PARTNER_STAFF: {
    email: "foh.staff@thirdwave-partner.example",
    summary: "Front-of-House voucher redemption only. Billing and settings remain restricted.",
  },
};

function PartnerLoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const requestedNext = searchParams.get("next");

  const [selectedRole, setSelectedRole] =
    useState<PartnerRole>("PARTNER_OWNER");
  const [email, setEmail] = useState(PARTNER_META.PARTNER_OWNER.email);
  const [password, setPassword] = useState("••••••••••••");
  const [error, setError] = useState("");

  const handleRoleChange = (nextRole: PartnerRole) => {
    setSelectedRole(nextRole);
    setEmail(PARTNER_META[nextRole].email);
    setError("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError("Please enter your partner email and password.");
      return;
    }

    setPartnerSessionCookies(selectedRole, DEFAULT_PARTNER_PROFILE.venueId);

    const target =
      requestedNext && canAccessPartnerRoute(selectedRole, requestedNext)
        ? requestedNext
        : getDefaultPartnerRoute(selectedRole);

    router.replace(target);
  };

  return (
    <div className="min-h-dvh bg-[#F8FAFC] flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-4xl rounded-2xl bg-white border border-slate-200/80 shadow-sm overflow-hidden grid grid-cols-1 md:grid-cols-12">
        {/* Left Overview Panel */}
        <div className="md:col-span-5 bg-[#FCFAF7] border-b md:border-b-0 md:border-r border-slate-200/80 p-6 sm:p-8 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="w-8 h-8 rounded-lg bg-[#165CE0] text-white flex items-center justify-center">
                <Coffee className="w-4 h-4" />
              </span>
              <span className="text-base font-medium tracking-tight text-slate-900">
                date² Partner
              </span>
            </div>

            <div className="space-y-2 pt-2">
              <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-slate-900">
                Partner Cafe Portal
              </h1>
              <p className="text-sm font-normal leading-relaxed text-slate-500">
                Redeem diner date vouchers at front-of-house, track monthly referral commissions, and keep venue safety badges up to date.
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200/80">
            <Link
              href="/admin/login"
              className="inline-flex text-xs font-medium text-[#165CE0] hover:underline"
            >
              Internal Admin Console →
            </Link>
          </div>
        </div>

        {/* Right Sign-In Form */}
        <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-center">
          <div className="mb-6">
            <h2 className="text-lg font-medium tracking-tight text-slate-900">
              Sign in to Partner Portal
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Select Venue Owner or Front-of-House Staff to start a locked session.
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
                Partner role
              </span>
              <select
                value={selectedRole}
                onChange={(e) =>
                  handleRoleChange(e.target.value as PartnerRole)
                }
                className="w-full min-h-[48px] px-3.5 rounded-xl bg-white border border-slate-200 text-sm font-medium text-slate-900 focus:outline-none focus:border-[#165CE0]"
              >
                <option value="PARTNER_OWNER">
                  {PARTNER_ROLE_LABELS.PARTNER_OWNER} (PARTNER_OWNER)
                </option>
                <option value="PARTNER_STAFF">
                  {PARTNER_ROLE_LABELS.PARTNER_STAFF} (PARTNER_STAFF)
                </option>
              </select>
              <p className="text-xs text-slate-500">
                {PARTNER_META[selectedRole].summary}
              </p>
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">
                Partner email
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
                Password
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

export default function PartnerLoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-dvh bg-[#F8FAFC] flex items-center justify-center text-sm text-slate-500">
          Loading sign in...
        </div>
      }
    >
      <PartnerLoginContent />
    </Suspense>
  );
}
