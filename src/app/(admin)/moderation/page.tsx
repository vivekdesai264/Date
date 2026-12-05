"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import api from "@/lib/api";
import { useAuth } from "@/lib/auth/AuthContext";
import { hasPermission } from "@/lib/permissions";
import { formatToIST } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import type {
  ModerationSource,
  ModerationStatus,
  ModerationIncidentsResponse,
  ModerationAppealsResponse,
} from "@/lib/types";
import {
  ShieldAlert,
  Search,
  RefreshCw,
  Lock,
  Layers,
  Scale,
} from "lucide-react";

export default function ModerationPage() {
  const { role, permissions } = useAuth();

  const [activeTab, setActiveTab] = useState<"INCIDENTS" | "APPEALS">("INCIDENTS");
  const [sourceFilter, setSourceFilter] = useState<ModerationSource | "ALL">("ALL");
  const [statusFilter, setStatusFilter] = useState<ModerationStatus | "ALL">("ALL");
  const [minConfidence, setMinConfidence] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const canViewModeration =
    hasPermission(permissions, "moderation:view") ||
    role === "TRUST_SAFETY_OPERATOR" ||
    role === "SENIOR_MODERATOR" ||
    role === "SUPER_ADMIN";

  const canAdjudicate =
    hasPermission(permissions, "moderation:appeal:decide") ||
    role === "SENIOR_MODERATOR" ||
    role === "SUPER_ADMIN";

  // 1. Fetch incidents feed
  const {
    data: incidentsData,
    isLoading: isIncidentsLoading,
    isError: isIncidentsError,
    error: incidentsError,
    refetch: refetchIncidents,
  } = useQuery<ModerationIncidentsResponse>({
    queryKey: ["moderation", "incidents", sourceFilter, statusFilter, minConfidence, searchQuery],
    queryFn: () =>
      api.getModerationIncidents({
        source: sourceFilter,
        status: statusFilter,
        min_confidence: minConfidence ? parseFloat(minConfidence) : undefined,
        search: searchQuery || undefined,
      }),
    enabled: canViewModeration,
  });

  // 2. Fetch appeals list
  const {
    data: appealsData,
    isLoading: isAppealsLoading,
    refetch: refetchAppeals,
  } = useQuery<ModerationAppealsResponse>({
    queryKey: ["moderation", "appeals"],
    queryFn: () => api.getModerationAppeals(),
    enabled: canViewModeration,
  });

  if (!canViewModeration) {
    return (
      <div className="max-w-4xl mx-auto py-12">
        <ErrorState
          title="Access Restricted"
          message="You do not have permission to view Trust & Safety moderation feeds. Requires TRUST_SAFETY_OPERATOR, SENIOR_MODERATOR, or SUPER_ADMIN role."
          code="403_FORBIDDEN"
        />
      </div>
    );
  }

  const incidents = incidentsData?.incidents || [];
  const appeals = appealsData?.appeals || [];

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-fadeIn">
      {/* ── Top Header & Actions ────────────────────────────────────────── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Trust &amp; Safety Moderation Feed
            </h1>
            <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300">
              <ShieldAlert className="h-3.5 w-3.5 text-brand-600" />
              <span>Automated Telemetry</span>
            </span>
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Real-time feed of automated ML safety violations (NLP Text &amp; On-Device NSFW Vision) and operator appeals.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              refetchIncidents();
              refetchAppeals();
            }}
            isLoading={isIncidentsLoading || isAppealsLoading}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Refresh Feed
          </Button>
        </div>
      </div>

      {/* ── Strict Privacy Notice Banner ────────────────────────────────── */}
      <div className="rounded-xl border border-brand-200 bg-brand-50/70 p-3.5 dark:border-brand-900/50 dark:bg-brand-950/30">
        <div className="flex items-start gap-2.5">
          <Lock className="h-4 w-4 text-brand-600 mt-0.5 flex-shrink-0" />
          <div className="text-xs text-brand-900 dark:text-brand-200">
            <span className="font-bold">NON-NEGOTIABLE PRIVACY BOUNDARY:</span> Operators inspect anonymized incident
            identifiers, model versions, and confidence telemetry scores only. In compliance with strict privacy
            standards, raw message transcripts, selfie captures, and live media frames are never transmitted, stored, or rendered.
          </div>
        </div>
      </div>

      {/* ── Navigation Tabs ─────────────────────────────────────────────── */}
      <div className="border-b border-slate-200 dark:border-slate-800">
        <nav className="flex space-x-6 overflow-x-auto pb-1" aria-label="Moderation Views">
          <button
            type="button"
            onClick={() => setActiveTab("INCIDENTS")}
            className={`group inline-flex items-center gap-2 border-b-2 py-3 px-1 text-sm font-semibold transition-all whitespace-nowrap ${
              activeTab === "INCIDENTS"
                ? "border-brand-600 text-brand-600 dark:border-brand-400 dark:text-brand-400"
                : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700 dark:text-slate-400"
            }`}
          >
            <Layers className="h-4 w-4" />
            <span>Incident Telemetry Feed</span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {incidents.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("APPEALS")}
            className={`group inline-flex items-center gap-2 border-b-2 py-3 px-1 text-sm font-semibold transition-all whitespace-nowrap ${
              activeTab === "APPEALS"
                ? "border-brand-600 text-brand-600 dark:border-brand-400 dark:text-brand-400"
                : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700 dark:text-slate-400"
            }`}
          >
            <Scale className="h-4 w-4" />
            <span>Appeals Adjudication Queue</span>
            {appeals.filter((a) => a.status === "PENDING").length > 0 && (
              <Badge variant="warning" size="sm" dot>
                {appeals.filter((a) => a.status === "PENDING").length} Pending
              </Badge>
            )}
          </button>
        </nav>
      </div>

      {/* ── Tab Content: INCIDENTS FEED ─────────────────────────────────── */}
      {activeTab === "INCIDENTS" && (
        <div className="space-y-4">
          {/* Controls: Search & Filters */}
          <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-1 flex-wrap items-center gap-2.5">
              {/* Search */}
              <div className="relative w-full sm:w-60">
                <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search incident ID or user hash..."
                  className="w-full rounded-lg border border-slate-300 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
                />
              </div>

              {/* Source Filter */}
              <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs dark:border-slate-800 dark:bg-slate-950">
                <span className="text-[11px] font-semibold text-slate-400 px-1.5">Source:</span>
                {(["ALL", "NLP_TEXT", "NSFW_VISION"] as const).map((src) => (
                  <button
                    key={src}
                    type="button"
                    onClick={() => setSourceFilter(src)}
                    className={`rounded px-2 py-0.5 text-xs font-medium transition-colors ${
                      sourceFilter === src
                        ? "bg-brand-600 text-white font-semibold shadow-xs"
                        : "text-slate-600 hover:text-slate-900 dark:text-slate-300"
                    }`}
                  >
                    {src === "ALL" ? "All" : src === "NLP_TEXT" ? "NLP Text" : "NSFW Vision"}
                  </button>
                ))}
              </div>

              {/* Status Filter */}
              <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-1 text-xs dark:border-slate-800 dark:bg-slate-950">
                <span className="text-[11px] font-semibold text-slate-400 px-1.5">Status:</span>
                {(["ALL", "BANNED", "APPEAL_PENDING", "UPHELD", "REINSTATED"] as const).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`rounded px-2 py-0.5 text-xs font-medium transition-colors ${
                      statusFilter === st
                        ? "bg-slate-200 text-slate-900 font-semibold dark:bg-slate-800 dark:text-white"
                        : "text-slate-600 hover:text-slate-900 dark:text-slate-300"
                    }`}
                  >
                    {st === "ALL" ? "All" : st.replace("_", " ")}
                  </button>
                ))}
              </div>

              {/* Min Confidence Threshold */}
              <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs dark:border-slate-800 dark:bg-slate-950">
                <span className="text-[11px] font-semibold text-slate-400">Min Conf:</span>
                <input
                  type="number"
                  step="0.05"
                  min="0"
                  max="1"
                  placeholder="0.00"
                  value={minConfidence}
                  onChange={(e) => setMinConfidence(e.target.value)}
                  className="w-14 rounded border border-slate-300 bg-white px-1.5 py-0.5 text-xs text-slate-900 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
            </div>

            {(sourceFilter !== "ALL" || statusFilter !== "ALL" || minConfidence || searchQuery) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSourceFilter("ALL");
                  setStatusFilter("ALL");
                  setMinConfidence("");
                  setSearchQuery("");
                }}
              >
                Reset Filters
              </Button>
            )}
          </div>

          {/* Incidents Table */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            {isIncidentsLoading ? (
              <div className="p-6 space-y-4">
                <Skeleton className="h-8 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : isIncidentsError ? (
              <div className="p-6">
                <ErrorState
                  title="Failed to Load Incidents"
                  message={(incidentsError as { message?: string })?.message || "Feed telemetry unavailable."}
                  onRetry={() => refetchIncidents()}
                />
              </div>
            ) : incidents.length === 0 ? (
              <div className="py-12">
                <EmptyState
                  title="No moderation incidents found"
                  description="No automated violations match your active filter criteria."
                  action={
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setSourceFilter("ALL");
                        setStatusFilter("ALL");
                        setMinConfidence("");
                        setSearchQuery("");
                      }}
                    >
                      Clear Filters
                    </Button>
                  }
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                    <tr>
                      <th scope="col" className="py-3 px-4">
                        Incident ID &amp; User Hash
                      </th>
                      <th scope="col" className="py-3 px-4">
                        Trigger Source
                      </th>
                      <th scope="col" className="py-3 px-4">
                        ML Model &amp; Category
                      </th>
                      <th scope="col" className="py-3 px-4">
                        Confidence Telemetry
                      </th>
                      <th scope="col" className="py-3 px-4">
                        Auto-Ban Time (IST)
                      </th>
                      <th scope="col" className="py-3 px-4">
                        Status
                      </th>
                      <th scope="col" className="py-3 px-4 text-right">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {incidents.map((incident) => {
                      const confidencePercent = Math.round(incident.confidence_score * 100);

                      return (
                        <tr
                          key={incident.id}
                          className="group transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-850"
                        >
                          {/* Incident ID & Hashed User */}
                          <td className="py-3 px-4">
                            <div className="space-y-0.5">
                              <span className="font-mono font-bold text-slate-900 dark:text-white">
                                {incident.id}
                              </span>
                              <p className="font-mono text-[11px] text-slate-400">
                                {incident.user_id_hash}
                              </p>
                            </div>
                          </td>

                          {/* Trigger Source Badge */}
                          <td className="py-3 px-4">
                            {incident.source === "NLP_TEXT" ? (
                              <Badge variant="brand" size="sm">
                                NLP_TEXT
                              </Badge>
                            ) : (
                              <Badge variant="warning" size="sm">
                                NSFW_VISION
                              </Badge>
                            )}
                          </td>

                          {/* Model Version & Category */}
                          <td className="py-3 px-4">
                            <div className="space-y-0.5">
                              <span className="font-mono text-[11px] font-medium text-slate-700 dark:text-slate-300">
                                {incident.model_version}
                              </span>
                              <p className="text-[10px] text-slate-400">
                                {incident.violation_category}
                              </p>
                            </div>
                          </td>

                          {/* Confidence Score with Visual Bar */}
                          <td className="py-3 px-4">
                            <div className="w-36 space-y-1">
                              <div className="flex justify-between text-[11px] font-semibold">
                                <span className="font-mono text-slate-800 dark:text-slate-200">
                                  {incident.confidence_score.toFixed(2)}
                                </span>
                                <span className="text-slate-400">{confidencePercent}%</span>
                              </div>
                              <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                                <div
                                  className={`h-full rounded-full transition-all ${
                                    confidencePercent >= 90
                                      ? "bg-rose-500"
                                      : confidencePercent >= 75
                                      ? "bg-amber-500"
                                      : "bg-brand-500"
                                  }`}
                                  style={{ width: `${confidencePercent}%` }}
                                />
                              </div>
                            </div>
                          </td>

                          {/* Auto-Ban Timestamp */}
                          <td className="py-3 px-4 text-slate-500">
                            {formatToIST(incident.auto_ban_timestamp)}
                          </td>

                          {/* Status Badge */}
                          <td className="py-3 px-4">
                            {incident.status === "BANNED" && (
                              <Badge variant="danger" size="sm">
                                BANNED
                              </Badge>
                            )}
                            {incident.status === "APPEAL_PENDING" && (
                              <Badge variant="warning" size="sm" dot>
                                APPEAL PENDING
                              </Badge>
                            )}
                            {incident.status === "UPHELD" && (
                              <Badge variant="default" size="sm">
                                UPHELD (BLOCKED)
                              </Badge>
                            )}
                            {incident.status === "REINSTATED" && (
                              <Badge variant="success" size="sm">
                                REINSTATED
                              </Badge>
                            )}
                          </td>

                          {/* Actions */}
                          <td className="py-3 px-4 text-right">
                            {incident.has_appeal && incident.appeal_id ? (
                              <Link href={`/moderation/appeals/${incident.appeal_id}`}>
                                <Button
                                  variant={canAdjudicate ? "primary" : "outline"}
                                  size="sm"
                                  leftIcon={<Scale className="h-3.5 w-3.5" />}
                                >
                                  {canAdjudicate ? "Adjudicate" : "View Appeal"}
                                </Button>
                              </Link>
                            ) : (
                              <span className="text-[11px] text-slate-400 italic">No Appeal</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ── Tab Content: APPEALS QUEUE ──────────────────────────────────── */}
      {activeTab === "APPEALS" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Senior Moderator adjudication queue for user-submitted account suspension appeals.
            </p>
            {!canAdjudicate && (
              <span className="rounded bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-800 dark:bg-amber-950 dark:text-amber-300">
                Adjudication restricted to Senior Moderators
              </span>
            )}
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
            {isAppealsLoading ? (
              <div className="p-6 space-y-4">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : appeals.length === 0 ? (
              <div className="py-12">
                <EmptyState
                  title="No active appeals waiting"
                  description="All moderation suspension appeals have been reviewed and adjudicated."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                    <tr>
                      <th scope="col" className="py-3 px-4">
                        Appeal ID
                      </th>
                      <th scope="col" className="py-3 px-4">
                        Incident &amp; User Hash
                      </th>
                      <th scope="col" className="py-3 px-4">
                        Trigger Source
                      </th>
                      <th scope="col" className="py-3 px-4">
                        Confidence
                      </th>
                      <th scope="col" className="py-3 px-4">
                        Submitted (IST)
                      </th>
                      <th scope="col" className="py-3 px-4">
                        Status
                      </th>
                      <th scope="col" className="py-3 px-4 text-right">
                        Adjudication
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {appeals.map((appeal) => (
                      <tr
                        key={appeal.id}
                        className="transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-850"
                      >
                        <td className="py-3 px-4 font-mono font-bold text-slate-900 dark:text-white">
                          {appeal.id}
                        </td>
                        <td className="py-3 px-4">
                          <span className="font-mono text-slate-700 dark:text-slate-300">
                            {appeal.incident_id}
                          </span>
                          <p className="font-mono text-[10px] text-slate-400">{appeal.user_id_hash}</p>
                        </td>
                        <td className="py-3 px-4">
                          <Badge
                            variant={appeal.source === "NLP_TEXT" ? "brand" : "warning"}
                            size="sm"
                          >
                            {appeal.source}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 font-mono font-bold">
                          {appeal.confidence_score.toFixed(2)}
                        </td>
                        <td className="py-3 px-4 text-slate-500">
                          {formatToIST(appeal.submitted_at)}
                        </td>
                        <td className="py-3 px-4">
                          {appeal.status === "PENDING" ? (
                            <Badge variant="warning" size="sm" dot>
                              PENDING REVIEW
                            </Badge>
                          ) : appeal.status === "UPHELD" ? (
                            <Badge variant="default" size="sm">
                              UPHELD
                            </Badge>
                          ) : (
                            <Badge variant="success" size="sm">
                              REINSTATED
                            </Badge>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <Link href={`/moderation/appeals/${appeal.id}`}>
                            <Button
                              variant={appeal.status === "PENDING" && canAdjudicate ? "primary" : "outline"}
                              size="sm"
                              leftIcon={<Scale className="h-3.5 w-3.5" />}
                            >
                              {appeal.status === "PENDING" && canAdjudicate ? "Adjudicate" : "View Dossier"}
                            </Button>
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
