"use client";

import React, { useEffect, useState } from "react";
import { usePortalSession } from "@/portals/guards/PortalSessionContext";
import type { CityName, ModerationIncident } from "@/portals/mock/portalData";
import {
  decideModerationAppeal,
  getModerationIncidents,
  ingestMockModerationIncident,
} from "@/portals/services/moderationService";
import { Can } from "@/portals/ui/Can";
import { DataTable } from "@/portals/ui/DataTable";
import { KpiCard } from "@/portals/ui/KpiCard";
import { ReasonCodeModal } from "@/portals/ui/ReasonCodeModal";
import { BarChart, DonutGauge } from "@/portals/ui/SvgCharts";

const APPEAL_REASONS = [
  { code: "CONFIRMED_EXPLICIT_STREAM", label: "Confirmed explicit violation" },
  { code: "FALSE_POSITIVE_LOW_LIGHT", label: "False positive: lighting artifact" },
  { code: "CONTEXTUAL_BENIGN_PHRASE", label: "Contextual false flag in NLP text" },
] as const;

export function ModerationPortalView() {
  const { session, cityFilter } = usePortalSession();
  const [incidents, setIncidents] = useState<ModerationIncident[]>([]);
  const [tab, setTab] = useState<"feed" | "appeals">("feed");
  const [sourceFilter, setSourceFilter] = useState<
    "ALL" | ModerationIncident["triggerSource"]
  >("ALL");
  const [minConfidence, setMinConfidence] = useState(70);
  const [selectedAppeal, setSelectedAppeal] = useState<ModerationIncident | null>(
    null
  );
  const [pendingDecision, setPendingDecision] = useState<
    "upheld" | "reinstated" | null
  >(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setIncidents(getModerationIncidents(session));
  }, [session]);

  const filtered = incidents
    .filter((i) => cityFilter === "ALL" || i.city === cityFilter)
    .filter((i) => sourceFilter === "ALL" || i.triggerSource === sourceFilter)
    .filter((i) => i.confidence >= minConfidence);

  const pendingAppeals = filtered.filter((i) => i.appealStatus === "pending_appeal");

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Moderation Flags"
          value={filtered.length}
          sublabel="Anonymized classifier queue"
          accent="pink"
        />
        <KpiCard
          label="Pending Appeals"
          value={pendingAppeals.length}
          sublabel="Biometric hash hold review"
          accent="lilac"
        />
        <KpiCard
          label="NLP Classifier Share"
          value={`${filtered.filter((i) => i.triggerSource === "NLP Text Classifier").length}`}
          sublabel="Text toxicity & solicitation"
          accent="aqua"
        />
        <KpiCard
          label="WebRTC NSFW Share"
          value={`${filtered.filter((i) => i.triggerSource === "WebRTC NSFW Vision").length}`}
          sublabel="Live call frame shield"
          accent="peach"
        />
      </div>

      {notice && (
        <div className="rounded-[12px] border border-[var(--a-line)] bg-[var(--a-tint)] px-4 py-3 text-sm font-semibold text-[var(--a-ink)]">
          {notice}
        </div>
      )}

      {/* Bento Analytics */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] p-5 shadow-[var(--a-shadow)] lg:col-span-2">
          <h2 className="text-base font-bold text-[var(--a-ink)]">
            Incidents by City
          </h2>
          <BarChart
            barColor="var(--a-aqua)"
            data={(["Bengaluru", "Mumbai", "Pune", "Delhi NCR"] as CityName[]).map(
              (c) => ({
                label: c,
                value: incidents.filter((i) => i.city === c).length,
              })
            )}
          />
        </div>
        <div className="flex items-center rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] p-5 shadow-[var(--a-shadow)]">
          <DonutGauge
            percent={94}
            label="Classifier Precision"
            color="var(--a-aqua)"
          />
        </div>
      </div>

      {/* Filters & Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] p-4 shadow-[var(--a-shadow)]">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setTab("feed")}
            className={`min-h-[48px] rounded-[8px] px-4 text-sm font-semibold ${
              tab === "feed"
                ? "bg-[var(--a-ink)] text-[var(--a-on-ink)]"
                : "border border-[var(--a-line)] bg-[var(--a-tint-2)] text-[var(--a-ink)] hover:bg-[var(--a-tint)]"
            }`}
          >
            Incident Feed ({filtered.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("appeals")}
            className={`min-h-[48px] rounded-[8px] px-4 text-sm font-semibold ${
              tab === "appeals"
                ? "bg-[var(--a-ink)] text-[var(--a-on-ink)]"
                : "border border-[var(--a-line)] bg-[var(--a-tint-2)] text-[var(--a-ink)] hover:bg-[var(--a-tint)]"
            }`}
          >
            Appeals Queue ({pendingAppeals.length})
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            aria-label="Filter by trigger source"
            value={sourceFilter}
            onChange={(e) =>
              setSourceFilter(
                e.target.value as "ALL" | ModerationIncident["triggerSource"]
              )
            }
            className="min-h-[48px] rounded-[8px] border border-[var(--a-line)] bg-[var(--a-surface)] px-3 text-sm text-[var(--a-ink)]"
          >
            <option value="ALL">All Triggers</option>
            <option value="NLP Text Classifier">NLP Text Classifier</option>
            <option value="WebRTC NSFW Vision">WebRTC NSFW Vision</option>
          </select>

          <label className="flex items-center gap-2 text-sm font-semibold text-[var(--a-ink)]">
            <span>Confidence ≥ {minConfidence}%</span>
            <input
              type="range"
              min={50}
              max={98}
              value={minConfidence}
              onChange={(e) => setMinConfidence(Number(e.target.value))}
              className="accent-[var(--a-ink)]"
            />
          </label>

          <Can permission="appeals:decide">
            <button
              type="button"
              onClick={() => {
                const targetCity: CityName =
                  cityFilter === "ALL" ? "Bengaluru" : cityFilter;
                const next = ingestMockModerationIncident(session, {
                  city: targetCity,
                  triggerSource: "NLP Text Classifier",
                  confidence: 91,
                  categoryCode: "SOLICITATION_SIGNAL",
                });
                setIncidents(next);
                setNotice(
                  "Mock POST /v1/moderation/incident ingested & anonymized."
                );
              }}
              className="min-h-[48px] rounded-[8px] bg-[var(--a-ink)] px-3 text-xs font-bold text-[var(--a-on-ink)] hover:bg-[var(--a-ink-hover)]"
            >
              Simulate Incident Ingest
            </button>
          </Can>
        </div>
      </div>

      <DataTable
        rowKey={(r) => r.id}
        rows={tab === "appeals" ? pendingAppeals : filtered}
        columns={[
          {
            key: "ref",
            header: "Violation / User Ref",
            render: (r) => (
              <div>
                <p className="font-mono font-bold text-[var(--a-ink)]">{r.violationRef}</p>
                <p className="text-xs text-[var(--a-text-2)]">
                  {r.userRef} · {r.city} (No raw text/names shown)
                </p>
              </div>
            ),
          },
          {
            key: "trigger",
            header: "Trigger Source",
            render: (r) => (
              <div>
                <p className="font-semibold text-[var(--a-ink)]">{r.triggerSource}</p>
                <p className="font-mono text-xs text-[var(--a-text-2)]">
                  {r.categoryCode}
                </p>
              </div>
            ),
          },
          {
            key: "conf",
            header: "Confidence",
            render: (r) => <span className="font-bold">{r.confidence}%</span>,
          },
          {
            key: "ban",
            header: "Auto-Ban Timestamp",
            render: (r) => (
              <span className="text-xs">{r.autoBanAt.slice(0, 16)}</span>
            ),
          },
          {
            key: "appeal",
            header: "Appeal Action",
            render: (r) => (
              <button
                type="button"
                onClick={() => setSelectedAppeal(r)}
                className="min-h-[48px] rounded-[8px] border border-[var(--a-line)] bg-[var(--a-tint)] px-3 text-xs font-bold text-[var(--a-ink)] hover:bg-[var(--a-sky)]"
              >
                {r.appealStatus === "pending_appeal"
                  ? "Review Appeal"
                  : r.appealStatus}
              </button>
            ),
          },
        ]}
      />

      {/* Appeal Detail Drawer */}
      {selectedAppeal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Appeal detail drawer"
          className="fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col justify-between border-l border-[var(--a-line)] bg-[var(--a-surface)] p-6 shadow-xl"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-[var(--a-ink)]">
                Appeal · {selectedAppeal.violationRef}
              </h2>
              <button
                type="button"
                onClick={() => setSelectedAppeal(null)}
                className="min-h-[48px] px-3 text-sm font-semibold text-[var(--a-text-2)] hover:text-[var(--a-ink)]"
              >
                Close
              </button>
            </div>
            <div className="space-y-2 rounded-[12px] border border-[var(--a-line)] bg-[var(--a-tint-2)] p-4 text-sm text-[var(--a-ink)]">
              <p>
                <strong>Anonymized Member:</strong> {selectedAppeal.userRef}
              </p>
              <p>
                <strong>Biometric Hash Ref:</strong>{" "}
                <span className="font-mono">{selectedAppeal.biometricHashPrefix}</span>
              </p>
              <p>
                <strong>Trigger:</strong> {selectedAppeal.triggerSource} (
                {selectedAppeal.confidence}%)
              </p>
              <p className="text-[var(--a-text-2)]">
                {selectedAppeal.appealSummary ?? "Automated policy enforcement."}
              </p>
            </div>
          </div>

          <div className="space-y-2.5 pt-4">
            <Can permission="appeals:decide">
              <button
                type="button"
                onClick={() => setPendingDecision("upheld")}
                className="min-h-[48px] w-full rounded-[8px] bg-[var(--a-neg)] px-4 text-sm font-bold text-[var(--a-on-ink)] hover:opacity-90"
              >
                Uphold Ban (Permanent Biometric Blacklist)
              </button>
            </Can>
            <Can permission="appeals:decide">
              <button
                type="button"
                onClick={() => setPendingDecision("reinstated")}
                className="min-h-[48px] w-full rounded-[8px] bg-[var(--a-ink)] px-4 text-sm font-bold text-[var(--a-on-ink)] hover:bg-[var(--a-ink-hover)]"
              >
                Reinstate Account (False Positive)
              </button>
            </Can>
          </div>
        </div>
      )}

      <ReasonCodeModal
        open={Boolean(selectedAppeal && pendingDecision)}
        title={
          pendingDecision === "upheld"
            ? "Uphold Ban & Blacklist Hash"
            : "Reinstate Account"
        }
        description="Reason code is appended to the immutable moderation audit log."
        confirmLabel="Confirm Decision"
        reasonOptions={APPEAL_REASONS}
        onCancel={() => setPendingDecision(null)}
        onConfirm={(reasonCode, note) => {
          if (!selectedAppeal || !pendingDecision) return;
          const updated = decideModerationAppeal(
            session,
            selectedAppeal.id,
            pendingDecision,
            reasonCode,
            note
          );
          setIncidents(updated);
          setNotice(
            `${selectedAppeal.violationRef} marked ${pendingDecision} (${reasonCode}).`
          );
          setPendingDecision(null);
          setSelectedAppeal(null);
        }}
      />
    </div>
  );
}
