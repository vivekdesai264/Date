"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Ban, CheckCircle2, Lock, ShieldAlert } from "lucide-react";
import {
  canReviewAppeals,
  readAdminRoleFromCookie,
  type AdminRole,
} from "@/lib/roles";
import {
  fetchModerationIncidents,
  submitModerationAppealDecision,
  type IncidentStatus,
  type ModerationIncident,
  type TriggerSource,
} from "@/services/admin";

export function ModerationFeed() {
  const [incidents, setIncidents] = useState<ModerationIncident[]>([]);
  const [role, setRole] = useState<AdminRole>("MODERATOR");
  const [sourceFilter, setSourceFilter] = useState<"ALL" | TriggerSource>("ALL");
  const [statusFilter, setStatusFilter] = useState<"ALL" | IncidentStatus>("ALL");
  const [selectedAppeal, setSelectedAppeal] =
    useState<ModerationIncident | null>(null);
  const [actionMessage, setActionMessage] = useState("");

  useEffect(() => {
    setRole(readAdminRoleFromCookie());
    void fetchModerationIncidents().then(setIncidents);
  }, []);

  const filtered = useMemo(() => {
    return incidents.filter((inc) => {
      if (sourceFilter !== "ALL" && inc.triggerSource !== sourceFilter)
        return false;
      if (statusFilter !== "ALL" && inc.status !== statusFilter) return false;
      return true;
    });
  }, [incidents, sourceFilter, statusFilter]);

  const seniorAllowed = canReviewAppeals(role);

  const handleAppealDecision = async (
    incidentId: string,
    decision: "UPHELD" | "REINSTATED"
  ) => {
    if (!seniorAllowed) return;
    const updated = await submitModerationAppealDecision(
      incidentId,
      decision,
      role
    );
    setIncidents(updated);
    setSelectedAppeal(null);
    setActionMessage(
      decision === "UPHELD"
        ? `Incident ${incidentId}: Biometric hash blacklist upheld.`
        : `Incident ${incidentId}: Account reinstated as false-positive.`
    );
  };

  const pendingAppeals = incidents.filter(
    (i) => i.status === "APPEAL_PENDING"
  ).length;
  const nlpCount = incidents.filter((i) => i.triggerSource === "NLP").length;
  const tfliteCount = incidents.filter(
    (i) => i.triggerSource === "TFLite NSFW"
  ).length;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-slate-900">
            Moderation &amp; Appeals
          </h1>
          <p className="mt-1 text-sm font-normal text-slate-500">
            Anonymized incident logs, edge classifier scores, and senior appeal adjudication.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(["ALL", "NLP", "TFLite NSFW"] as const).map((src) => (
            <button
              key={src}
              type="button"
              onClick={() => setSourceFilter(src)}
              className={`min-h-[40px] px-4 rounded-xl text-sm font-medium cursor-pointer ${sourceFilter === src
                  ? "bg-[#165CE0] text-white"
                  : "bg-white border border-slate-200/80 text-slate-600"
                }`}
            >
              {src === "ALL" ? "All sources" : src}
            </button>
          ))}
        </div>
      </header>

      {/* KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-white border border-slate-200/80 p-4">
          <p className="text-xs font-medium text-slate-500">Total incidents</p>
          <p className="mt-1 text-2xl font-medium text-slate-900">
            {incidents.length}
          </p>
        </div>
        <div className="rounded-xl bg-white border border-slate-200/80 p-4">
          <p className="text-xs font-medium text-slate-500">Pending appeals</p>
          <p className="mt-1 text-2xl font-medium text-rose-600">
            {pendingAppeals}
          </p>
        </div>
        <div className="rounded-xl bg-white border border-slate-200/80 p-4">
          <p className="text-xs font-medium text-slate-500">NLP triggers</p>
          <p className="mt-1 text-2xl font-medium text-[#165CE0]">
            {nlpCount}
          </p>
        </div>
        <div className="rounded-xl bg-white border border-slate-200/80 p-4">
          <p className="text-xs font-medium text-slate-500">
            TFLite NSFW triggers
          </p>
          <p className="mt-1 text-2xl font-medium text-slate-900">
            {tfliteCount}
          </p>
        </div>
      </div>

      {/* Status Filter */}
      <div className="flex flex-wrap gap-2">
        {(
          ["ALL", "APPEAL_PENDING", "AUTO_BANNED", "UPHELD", "REINSTATED"] as const
        ).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStatusFilter(st)}
            className={`min-h-[36px] px-3.5 rounded-lg text-xs font-medium cursor-pointer ${statusFilter === st
                ? "bg-slate-900 text-white"
                : "bg-white border border-slate-200/80 text-slate-600"
              }`}
          >
            {st.replace("_", " ")}
          </button>
        ))}
      </div>

      {actionMessage && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-medium text-emerald-700 flex items-center justify-between gap-3">
          <span>{actionMessage}</span>
          <button
            type="button"
            onClick={() => setActionMessage("")}
            className="text-xs font-medium cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 rounded-xl bg-white border border-slate-200/80 overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[660px]">
            <thead>
              <tr className="border-b border-slate-200/80 bg-[#F8FAFC] text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Incident</th>
                <th className="py-3 px-4">Trigger</th>
                <th className="py-3 px-4">Confidence</th>
                <th className="py-3 px-4">Auto-ban time</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 text-sm">
              {filtered.map((inc) => (
                <tr key={inc.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-4">
                    <p className="font-medium text-slate-900">
                      {inc.id} · {inc.violationCategory}
                    </p>
                    <p className="font-mono text-xs text-slate-500">
                      {inc.subjectHash}
                    </p>
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="px-2.5 py-1 rounded-full bg-[#EFEBF5] text-[#165CE0] text-xs font-medium">
                      {inc.triggerSource}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-medium text-slate-900">
                    {inc.confidenceScore.toFixed(1)}%
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-500">
                    {inc.autoBanTimestamp}
                  </td>
                  <td className="py-3.5 px-4">
                    <span
                      className={`px-2.5 py-1 rounded-full text-xs font-medium ${inc.status === "REINSTATED"
                          ? "bg-emerald-50 text-emerald-700"
                          : inc.status === "APPEAL_PENDING"
                            ? "bg-amber-50 text-amber-700"
                            : "bg-slate-100 text-slate-700"
                        }`}
                    >
                      {inc.status.replace("_", " ")}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    {inc.status === "APPEAL_PENDING" ? (
                      <button
                        type="button"
                        onClick={() => setSelectedAppeal(inc)}
                        className="min-h-[36px] px-3.5 rounded-lg bg-[#165CE0] text-white text-xs font-medium hover:bg-[#124EC2] cursor-pointer"
                      >
                        Review
                      </button>
                    ) : (
                      <span className="text-xs text-slate-400">—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Appeal Review Drawer */}
        <div className="lg:col-span-4">
          <div className="rounded-xl bg-white border border-slate-200/80 p-5 space-y-4 sticky top-24">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-medium text-slate-900">
                Senior Moderator review
              </h2>
              {!seniorAllowed && (
                <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
                  <Lock className="w-3.5 h-3.5" />
                  Read-only
                </span>
              )}
            </div>

            {selectedAppeal ? (
              <div className="space-y-4">
                <div>
                  <p className="text-base font-medium text-slate-900">
                    {selectedAppeal.id} · {selectedAppeal.subjectHash}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {selectedAppeal.violationCategory} (
                    {selectedAppeal.confidenceScore}%)
                  </p>
                </div>

                <div className="rounded-xl bg-[#F8FAFC] border border-slate-200/80 p-3.5 space-y-1">
                  <p className="text-xs font-medium text-slate-500">
                    Appeal statement
                  </p>
                  <p className="text-sm text-slate-800">
                    &ldquo;
                    {selectedAppeal.appealStatement ?? "No statement provided."}
                    &rdquo;
                  </p>
                </div>

                <div className="space-y-2.5">
                  <button
                    type="button"
                    disabled={!seniorAllowed}
                    onClick={() =>
                      void handleAppealDecision(selectedAppeal.id, "UPHELD")
                    }
                    className={`w-full min-h-[44px] px-4 rounded-xl text-sm font-medium inline-flex items-center justify-center gap-2 ${seniorAllowed
                        ? "bg-rose-50 text-rose-700 hover:bg-rose-100/70 cursor-pointer"
                        : "bg-slate-100 text-slate-400 cursor-not-allowed"
                      }`}
                  >
                    <Ban className="w-4 h-4" />
                    Uphold biometric hash blacklist
                  </button>

                  <button
                    type="button"
                    disabled={!seniorAllowed}
                    onClick={() =>
                      void handleAppealDecision(selectedAppeal.id, "REINSTATED")
                    }
                    className={`w-full min-h-[44px] px-4 rounded-xl text-sm font-medium inline-flex items-center justify-center gap-2 ${seniorAllowed
                        ? "bg-[#165CE0] text-white hover:bg-[#124EC2] cursor-pointer"
                        : "bg-slate-100 text-slate-400 cursor-not-allowed"
                      }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Reinstate false-positive
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-8 text-center space-y-2">
                <ShieldAlert className="w-7 h-7 text-slate-400 mx-auto" />
                <p className="text-sm font-medium text-slate-700">
                  Select a pending appeal
                </p>
                <p className="text-xs text-slate-500">
                  Identities remain anonymized via SHA-256 subject hashes.
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
