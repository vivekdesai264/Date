"use client";

import React from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import api from "@/lib/api";
import type { AdminOverviewResponse } from "@/lib/types";
import { formatPaiseToINR, formatToIST } from "@/lib/utils";
import { useAuth } from "@/lib/auth/AuthContext";
import { useRealtimeSos } from "@/lib/realtime";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/ErrorState";
import {
  AlertTriangle,
  Users,
  FileCheck,
  Scale,
  CreditCard,
  ArrowRight,
  RefreshCw,
  Tag,
  History,
  Shield,
  Clock,
} from "lucide-react";

export default function AdminOverviewPage() {
  const { role } = useAuth();

  // Polling every 30 seconds per PRD §5.2
  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
    isFetching,
  } = useQuery<AdminOverviewResponse>({
    queryKey: ["admin", "overview"],
    queryFn: () => api.getAdminOverview(),
    refetchInterval: 30000, // 30 seconds polling
    refetchOnWindowFocus: true,
  });

  // Real-time SOS count channel (subscribes to live dispatch stream)
  const { sosCount, triggerMockSos } = useRealtimeSos(data?.active_sos_count);

  // Role permissions checks for widget visibility
  const isSuperAdmin = role === "SUPER_ADMIN" || !role;
  const canSeeKyc = isSuperAdmin || role === "TRUST_SAFETY_OPERATOR" || role === "SENIOR_MODERATOR";
  const canSeeModeration = isSuperAdmin || role === "TRUST_SAFETY_OPERATOR" || role === "SENIOR_MODERATOR";
  const canSeeFinance = isSuperAdmin || role === "FINANCE_OPS";
  const isTaxonomyRole = role === "PRODUCT_MANAGER" || role === "COMMUNITY_MANAGER";

  if (isError) {
    const err = error as { message?: string; code?: string; requestId?: string } | null;
    return (
      <div className="max-w-7xl mx-auto py-8">
        <ErrorState
          title="Admin Overview Unavailable"
          message={err?.message || "Failed to load admin overview metrics"}
          code={err?.code}
          requestId={err?.requestId}
          onRetry={() => refetch()}
        />
      </div>
    );
  }

  return (
    <div className="space-y-8 max-w-7xl mx-auto animate-fadeIn">
      {/* ── Top Header & Actions ────────────────────────────────────── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Operations &amp; Safety Overview
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <Clock className="h-3 w-3" />
              <span>30s polling</span>
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Real-time companion safety telemetry, moderation signals, and double-entry reconciliation.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => refetch()}
            isLoading={isFetching}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Refresh
          </Button>

          {/* Test button to simulate incoming real-time SOS */}
          <Button
            variant="outline"
            size="sm"
            onClick={triggerMockSos}
            className="hidden sm:inline-flex text-rose-600 border-rose-200 hover:bg-rose-50 dark:border-rose-900/50 dark:hover:bg-rose-950/40"
            title="Simulate incoming SOS distress ping"
          >
            + Test SOS Ping
          </Button>

          <Link href="/sos">
            <Button
              variant="danger"
              size="sm"
              leftIcon={<AlertTriangle className="h-4 w-4" />}
            >
              Open Live SOS Map
            </Button>
          </Link>
        </div>
      </div>

      {/* ── Role-Aware KPI Widgets Grid ─────────────────────────────── */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {/* 1. Active SOS Alerts Card (Always Visible) */}
        <Link
          href="/sos"
          className="group block rounded-2xl border border-rose-200 bg-white p-5 shadow-sm transition-all hover:shadow-md dark:border-rose-950/60 dark:bg-slate-900 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-rose-700 dark:text-rose-400">
              Active SOS Alerts
            </span>
            <div className={`rounded-xl p-2.5 transition-colors ${
              sosCount > 0
                ? "bg-rose-500 text-white shadow-sos animate-pulse"
                : "bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400"
            }`}>
              <AlertTriangle className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-rose-600">{sosCount}</span>
            {sosCount > 0 && (
              <Badge variant="danger" dot>
                URGENT DISPATCH
              </Badge>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 group-hover:text-rose-600 transition-colors">
            Live GPS telemetry trail &amp; escrow freeze →
          </p>
        </Link>

        {/* 2. Active Companion Bookings (Always Visible) */}
        <Link
          href="/sos"
          className="group block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:shadow-md dark:border-slate-800 dark:bg-slate-900 cursor-pointer"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
              Active Bookings
            </span>
            <div className="rounded-xl bg-brand-50 p-2.5 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4">
            {isLoading ? (
              <Skeleton className="h-9 w-20" />
            ) : (
              <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
                {data?.active_companion_bookings ?? 0}
              </span>
            )}
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 group-hover:text-brand-600 transition-colors">
            Checked-in via OTP / QR code →
          </p>
        </Link>

        {/* 3. KYC Queue Card (Operator, Moderator, Super Admin) */}
        {canSeeKyc && (
          <Link
            href="/kyc"
            className="group block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:shadow-md dark:border-slate-800 dark:bg-slate-900 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                KYC Review Queue
              </span>
              <div className="rounded-xl bg-amber-50 p-2.5 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
                <FileCheck className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              {isLoading ? (
                <Skeleton className="h-9 w-24" />
              ) : (
                <>
                  <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
                    {data?.kyc_queue?.pending ?? 0}
                  </span>
                  <span className="text-xs font-semibold text-amber-600">
                    ({data?.kyc_queue?.flagged ?? 0} flagged)
                  </span>
                </>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 group-hover:text-amber-600 transition-colors">
              Oldest wait: {data?.kyc_queue?.oldest_waiting_hours ?? 0}h (No face images) →
            </p>
          </Link>
        )}

        {/* 4. Moderation Incidents Card (Operator, Moderator, Super Admin) */}
        {canSeeModeration && (
          <Link
            href="/moderation"
            className="group block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:shadow-md dark:border-slate-800 dark:bg-slate-900 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                Moderation (24h)
              </span>
              <div className="rounded-xl bg-purple-50 p-2.5 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400">
                <Scale className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4 flex items-baseline gap-2">
              {isLoading ? (
                <Skeleton className="h-9 w-24" />
              ) : (
                <>
                  <span className="text-3xl font-extrabold text-slate-900 dark:text-white">
                    {(data?.moderation_24h?.nlp_triggers ?? 0) + (data?.moderation_24h?.nsfw_triggers ?? 0)}
                  </span>
                  <span className="text-xs font-semibold text-purple-600">
                    ({data?.moderation_24h?.pending_appeals ?? 0} appeals)
                  </span>
                </>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 group-hover:text-purple-600 transition-colors">
              {data?.moderation_24h?.nlp_triggers ?? 0} NLP • {data?.moderation_24h?.nsfw_triggers ?? 0} NSFW →
            </p>
          </Link>
        )}

        {/* 5. Finance Reconciliation (Strictly Finance Ops & Super Admin Only) */}
        {canSeeFinance && (
          <Link
            href="/finance"
            className="group block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:shadow-md dark:border-slate-800 dark:bg-slate-900 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                Settlements Today
              </span>
              <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                <CreditCard className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4">
              {isLoading ? (
                <Skeleton className="h-9 w-28" />
              ) : (
                <span className="text-2xl font-extrabold text-slate-900 dark:text-white">
                  {formatPaiseToINR(data?.finance_today?.successful_transactions_paise ?? 0)}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 group-hover:text-emerald-600 transition-colors">
              {data?.finance_today?.failed_mandates_grace ?? 0} failed mandates in grace →
            </p>
          </Link>
        )}

        {/* Taxonomy Quick Access (Shown to Product & Community Managers) */}
        {isTaxonomyRole && (
          <Link
            href="/taxonomy"
            className="group block rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-all hover:shadow-md dark:border-slate-800 dark:bg-slate-900 cursor-pointer"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                Taxonomy Manager
              </span>
              <div className="rounded-xl bg-brand-50 p-2.5 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400">
                <Tag className="h-5 w-5" />
              </div>
            </div>
            <div className="mt-4">
              <span className="text-2xl font-extrabold text-slate-900 dark:text-white">Active</span>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 group-hover:text-brand-600 transition-colors">
              Manage pronouns, orientations, and interest tags →
            </p>
          </Link>
        )}
      </div>

      {/* ── Quick Actions Grid ──────────────────────────────────────── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-800 dark:text-slate-200 mb-4">
          Quick Actions ({role?.replace(/_/g, " ") || "SUPER ADMIN"})
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <Link
            href="/sos"
            className="flex items-center gap-3 rounded-xl border border-slate-200 p-3.5 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60 transition-colors"
          >
            <div className="rounded-lg bg-rose-50 p-2 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400">
              <AlertTriangle className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Live Dispatch Map</p>
              <p className="text-[11px] text-slate-500">Monitor active bookings &amp; POI geofences</p>
            </div>
          </Link>

          {canSeeKyc && (
            <Link
              href="/kyc"
              className="flex items-center gap-3 rounded-xl border border-slate-200 p-3.5 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60 transition-colors"
            >
              <div className="rounded-lg bg-amber-50 p-2 text-amber-600 dark:bg-amber-950/60 dark:text-amber-400">
                <FileCheck className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Review Companion KYC</p>
                <p className="text-[11px] text-slate-500">Inspect Government ID OCR &amp; scores</p>
              </div>
            </Link>
          )}

          {canSeeModeration && (
            <Link
              href="/moderation"
              className="flex items-center gap-3 rounded-xl border border-slate-200 p-3.5 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60 transition-colors"
            >
              <div className="rounded-lg bg-purple-50 p-2 text-purple-600 dark:bg-purple-950/60 dark:text-purple-400">
                <Scale className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Moderation Appeals</p>
                <p className="text-[11px] text-slate-500">Adjudicate NLP / NSFW false positives</p>
              </div>
            </Link>
          )}

          {canSeeFinance && (
            <Link
              href="/finance"
              className="flex items-center gap-3 rounded-xl border border-slate-200 p-3.5 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60 transition-colors"
            >
              <div className="rounded-lg bg-emerald-50 p-2 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400">
                <CreditCard className="h-4 w-4" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Reconciliation &amp; Refunds</p>
                <p className="text-[11px] text-slate-500">Process refunds &amp; verify splits</p>
              </div>
            </Link>
          )}

          <Link
            href="/taxonomy"
            className="flex items-center gap-3 rounded-xl border border-slate-200 p-3.5 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60 transition-colors"
          >
            <div className="rounded-lg bg-brand-50 p-2 text-brand-600 dark:bg-brand-950/60 dark:text-brand-400">
              <Tag className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Taxonomy Config</p>
              <p className="text-[11px] text-slate-500">Localize tags &amp; validate discovery payload</p>
            </div>
          </Link>

          <Link
            href="/audit"
            className="flex items-center gap-3 rounded-xl border border-slate-200 p-3.5 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/60 transition-colors"
          >
            <div className="rounded-lg bg-slate-100 p-2 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              <History className="h-4 w-4" />
            </div>
            <div>
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200">Audit Trail</p>
              <p className="text-[11px] text-slate-500">Inspect immutable operator decision logs</p>
            </div>
          </Link>
        </div>
      </div>

      {/* ── Recent Immutable Audit Activity ─────────────────────────── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4 dark:border-slate-800">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Shield className="h-4 w-4 text-brand-600" />
              <span>Immutable Operator Decision Ledger</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Every sensitive operator action is justified with mandatory reason codes and recorded permanently.
            </p>
          </div>
          <Link
            href="/audit"
            className="flex items-center gap-1 text-xs font-semibold text-brand-600 hover:text-brand-700 dark:text-brand-400"
          >
            <span>View Full Ledger</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-4 divide-y divide-slate-100 dark:divide-slate-800">
          {isLoading ? (
            Array.from({ length: 2 }).map((_, i) => (
              <div key={i} className="py-3 flex items-center justify-between">
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-4 w-24" />
              </div>
            ))
          ) : (data?.recent_audit_activity ?? []).length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-500">No recent audit activity logged.</p>
          ) : (
            data?.recent_audit_activity.map((item) => (
              <div key={item.id} className="py-3 flex items-center justify-between text-sm">
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-800 dark:text-slate-200">
                      {item.operator_name}
                    </span>
                    <Badge variant="brand" size="sm">
                      {item.action}
                    </Badge>
                    <span className="text-xs text-slate-500 font-mono">
                      Target: {item.target_id}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 font-mono">
                    Reason: {item.reason_code}
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-xs text-slate-500">
                    {formatToIST(item.timestamp)}
                  </span>
                  <p className="text-[10px] text-slate-400 font-mono">{item.id}</p>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
