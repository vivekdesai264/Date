"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { ShieldCheck, Sparkles } from "lucide-react";
import { can } from "@/portals/auth/permissions";
import { usePortalSession } from "@/portals/guards/PortalSessionContext";
import type {
  AuditLogEntry,
  CityName,
  ModerationIncident,
} from "@/portals/mock/portalData";
import { readAuditEntriesForRoleModule } from "@/portals/services/auditService";
import {
  decideModerationAppeal,
  getModerationIncidents,
  ingestMockModerationIncident,
} from "@/portals/services/moderationService";
import { Can } from "@/portals/ui/Can";
import { ReasonCodeModal } from "@/portals/ui/ReasonCodeModal";
import {
  AdminBarChart,
  AdminDonutGauge,
  AdminDrawer,
  AdminKpiStrip,
  AdminPageHeader,
  AdminReadOnlyButton,
  AdminSkeleton,
  AdminTable,
  AdminToastStack,
  formatIstTimestamp,
  type AdminToast,
} from "@/components/admin/AdminPrimitives";
import {
  readAdminDensity,
  writeAdminDensity,
  type AdminDensity,
} from "@/components/admin/adminStorage";

function ModerationUrlSync({
  onSync,
}: {
  onSync: (state: {
    tab: "all" | "appeals";
    source: "all" | "nlp" | "nsfw";
    minConf: number;
    fromDate: string;
    toDate: string;
  }) => void;
}) {
  const searchParams = useSearchParams();
  useEffect(() => {
    const t = searchParams.get("tab") === "appeals" ? "appeals" : "all";
    const s =
      searchParams.get("source") === "nlp"
        ? "nlp"
        : searchParams.get("source") === "nsfw"
          ? "nsfw"
          : "all";
    const mc = Number(searchParams.get("minConf") ?? "0") || 0;
    const fromDate = searchParams.get("from") ?? "";
    const toDate = searchParams.get("to") ?? "";
    onSync({ tab: t, source: s, minConf: mc, fromDate, toDate });
  }, [searchParams, onSync]);
  return null;
}

export function ModerationPortalView() {
  const pathname = usePathname();
  const router = useRouter();
  const { session, cityFilter } = usePortalSession();

  const [incidents, setIncidents] = useState<ModerationIncident[]>([]);
  const [auditEntries, setAuditEntries] = useState<AuditLogEntry[]>([]);
  const [tab, setTab] = useState<"all" | "appeals">("all");
  const [source, setSource] = useState<"all" | "nlp" | "nsfw">("all");
  const [minConf, setMinConf] = useState<number>(0);
  const [fromDate, setFromDate] = useState<string>("");
  const [toDate, setToDate] = useState<string>("");
  const [density, setDensity] = useState<AdminDensity>("comfortable");

  const [activeRowIndex, setActiveRowIndex] = useState<number>(0);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [drawerIncident, setDrawerIncident] =
    useState<ModerationIncident | null>(null);
  const [drawerTab, setDrawerTab] = useState<string>("overview");
  const [modalTarget, setModalTarget] = useState<{
    ids: string[];
    decision: "upheld" | "reinstated";
  } | null>(null);
  const [toasts, setToasts] = useState<AdminToast[]>([]);

  function pushToast(message: string) {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [{ id, message }, ...prev].slice(0, 3));
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }

  useEffect(() => {
    setDensity(readAdminDensity());
  }, []);

  useEffect(() => {
    if (!session) return;
    setIncidents(getModerationIncidents(session));
    setAuditEntries(readAuditEntriesForRoleModule(session, "moderation"));
  }, [session]);

  const syncFromUrl = React.useCallback(
    (s: {
      tab: "all" | "appeals";
      source: "all" | "nlp" | "nsfw";
      minConf: number;
      fromDate: string;
      toDate: string;
    }) => {
      setTab(s.tab);
      setSource(s.source);
      setMinConf(s.minConf);
      setFromDate(s.fromDate);
      setToDate(s.toDate);
    },
    []
  );

  function pushUrlFilters(patch: {
    tab?: "all" | "appeals";
    source?: "all" | "nlp" | "nsfw";
    minConf?: number;
    fromDate?: string;
    toDate?: string;
  }) {
    const nextTab = patch.tab ?? tab;
    const nextSource = patch.source ?? source;
    const nextConf = patch.minConf ?? minConf;
    const nextFrom = patch.fromDate ?? fromDate;
    const nextTo = patch.toDate ?? toDate;

    setTab(nextTab);
    setSource(nextSource);
    setMinConf(nextConf);
    setFromDate(nextFrom);
    setToDate(nextTo);

    const params = new URLSearchParams(window.location.search);
    if (nextTab === "all") params.delete("tab");
    else params.set("tab", nextTab);
    if (nextSource === "all") params.delete("source");
    else params.set("source", nextSource);
    if (!nextConf) params.delete("minConf");
    else params.set("minConf", String(nextConf));
    if (!nextFrom) params.delete("from");
    else params.set("from", nextFrom);
    if (!nextTo) params.delete("to");
    else params.set("to", nextTo);

    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  const filtered = useMemo(() => {
    return incidents.filter((inc) => {
      if (cityFilter !== "ALL" && inc.city !== cityFilter) return false;
      if (tab === "appeals" && inc.appealStatus !== "pending_appeal")
        return false;
      if (
        source === "nlp" &&
        inc.triggerSource !== "NLP Text Classifier"
      )
        return false;
      if (
        source === "nsfw" &&
        inc.triggerSource !== "WebRTC NSFW Vision"
      )
        return false;
      if (inc.confidence < minConf) return false;
      const isoDay = inc.autoBanAt.slice(0, 10);
      if (fromDate && isoDay < fromDate) return false;
      if (toDate && isoDay > toDate) return false;
      return true;
    });
  }, [incidents, cityFilter, tab, source, minConf, fromDate, toDate]);

  useEffect(() => {
    setActiveRowIndex((idx) =>
      filtered.length === 0 ? 0 : Math.min(idx, filtered.length - 1)
    );
  }, [filtered.length]);

  useEffect(() => {
    function handleQueueKeys(e: KeyboardEvent) {
      if (!session || modalTarget) return;
      const tag = (document.activeElement?.tagName ?? "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      const k = e.key.toLowerCase();
      if (k === "j" && filtered.length > 0) {
        e.preventDefault();
        setActiveRowIndex((i) => Math.min(filtered.length - 1, i + 1));
      } else if (k === "k" && filtered.length > 0) {
        e.preventDefault();
        setActiveRowIndex((i) => Math.max(0, i - 1));
      } else if (
        (k === "a" || k === "r") &&
        can(session, "appeals:decide") &&
        filtered[activeRowIndex]
      ) {
        const current = filtered[activeRowIndex];
        if (current.appealStatus === "pending_appeal") {
          e.preventDefault();
          setModalTarget({
            ids: [current.id],
            decision: k === "a" ? "reinstated" : "upheld",
          });
        }
      }
    }
    window.addEventListener("keydown", handleQueueKeys);
    return () => window.removeEventListener("keydown", handleQueueKeys);
  }, [session, filtered, activeRowIndex, modalTarget]);

  if (!session) return <AdminSkeleton rows={4} />;

  const cityRows = incidents.filter(
    (i) => cityFilter === "ALL" || i.city === cityFilter
  );
  const nlpCount = cityRows.filter(
    (i) => i.triggerSource === "NLP Text Classifier"
  ).length;
  const nsfwCount = cityRows.filter(
    (i) => i.triggerSource === "WebRTC NSFW Vision"
  ).length;
  const pendingCount = cityRows.filter(
    (i) => i.appealStatus === "pending_appeal"
  ).length;
  const highSeverity = cityRows.filter((i) => i.severity === "high").length;
  const avgConfidence =
    cityRows.length === 0
      ? 0
      : Math.round(
          cityRows.reduce((s, r) => s + r.confidence, 0) / cityRows.length
        );
  const resolvedCount = cityRows.filter(
    (i) => i.appealStatus === "upheld" || i.appealStatus === "reinstated"
  ).length;
  const upheldPct =
    resolvedCount === 0
      ? 0
      : Math.round(
          (cityRows.filter((i) => i.appealStatus === "upheld").length /
            resolvedCount) *
            100
        );

  function handleIngestMock() {
    if (!session) return;
    const targetCity: CityName =
      cityFilter === "ALL" ? "Bengaluru" : cityFilter;
    const next = ingestMockModerationIncident(session, {
      city: targetCity,
      triggerSource:
        Math.random() > 0.45 ? "NLP Text Classifier" : "WebRTC NSFW Vision",
      confidence: 84 + Math.floor(Math.random() * 14),
      categoryCode: "HARASSMENT_SIGNAL",
    });
    setIncidents(next);
    setAuditEntries(readAuditEntriesForRoleModule(session, "moderation"));
    pushToast(`Simulated automated classifier flag in ${targetCity}.`);
  }

  function handleConfirmAppealDecision(reasonCode: string, note: string) {
    if (!session || !modalTarget) return;
    let next = incidents;
    for (const id of modalTarget.ids) {
      next = decideModerationAppeal(
        session,
        id,
        modalTarget.decision,
        reasonCode,
        note
      );
    }
    setIncidents(next);
    setAuditEntries(readAuditEntriesForRoleModule(session, "moderation"));
    if (
      drawerIncident &&
      modalTarget.ids.includes(drawerIncident.id)
    ) {
      const updated = next.find((i) => i.id === drawerIncident.id) ?? null;
      setDrawerIncident(updated);
    }
    setSelectedIds(new Set());
    pushToast(
      `${modalTarget.ids.length} appeal(s) marked ${modalTarget.decision} (${reasonCode}).`
    );
    setModalTarget(null);
  }

  return (
    <div className="space-y-6">
      <Suspense fallback={null}>
        <ModerationUrlSync onSync={syncFromUrl} />
      </Suspense>

      <AdminPageHeader
        eyebrow="Anonymized Trust & Safety Queue"
        title="Moderation & Appeals"
        purpose="Review automated NLP text flags and WebRTC NSFW classifier strikes using J/K navigation, A/R shortcuts, and attributable appeal rulings."
        actions={
          <Can permission="appeals:decide" mode="disable">
            <button
              type="button"
              onClick={handleIngestMock}
              className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--a-line)] bg-[var(--a-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--a-ink)] hover:bg-[var(--a-tint-2)] disabled:opacity-50"
            >
              <Sparkles className="h-3.5 w-3.5 text-[var(--a-pos)]" />
              Simulate Classifier Hit
            </button>
          </Can>
        }
      />

      <AdminKpiStrip
        items={[
          {
            label: "Pending Appeals",
            value: pendingCount,
            meta: "Requires moderator verdict",
            highlight: pendingCount > 0,
            tone: pendingCount > 0 ? "warning" : "positive",
          },
          {
            label: "High Severity Strikes",
            value: highSeverity,
            meta: "Confidence >= 85% auto-holds",
            tone: highSeverity > 0 ? "negative" : "default",
          },
          {
            label: "NLP vs NSFW Split",
            value: `${nlpCount} / ${nsfwCount}`,
            meta: "Text classifier vs WebRTC stream",
          },
          {
            label: "Avg Confidence",
            value: `${avgConfidence}%`,
            meta: "Across filtered incidents",
          },
        ]}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 8 cols: Filters & Work Queue */}
        <div className="space-y-4 lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] p-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ["all", `All Incidents (${cityRows.length})`],
                  ["appeals", `Pending Appeals (${pendingCount})`],
                ] as const
              ).map(([k, label]) => (
                <button
                  key={k}
                  type="button"
                  onClick={() => pushUrlFilters({ tab: k })}
                  className={`rounded-[8px] px-3 py-1.5 text-xs font-semibold ${
                    tab === k
                      ? "bg-[var(--a-ink)] text-[var(--a-on-ink)]"
                      : "bg-[var(--a-canvas)] text-[var(--a-text-2)] hover:bg-[var(--a-tint-2)]"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                aria-label="Filter trigger source"
                value={source}
                onChange={(e) =>
                  pushUrlFilters({
                    source: e.target.value as "all" | "nlp" | "nsfw",
                  })
                }
                className="rounded-[8px] border border-[var(--a-line)] bg-[var(--a-canvas)] px-2.5 py-1.5"
              >
                <option value="all">All Classifiers</option>
                <option value="nlp">NLP Text Classifier</option>
                <option value="nsfw">WebRTC NSFW Vision</option>
              </select>

              <select
                aria-label="Minimum confidence"
                value={minConf}
                onChange={(e) =>
                  pushUrlFilters({ minConf: Number(e.target.value) })
                }
                className="rounded-[8px] border border-[var(--a-line)] bg-[var(--a-canvas)] px-2.5 py-1.5"
              >
                <option value={0}>Any Confidence</option>
                <option value={80}>80%+ Confidence</option>
                <option value={90}>90%+ Confidence</option>
              </select>

              <input
                type="date"
                aria-label="From date"
                value={fromDate}
                onChange={(e) => pushUrlFilters({ fromDate: e.target.value })}
                className="rounded-[8px] border border-[var(--a-line)] bg-[var(--a-canvas)] px-2 py-1"
              />
              <input
                type="date"
                aria-label="To date"
                value={toDate}
                onChange={(e) => pushUrlFilters({ toDate: e.target.value })}
                className="rounded-[8px] border border-[var(--a-line)] bg-[var(--a-canvas)] px-2 py-1"
              />
            </div>
          </div>

          <AdminTable
            rows={filtered}
            rowKey={(r) => r.id}
            density={density}
            onToggleDensity={() => {
              const next = density === "compact" ? "comfortable" : "compact";
              setDensity(next);
              writeAdminDensity(next);
            }}
            activeRowIndex={activeRowIndex}
            onRowClick={(row, idx) => {
              setActiveRowIndex(idx);
              setDrawerIncident(row);
              setDrawerTab("overview");
            }}
            selectedKeys={selectedIds}
            onToggleSelect={(key) => {
              setSelectedIds((prev) => {
                const next = new Set(prev);
                if (next.has(key)) next.delete(key);
                else next.add(key);
                return next;
              });
            }}
            onToggleSelectAll={() => {
              if (
                filtered.length > 0 &&
                filtered.every((r) => selectedIds.has(r.id))
              ) {
                setSelectedIds(new Set());
              } else {
                setSelectedIds(new Set(filtered.map((r) => r.id)));
              }
            }}
            bulkBar={
              can(session, "appeals:decide") ? (
                <div className="flex items-center gap-2 rounded-[8px] border border-[var(--a-line)] bg-[var(--a-tint)] px-3 py-1.5">
                  <span className="font-semibold text-[var(--a-ink)]">
                    {selectedIds.size} selected
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setModalTarget({
                        ids: Array.from(selectedIds),
                        decision: "reinstated",
                      })
                    }
                    className="rounded bg-[var(--a-pos)] px-2 py-1 text-[11px] font-semibold text-[var(--a-on-ink)]"
                  >
                    Reinstate
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setModalTarget({
                        ids: Array.from(selectedIds),
                        decision: "upheld",
                      })
                    }
                    className="rounded bg-[var(--a-neg)] px-2 py-1 text-[11px] font-semibold text-[var(--a-on-ink)]"
                  >
                    Uphold
                  </button>
                </div>
              ) : (
                <span className="text-xs text-[var(--a-text-2)]">
                  {selectedIds.size} selected (Read-only)
                </span>
              )
            }
            onEmptyAction={() =>
              pushUrlFilters({
                tab: "all",
                source: "all",
                minConf: 0,
                fromDate: "",
                toDate: "",
              })
            }
            emptyActionLabel="Reset moderation filters"
            columns={[
              {
                key: "ref",
                header: "Violation & User",
                sortValue: (r) => r.violationRef,
                render: (r) => (
                  <div>
                    <p className="font-mono text-xs font-semibold text-[var(--a-ink)]">
                      {r.violationRef}
                    </p>
                    <p className="font-mono text-[11px] text-[var(--a-text-2)]">
                      {r.userRef} · {r.city}
                    </p>
                  </div>
                ),
              },
              {
                key: "source",
                header: "Classifier Signal",
                sortValue: (r) => r.triggerSource,
                render: (r) => (
                  <div>
                    <p className="text-xs font-medium text-[var(--a-ink)]">
                      {r.triggerSource}
                    </p>
                    <p className="font-mono text-[11px] text-[var(--a-text-2)]">
                      {r.categoryCode}
                    </p>
                  </div>
                ),
              },
              {
                key: "conf",
                header: "Confidence",
                alignRight: true,
                sortValue: (r) => r.confidence,
                render: (r) => (
                  <span
                    className={`tabular-nums text-xs font-semibold ${
                      r.confidence >= 90
                        ? "text-[var(--a-neg)]"
                        : "text-[var(--a-ink)]"
                    }`}
                  >
                    {r.confidence}%
                  </span>
                ),
              },
              {
                key: "appeal",
                header: "Appeal State",
                sortValue: (r) => r.appealStatus,
                render: (r) => (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      r.appealStatus === "pending_appeal"
                        ? "bg-[var(--a-warn-bg)] text-[var(--a-warn)]"
                        : r.appealStatus === "upheld"
                          ? "bg-[var(--a-neg-bg)] text-[var(--a-neg)]"
                          : r.appealStatus === "reinstated"
                            ? "bg-[var(--a-pos-bg)] text-[var(--a-pos)]"
                            : "bg-[var(--a-tint)] text-[var(--a-text-2)]"
                    }`}
                  >
                    {r.appealStatus}
                  </span>
                ),
              },
            ]}
          />
        </div>

        {/* Right 4 cols: Breakdown Charts */}
        <div className="space-y-5 lg:col-span-4">
          <div className="rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] p-5 shadow-[var(--a-shadow)]">
            <h3 className="text-sm font-semibold text-[var(--a-ink)]">
              Automated Signal Breakdown
            </h3>
            <p className="mb-3 text-xs text-[var(--a-text-2)]">
              Text Classifier vs WebRTC Video Vision hits
            </p>
            <AdminBarChart
              data={[
                { label: "NLP Text", value: nlpCount },
                { label: "WebRTC NSFW", value: nsfwCount },
              ]}
              highlightLabel="NLP Text"
              summary="Classifier alerts preserve biometric hashes without storing raw chat/video streams."
            />
          </div>

          <div className="rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] p-5 shadow-[var(--a-shadow)]">
            <AdminDonutGauge
              percent={upheldPct}
              label="Appeals Upheld Rate"
              summary={`${resolvedCount} appeals decided (${pendingCount} awaiting review).`}
            />
          </div>

          <div className="rounded-[12px] border border-[var(--a-line)] bg-[var(--a-tint)] p-4 text-xs">
            <div className="flex items-center gap-2 font-semibold text-[var(--a-ink)]">
              <ShieldCheck className="h-4 w-4 text-[var(--a-pos)]" />
              Keyboard Queue Navigation
            </div>
            <p className="mt-1 text-[var(--a-text-2)]">
              Use <code>J</code> / <code>K</code> to step down/up,{" "}
              <code>A</code> to reinstate pending appeals, or <code>R</code> to
              uphold strike.
            </p>
          </div>
        </div>
      </div>

      {/* Tabbed Inspection Drawer */}
      <AdminDrawer
        open={Boolean(drawerIncident)}
        title={drawerIncident?.categoryCode ?? ""}
        idLabel={drawerIncident?.violationRef ?? ""}
        statusLabel={drawerIncident?.appealStatus}
        timestampLabel={
          drawerIncident ? formatIstTimestamp(drawerIncident.autoBanAt) : ""
        }
        onClose={() => setDrawerIncident(null)}
        tabs={[
          { key: "overview", label: "Overview" },
          { key: "signal", label: "Signal" },
          { key: "audit", label: "Audit" },
        ]}
        activeTab={drawerTab}
        onTabChange={setDrawerTab}
        footer={
          drawerIncident?.appealStatus === "pending_appeal" ? (
            can(session, "appeals:decide") ? (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setModalTarget({
                      ids: [drawerIncident.id],
                      decision: "reinstated",
                    })
                  }
                  className="flex-1 rounded-[8px] bg-[var(--a-pos)] px-3 py-2 text-xs font-semibold text-[var(--a-on-ink)]"
                >
                  Reinstate Account (A)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setModalTarget({
                      ids: [drawerIncident.id],
                      decision: "upheld",
                    })
                  }
                  className="flex-1 rounded-[8px] bg-[var(--a-neg)] px-3 py-2 text-xs font-semibold text-[var(--a-on-ink)]"
                >
                  Uphold Strike (R)
                </button>
              </div>
            ) : (
              <AdminReadOnlyButton label="Resolve Appeal" />
            )
          ) : null
        }
      >
        {drawerIncident && drawerTab === "overview" ? (
          <div className="space-y-3 text-xs">
            <div className="rounded-[10px] border border-[var(--a-line)] bg-[var(--a-canvas)] p-3.5 space-y-2">
              <div className="flex justify-between">
                <span className="text-[var(--a-text-2)]">User Hash</span>
                <code className="font-semibold text-[var(--a-ink)]">
                  {drawerIncident.userRef}
                </code>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--a-text-2)]">City</span>
                <span className="font-semibold">{drawerIncident.city}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--a-text-2)]">Severity</span>
                <span className="font-semibold uppercase">
                  {drawerIncident.severity}
                </span>
              </div>
            </div>
            <div className="rounded-[10px] border border-[var(--a-line)] p-3.5">
              <p className="font-semibold text-[var(--a-ink)]">
                Appeal Statement
              </p>
              <p className="mt-1 text-[var(--a-text-2)]">
                {drawerIncident.appealSummary ??
                  "No user appeal text submitted for this strike."}
              </p>
            </div>
          </div>
        ) : null}

        {drawerIncident && drawerTab === "signal" ? (
          <div className="space-y-3 text-xs">
            <div className="rounded-[10px] border border-[var(--a-line)] bg-[var(--a-canvas)] p-3.5 space-y-2">
              <div className="flex justify-between">
                <span className="text-[var(--a-text-2)]">Classifier</span>
                <span className="font-semibold">
                  {drawerIncident.triggerSource}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--a-text-2)]">Confidence Score</span>
                <span className="tabular-nums font-semibold">
                  {drawerIncident.confidence}%
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--a-text-2)]">
                  Biometric Ban Hash
                </span>
                <code className="font-mono font-semibold text-[var(--a-ink)]">
                  {drawerIncident.biometricHashPrefix}
                </code>
              </div>
            </div>
          </div>
        ) : null}

        {drawerIncident && drawerTab === "audit" ? (
          <div className="space-y-2 text-xs">
            {auditEntries.filter(
              (a) => a.targetRef === drawerIncident.violationRef
            ).length === 0 ? (
              <p className="text-[var(--a-text-2)]">
                No appeal decision logged yet for {drawerIncident.violationRef}.
              </p>
            ) : (
              auditEntries
                .filter((a) => a.targetRef === drawerIncident.violationRef)
                .map((entry) => (
                  <div
                    key={entry.id}
                    className="rounded-[8px] border border-[var(--a-line)] bg-[var(--a-canvas)] p-3"
                  >
                    <p className="font-semibold text-[var(--a-ink)]">
                      {entry.action}
                    </p>
                    <p className="text-[11px] text-[var(--a-text-2)]">
                      {entry.reasonCode} · {entry.actorRole} ·{" "}
                      {formatIstTimestamp(entry.createdAt)}
                    </p>
                  </div>
                ))
            )}
          </div>
        ) : null}
      </AdminDrawer>

      <ReasonCodeModal
        open={Boolean(modalTarget)}
        title={
          modalTarget?.decision === "reinstated"
            ? "Confirm Appeal Reinstatement"
            : "Confirm Strike Upheld"
        }
        description={`Applying ${modalTarget?.decision ?? ""} verdict to ${
          modalTarget?.ids.length ?? 0
        } selected incident(s).`}
        confirmLabel="Record Appeal Decision"
        reasonOptions={[
          { code: "FALSE_POSITIVE_NLP", label: "Contextual / Benign Language False Positive" },
          { code: "CONFIRMED_POLICY_BREACH", label: "Confirmed Harassment or Explicit Breach" },
          { code: "INSUFFICIENT_EVIDENCE", label: "Insufficient Automated Signal" },
        ]}
        onCancel={() => setModalTarget(null)}
        onConfirm={handleConfirmAppealDecision}
      />

      <AdminToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
      />
    </div>
  );
}
