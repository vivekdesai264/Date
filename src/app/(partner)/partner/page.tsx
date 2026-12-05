"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import api from "@/lib/api";
import type { PartnerOverviewResponse, PartnerUser, Venue } from "@/lib/types";
import { formatPaiseToINR } from "@/lib/utils";
import { useAuth } from "@/lib/auth/AuthContext";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/ErrorState";
import {
  QrCode,
  Users,
  Percent,
  CheckCircle2,
  Clock,
  ArrowRight,
  ExternalLink,
  MapPin,
  RefreshCw,
  Sparkles,
} from "lucide-react";

export default function PartnerHomePage() {
  const { user } = useAuth();
  const venueUser = user as PartnerUser | null;

  // 1. Fetch Venue Profile
  const {
    data: venueData,
    isLoading: isVenueLoading,
  } = useQuery<{ venue_user: PartnerUser; venue: Venue }>({
    queryKey: ["partner", "me"],
    queryFn: () => api.getPartnerMe(),
  });

  // 2. Fetch Partner Overview Metrics (PRD §5.3)
  const {
    data: overview,
    isLoading: isOverviewLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery<PartnerOverviewResponse>({
    queryKey: ["partner", "overview"],
    queryFn: () => api.getPartnerOverview(),
    refetchInterval: 30000,
  });

  const venue = venueData?.venue;
  const isLoading = isVenueLoading || isOverviewLoading;

  if (isError) {
    const err = error as { message?: string; code?: string; requestId?: string } | null;
    return (
      <div className="py-8">
        <ErrorState
          title="Partner Dashboard Unavailable"
          message={err?.message || "Failed to load partner overview metrics"}
          code={err?.code}
          requestId={err?.requestId}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  const onboardingSteps = [
    { label: "Venue Profile & Name", done: overview?.onboarding?.steps?.profile ?? true, href: "/partner/profile" },
    { label: "Map Coordinates & Pin", done: overview?.onboarding?.steps?.coordinates ?? true, href: "/partner/profile" },
    { label: "Spend Tier (₹500–₹5,000)", done: overview?.onboarding?.steps?.spend_tier ?? true, href: "/partner/profile" },
    { label: "Dietary Preferences", done: overview?.onboarding?.steps?.dietary ?? true, href: "/partner/profile" },
    { label: "Queer-Friendly Badge Verification", done: overview?.onboarding?.steps?.badges ?? false, href: "/partner/profile" },
  ];

  const completionPct = overview?.onboarding?.completion_percentage ?? 80;

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* ── Welcome Banner with Big Validate Button ─────────────────── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-purple-600 dark:text-purple-400">
              Welcome back, {venueUser?.name || "Partner"}
            </span>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              {isLoading ? <Skeleton className="h-8 w-60" /> : venue?.name || "The Humming Tree Cafe"}
            </h1>
            <p className="flex items-center gap-1.5 text-xs text-slate-500">
              <MapPin className="h-3.5 w-3.5 text-slate-400" />
              <span>{venue?.address || "12th Main Rd, Indiranagar, Bengaluru, Karnataka 560038"}</span>
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => refetch()}
              isLoading={isFetching}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              className="hidden sm:inline-flex"
            >
              Refresh
            </Button>

            {/* Big Prominent Voucher Validator Button */}
            <Link href="/partner/validator" className="w-full sm:w-auto">
              <Button
                variant="primary"
                size="lg"
                leftIcon={<QrCode className="h-5 w-5" />}
                className="w-full bg-purple-600 hover:bg-purple-700 shadow-md text-sm font-bold"
              >
                Validate Diner Voucher
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* ── Key Metrics Cards (Today's Redemptions, Footfall, Commission) ── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {/* 1. Today's Redemptions */}
        <Link
          href="/partner/validator"
          className="group block rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition-all dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Today&apos;s Redemptions
            </span>
            <div className="rounded-lg bg-purple-50 p-2 text-purple-600 dark:bg-purple-950 dark:text-purple-400">
              <QrCode className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            {isLoading ? (
              <Skeleton className="h-8 w-20" />
            ) : (
              <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {overview?.today_vouchers_redeemed ?? 14} Diners
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500 group-hover:text-purple-600 transition-colors">
            10% instant discount applied →
          </p>
        </Link>

        {/* 2. Month Footfall */}
        <Link
          href="/partner/statements"
          className="group block rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition-all dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Month Footfall
            </span>
            <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600 dark:bg-emerald-950 dark:text-emerald-400">
              <Users className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            {isLoading ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {overview?.month_footfall ?? 168} Couples
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500 group-hover:text-emerald-600 transition-colors">
            Verified dating &amp; companion diners →
          </p>
        </Link>

        {/* 3. Commission Accrued */}
        <Link
          href="/partner/statements"
          className="group block rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition-all dark:border-slate-800 dark:bg-slate-900"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
              Commission Accrued (Est.)
            </span>
            <div className="rounded-lg bg-amber-50 p-2 text-amber-600 dark:bg-amber-950 dark:text-amber-400">
              <Percent className="h-4 w-4" />
            </div>
          </div>
          <div className="mt-3">
            {isLoading ? (
              <Skeleton className="h-8 w-24" />
            ) : (
              <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
                {formatPaiseToINR(overview?.commission_accrued_paise ?? 210000)}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500 group-hover:text-amber-600 transition-colors">
            10% standard platform referral split →
          </p>
        </Link>
      </div>

      {/* ── Onboarding Completion Checklist (PRD §5.3) ──────────────── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-purple-600" />
              <span>Venue Onboarding &amp; Verification Progress</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Complete all five milestones to maximize diner discovery on the Safe Companionship mobile app.
            </p>
          </div>
          <span className="text-xs font-bold font-mono text-purple-600 bg-purple-50 px-2.5 py-1 rounded-full dark:bg-purple-950 dark:text-purple-300">
            {completionPct}% Complete
          </span>
        </div>

        {/* Progress Bar */}
        <div className="w-full bg-slate-100 rounded-full h-2.5 dark:bg-slate-800 overflow-hidden">
          <div
            className="bg-purple-600 h-2.5 rounded-full transition-all duration-500"
            style={{ width: `${completionPct}%` }}
          />
        </div>

        {/* Checklist Items */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 pt-2">
          {onboardingSteps.map((step, idx) => (
            <Link
              key={idx}
              href={step.href}
              className="flex items-center justify-between p-2.5 rounded-lg border border-slate-100 bg-slate-50/60 hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-950 dark:hover:bg-slate-800/60 transition-colors"
            >
              <div className="flex items-center gap-2.5">
                {step.done ? (
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                ) : (
                  <Clock className="h-4 w-4 text-amber-500 shrink-0" />
                )}
                <span className={`text-xs font-medium ${step.done ? "text-slate-800 dark:text-slate-200" : "text-slate-500 font-normal"}`}>
                  {step.label}
                </span>
              </div>
              <ArrowRight className="h-3 w-3 text-slate-400" />
            </Link>
          ))}
        </div>
      </div>

      {/* ── Latest Statement & Quick Links ──────────────────────────── */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="space-y-0.5">
          <p className="text-xs font-bold text-slate-900 dark:text-white">
            Latest Statement: November 2026 (Active)
          </p>
          <p className="text-[11px] text-slate-500">
            Statement ID: <span className="font-mono">{overview?.latest_statement_id || "stmt_2026_11_ven01"}</span> • Reconciled monthly via Razorpay
          </p>
        </div>

        <Link href="/partner/statements">
          <Button variant="outline" size="sm" rightIcon={<ExternalLink className="h-3.5 w-3.5" />}>
            View Monthly Statements
          </Button>
        </Link>
      </div>
    </div>
  );
}
