"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { CheckSquare, ShieldAlert, Square } from "lucide-react";
import {
  getChatSummaries,
  getClientUsers,
  getGameResults,
  getMatches,
  getOperationalTelemetry,
  getProfileStats,
  getVenues,
  type VenueSnapshot,
} from "@/portals/adapters/clientDataAdapter";
import {
  PERMISSIONS,
  ROLE_PERMISSIONS,
  type Permission,
} from "@/portals/auth/permissions";
import { ROLES, ROLE_META } from "@/portals/auth/roles";
import { usePortalSession } from "@/portals/guards/PortalSessionContext";
import type { AuditLogEntry } from "@/portals/mock/portalData";
import { listAuditEntries } from "@/portals/services/auditService";
import { getFinanceLedger } from "@/portals/services/financeService";
import { getKycQueue } from "@/portals/services/kycService";
import { getModerationIncidents } from "@/portals/services/moderationService";
import { getSosBookings } from "@/portals/services/sosService";
import { getTaxonomyState } from "@/portals/services/taxonomyService";
import {
  AdminAreaChart,
  AdminBarChart,
  AdminDonutGauge,
  AdminDrawer,
  AdminKpiStrip,
  AdminPageHeader,
  AdminSkeleton,
  AdminTable,
  formatInr,
  formatIstTimestamp,
} from "@/components/admin/AdminPrimitives";
import {
  readAdminChecklist,
  readAdminDensity,
  toggleAdminChecklistItem,
  writeAdminDensity,
  type AdminDensity,
} from "@/components/admin/adminStorage";

const SUPER_CHECKLIST_ITEMS = [
  {
    key: "review_audit",
    title: "Inspect immutable cross-module audit log",
    href: "/admin/super/audit",
  },
  {
    key: "verify_rbac",
    title: "Confirm role separation across 6 portal personas",
    href: "/admin/super/rbac",
  },
  {
    key: "audit_sos",
    title: "Check active SOS pins & escrow freeze posture",
    href: "/admin/sos",
  },
  {
    key: "switch_role_test",
    title: "Verify acting-as password challenge in Settings",
    href: "/admin/settings",
  },
] as const;

export function SuperOverviewView() {
  const { session, cityFilter } = usePortalSession();
  const [checklist, setChecklist] = useState<Record<string, boolean>>({});
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setChecklist(readAdminChecklist("SUPER_ADMIN"));
  }, []);

  const snapshot = useMemo(() => {
    if (!session) return null;
    const kyc = getKycQueue(session).filter(
      (i) => cityFilter === "ALL" || i.city === cityFilter
    );
    const mod = getModerationIncidents(session).filter(
      (i) => cityFilter === "ALL" || i.city === cityFilter
    );
    const sos = getSosBookings(session).filter(
      (i) => cityFilter === "ALL" || i.city === cityFilter
    );
    const tax = getTaxonomyState(session);
    const fin = getFinanceLedger(session).filter(
      (i) => cityFilter === "ALL" || i.city === cityFilter
    );
    const audit = listAuditEntries(session);
    const profileStats = getProfileStats();
    const telemetry = getOperationalTelemetry();
    const venues = getVenues().filter(
      (v) => cityFilter === "ALL" || v.city === cityFilter
    );

    const kycPending = kyc.filter(
      (i) => i.status === "pending" || i.status === "flagged"
    ).length;
    const modAppeals = mod.filter(
      (i) => i.appealStatus === "pending_appeal"
    ).length;
    const sosAlerts = sos.filter(
      (s) => s.checkInStatus === "sos_triggered" || s.escrowFrozen
    ).length;
    const finGross = fin.reduce((acc, row) => acc + row.amountInr, 0);

    return {
      kycPending,
      kycTotal: kyc.length,
      modAppeals,
      modTotal: mod.length,
      sosAlerts,
      sosTotal: sos.length,
      taxLive: tax.live.length,
      taxVersion: tax.liveVersion,
      finGross,
      finCount: fin.length,
      auditCount: audit.length,
      venuesCount: venues.length,
      profileStats,
      telemetry,
    };
  }, [session, cityFilter]);

  if (!mounted || !session || !snapshot) {
    return <AdminSkeleton rows={5} />;
  }

  const completedChecklist = SUPER_CHECKLIST_ITEMS.filter(
    (item) => checklist[item.key]
  ).length;

  const moduleRows = [
    {
      id: "kyc",
      module: "KYC Verification",
      href: "/admin/kyc",
      owner: "MODERATOR",
      backlog: `${snapshot.kycPending} open / ${snapshot.kycTotal} total`,
      posture: snapshot.kycPending > 0 ? "Review needed" : "Nominal",
    },
    {
      id: "moderation",
      module: "Trust & Safety Appeals",
      href: "/admin/moderation",
      owner: "MODERATOR",
      backlog: `${snapshot.modAppeals} appeals / ${snapshot.modTotal} logs`,
      posture: snapshot.modAppeals > 0 ? "Action queue" : "Caught up",
    },
    {
      id: "sos",
      module: "Live SOS Dispatch",
      href: "/admin/sos",
      owner: "MODERATOR",
      backlog: `${snapshot.sosAlerts} escalated / ${snapshot.sosTotal} active`,
      posture: snapshot.sosAlerts > 0 ? "Critical pin" : "Watching",
    },
    {
      id: "taxonomy",
      module: "Bilingual Taxonomy",
      href: "/admin/taxonomy",
      owner: "TAXONOMY_MANAGER",
      backlog: `v${snapshot.taxVersion} · ${snapshot.taxLive} live terms`,
      posture: "Published",
    },
    {
      id: "finance",
      module: "Ledger & 80/20 Escrow",
      href: "/admin/finance",
      owner: "FINANCE_OPS",
      backlog: `${snapshot.finCount} tx · ${formatInr(snapshot.finGross)}`,
      posture: "Balanced",
    },
  ];

  const cityTrend = snapshot.profileStats.cityBreakdown.map((c) => ({
    label: c.city === "Delhi NCR" ? "Delhi" : c.city,
    value: c.activeUsers,
  }));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow={`Governance Scope · ${cityFilter === "ALL" ? "All 4 Launch Cities" : cityFilter}`}
        title="Platform Operations Overview"
        purpose="Cross-queue backlog visibility across Trust & Safety, KYC, Live SOS, Bilingual Taxonomy, and Double-Entry Finance."
        actions={
          <>
            <Link
              href="/admin/super/audit"
              className="rounded-[8px] border border-[var(--a-line)] bg-[var(--a-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--a-ink)] hover:bg-[var(--a-tint-2)]"
            >
              Audit Trail ({snapshot.auditCount})
            </Link>
            <Link
              href="/admin/settings"
              className="rounded-[8px] bg-[var(--a-ink)] px-3.5 py-2 text-xs font-semibold text-[var(--a-on-ink)] hover:bg-[var(--a-ink-hover)]"
            >
              Switch Role to Act
            </Link>
          </>
        }
      />

      <AdminKpiStrip
        items={[
          {
            label: "Pending KYC Queue",
            value: snapshot.kycPending,
            meta: `Out of ${snapshot.kycTotal} OCR submissions`,
            highlight: snapshot.kycPending > 0,
            tone: snapshot.kycPending > 2 ? "warning" : "default",
          },
          {
            label: "Open Safety Appeals",
            value: snapshot.modAppeals,
            meta: `${snapshot.modTotal} NLP / NSFW logs tracked`,
            tone: snapshot.modAppeals > 0 ? "warning" : "positive",
          },
          {
            label: "Active SOS Escalations",
            value: snapshot.sosAlerts,
            meta: `${snapshot.sosTotal} geofenced venue sessions`,
            tone: snapshot.sosAlerts > 0 ? "negative" : "positive",
          },
          {
            label: "Cleared Volume",
            value: formatInr(snapshot.finGross),
            meta: `Across ${snapshot.finCount} ledger pairs`,
            tone: "positive",
          },
        ]}
      />

      {/* Asymmetric 8 / 4 Split */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <div className="rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] p-5 shadow-[var(--a-shadow)]">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[var(--a-ink)]">
                  Active Member Footprint by Launch City
                </h3>
                <p className="text-xs text-[var(--a-text-2)]">
                  Direct snapshot from client telemetry ({snapshot.telemetry.dailyActiveUsers.toLocaleString("en-IN")} DAU · {snapshot.telemetry.matchesToday} matches today)
                </p>
              </div>
              <span className="rounded-full border border-[var(--a-line)] bg-[var(--a-tint)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--a-ink)]">
                NLP Latency {snapshot.telemetry.avgNlpLatencyMs}ms
              </span>
            </div>
            <AdminAreaChart
              data={cityTrend}
              summary={`Bengaluru leads active launch footprint while Delhi NCR, Mumbai, and Pune scale verified cohorts across ${snapshot.venuesCount} partner venues.`}
            />
          </div>

          <AdminTable
            rows={moduleRows}
            rowKey={(r) => r.id}
            columns={[
              {
                key: "module",
                header: "Operations Queue",
                sortValue: (r) => r.module,
                render: (r) => (
                  <Link
                    href={r.href}
                    className="font-semibold text-[var(--a-ink)] hover:underline"
                  >
                    {r.module}
                  </Link>
                ),
              },
              {
                key: "owner",
                header: "Write Owner",
                sortValue: (r) => r.owner,
                render: (r) => (
                  <span className="rounded bg-[var(--a-tint)] px-2 py-0.5 font-mono text-[11px] font-semibold text-[var(--a-ink)]">
                    {r.owner}
                  </span>
                ),
              },
              {
                key: "backlog",
                header: "Current Volume",
                render: (r) => (
                  <span className="tabular-nums text-xs text-[var(--a-text-2)]">
                    {r.backlog}
                  </span>
                ),
              },
              {
                key: "posture",
                header: "Posture",
                render: (r) => (
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      r.posture === "Critical pin"
                        ? "bg-[var(--a-neg-bg)] text-[var(--a-neg)]"
                        : r.posture === "Review needed" || r.posture === "Action queue"
                          ? "bg-[var(--a-warn-bg)] text-[var(--a-warn)]"
                          : "bg-[var(--a-pos-bg)] text-[var(--a-pos)]"
                    }`}
                  >
                    {r.posture}
                  </span>
                ),
              },
            ]}
          />
        </div>

        {/* Right 4 Columns: Governance Readiness + Checklist */}
        <div className="space-y-6 lg:col-span-4">
          <div className="rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] p-5 shadow-[var(--a-shadow)]">
            <AdminDonutGauge
              percent={snapshot.profileStats.verifiedPct}
              label="Cohort KYC Verified"
              summary={`${snapshot.profileStats.activeSubscribersPct}% holding paid Plus/Premium or date passes.`}
            />
          </div>

          <div className="rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] p-5 shadow-[var(--a-shadow)]">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[var(--a-ink)]">
                  Governance Onboarding Checklist
                </h3>
                <p className="text-xs text-[var(--a-text-2)]">
                  {completedChecklist} of {SUPER_CHECKLIST_ITEMS.length} checks verified
                </p>
              </div>
              <span className="tabular-nums rounded-full bg-[var(--a-tint)] px-2.5 py-0.5 text-xs font-bold text-[var(--a-ink)]">
                {Math.round((completedChecklist / SUPER_CHECKLIST_ITEMS.length) * 100)}%
              </span>
            </div>

            <div className="mt-4 space-y-2.5">
              {SUPER_CHECKLIST_ITEMS.map((item) => {
                const done = Boolean(checklist[item.key]);
                return (
                  <div
                    key={item.key}
                    className={`flex items-start gap-2.5 rounded-[10px] border p-2.5 text-xs transition-colors ${
                      done
                        ? "border-[var(--a-pos)] bg-[var(--a-pos-bg)]/40"
                        : "border-[var(--a-line)] bg-[var(--a-canvas)]"
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setChecklist(toggleAdminChecklistItem("SUPER_ADMIN", item.key))
                      }
                      aria-label={`Mark ${item.title}`}
                      className="mt-0.5 shrink-0 text-[var(--a-ink)]"
                    >
                      {done ? (
                        <CheckSquare className="h-4 w-4 text-[var(--a-pos)]" />
                      ) : (
                        <Square className="h-4 w-4 text-[var(--a-text-2)]" />
                      )}
                    </button>
                    <div className="min-w-0 flex-1">
                      <Link
                        href={item.href}
                        className={`block font-medium hover:underline ${
                          done ? "text-[var(--a-pos)] line-through" : "text-[var(--a-ink)]"
                        }`}
                      >
                        {item.title}
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-[12px] border border-[var(--a-line)] bg-[var(--a-tint)] p-4 text-xs text-[var(--a-ink)]">
            <div className="flex items-center gap-2 font-semibold">
              <ShieldAlert className="h-4 w-4 text-[var(--a-pos)]" />
              Strict Read-Only Enforcement
            </div>
            <p className="mt-1 text-[var(--a-text-2)]">
              Super Admin sessions cannot mutate KYC, moderation, SOS, taxonomy,
              or financial ledgers directly. Switch roles with password proof to
              record attributable actions.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

export function SuperRbacView() {
  const [search, setSearch] = useState("");
  const [selectedRole, setSelectedRole] = useState<string>("ALL");
  const [density, setDensity] = useState<AdminDensity>("comfortable");

  useEffect(() => {
    setDensity(readAdminDensity());
  }, []);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return PERMISSIONS.filter((perm) => {
      if (q && !perm.toLowerCase().includes(q)) return false;
      if (selectedRole !== "ALL") {
        const list = ROLE_PERMISSIONS[selectedRole as keyof typeof ROLE_PERMISSIONS];
        if (!list.includes(perm)) return false;
      }
      return true;
    }).map((perm) => ({ permission: perm }));
  }, [search, selectedRole]);

  return (
    <div className="space-y-5">
      <AdminPageHeader
        eyebrow="Access Control Source of Truth"
        title="RBAC Role-Permission Matrix"
        purpose="Inspect exact capabilities granted to each Admin and Partner role. Read-only snapshot of src/portals/auth/permissions.ts."
      />

      <AdminTable
        rows={rows}
        rowKey={(r) => r.permission}
        density={density}
        onToggleDensity={() => {
          const next = density === "compact" ? "comfortable" : "compact";
          setDensity(next);
          writeAdminDensity(next);
        }}
        toolbarExtra={
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter permission key..."
              className="rounded-[8px] border border-[var(--a-line)] bg-[var(--a-surface)] px-3 py-1.5 text-xs text-[var(--a-text)]"
            />
            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="rounded-[8px] border border-[var(--a-line)] bg-[var(--a-surface)] px-2.5 py-1.5 text-xs text-[var(--a-text)]"
            >
              <option value="ALL">All 6 Roles</option>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {ROLE_META[r].shortLabel} ({r})
                </option>
              ))}
            </select>
          </div>
        }
        columns={[
          {
            key: "permission",
            header: "Permission Token",
            sortValue: (r) => r.permission,
            render: (r) => (
              <code className="rounded bg-[var(--a-canvas)] px-2 py-0.5 text-xs font-semibold text-[var(--a-ink)]">
                {r.permission}
              </code>
            ),
          },
          ...ROLES.map((role) => ({
            key: role,
            header: ROLE_META[role].shortLabel,
            render: (r: { permission: Permission }) => {
              const allowed = ROLE_PERMISSIONS[role].includes(r.permission);
              return allowed ? (
                <span className="inline-block rounded bg-[var(--a-pos-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--a-pos)]">
                  Allowed
                </span>
              ) : (
                <span className="text-xs text-[var(--a-text-2)]">—</span>
              );
            },
          })),
        ]}
      />
    </div>
  );
}

export function SuperAuditView() {
  const { session } = usePortalSession();
  const [moduleFilter, setModuleFilter] = useState<string>("all");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [density, setDensity] = useState<AdminDensity>("comfortable");
  const [selectedEntry, setSelectedEntry] = useState<AuditLogEntry | null>(null);
  const [drawerTab, setDrawerTab] = useState("overview");

  useEffect(() => {
    setDensity(readAdminDensity());
  }, []);

  const entries = useMemo(() => {
    if (!session) return [];
    const raw = listAuditEntries(session);
    const q = search.trim().toLowerCase();
    return raw.filter((e) => {
      if (moduleFilter !== "all" && e.module !== moduleFilter) return false;
      if (roleFilter !== "all" && e.actorRole !== roleFilter) return false;
      if (
        q &&
        !(
          e.action.toLowerCase().includes(q) ||
          e.targetRef.toLowerCase().includes(q) ||
          e.reasonCode.toLowerCase().includes(q) ||
          e.actorId.toLowerCase().includes(q)
        )
      ) {
        return false;
      }
      return true;
    });
  }, [session, moduleFilter, roleFilter, search]);

  if (!session) return <AdminSkeleton rows={4} />;

  return (
    <div className="space-y-5">
      <AdminPageHeader
        eyebrow="Append-Only Forensic Trail"
        title="Global Audit Log"
        purpose="Every state mutation across portals appends an immutable actor-attributed entry. Edit and delete operations are blocked at service level."
      />

      <AdminTable
        rows={entries}
        rowKey={(r) => r.id}
        density={density}
        onToggleDensity={() => {
          const next = density === "compact" ? "comfortable" : "compact";
          setDensity(next);
          writeAdminDensity(next);
        }}
        onRowClick={(row) => {
          setSelectedEntry(row);
          setDrawerTab("overview");
        }}
        toolbarExtra={
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={moduleFilter}
              onChange={(e) => setModuleFilter(e.target.value)}
              className="rounded-[8px] border border-[var(--a-line)] bg-[var(--a-surface)] px-2.5 py-1.5 text-xs"
            >
              <option value="all">All Modules</option>
              {["kyc", "moderation", "sos", "taxonomy", "finance", "partner", "auth"].map(
                (m) => (
                  <option key={m} value={m}>
                    {m.toUpperCase()}
                  </option>
                )
              )}
            </select>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="rounded-[8px] border border-[var(--a-line)] bg-[var(--a-surface)] px-2.5 py-1.5 text-xs"
            >
              <option value="all">All Actor Roles</option>
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search action, targetRef, reason..."
              className="rounded-[8px] border border-[var(--a-line)] bg-[var(--a-surface)] px-3 py-1.5 text-xs"
            />
          </div>
        }
        columns={[
          {
            key: "ts",
            header: "Timestamp (IST)",
            sortValue: (r) => r.createdAt,
            render: (r) => (
              <span className="tabular-nums text-xs text-[var(--a-text-2)]">
                {formatIstTimestamp(r.createdAt)}
              </span>
            ),
          },
          {
            key: "module",
            header: "Module",
            sortValue: (r) => r.module,
            render: (r) => (
              <span className="rounded bg-[var(--a-tint)] px-2 py-0.5 text-[11px] font-semibold uppercase text-[var(--a-ink)]">
                {r.module}
              </span>
            ),
          },
          {
            key: "action",
            header: "Action & Target",
            sortValue: (r) => r.action,
            render: (r) => (
              <div>
                <p className="font-semibold text-[var(--a-ink)]">{r.action}</p>
                <p className="font-mono text-[11px] text-[var(--a-text-2)]">
                  {r.targetRef}
                </p>
              </div>
            ),
          },
          {
            key: "actor",
            header: "Actor",
            sortValue: (r) => r.actorId,
            render: (r) => (
              <div className="text-xs">
                <p className="font-medium text-[var(--a-ink)]">{r.actorRole}</p>
                <p className="font-mono text-[11px] text-[var(--a-text-2)]">
                  {r.actorId}
                  {r.actingAs ? ` -> ${r.actingAs}` : ""}
                </p>
              </div>
            ),
          },
          {
            key: "reason",
            header: "Reason Code",
            sortValue: (r) => r.reasonCode,
            render: (r) => (
              <span className="font-mono text-xs text-[var(--a-ink)]">
                {r.reasonCode}
              </span>
            ),
          },
        ]}
      />

      <AdminDrawer
        open={Boolean(selectedEntry)}
        title={selectedEntry?.action ?? ""}
        idLabel={selectedEntry?.id ?? ""}
        statusLabel={selectedEntry?.module.toUpperCase()}
        timestampLabel={selectedEntry ? formatIstTimestamp(selectedEntry.createdAt) : ""}
        onClose={() => setSelectedEntry(null)}
        tabs={[
          { key: "overview", label: "Event Payload" },
          { key: "attribution", label: "Actor Attribution" },
        ]}
        activeTab={drawerTab}
        onTabChange={setDrawerTab}
      >
        {selectedEntry && drawerTab === "overview" ? (
          <div className="space-y-3 text-xs">
            <div className="rounded-[10px] border border-[var(--a-line)] bg-[var(--a-canvas)] p-3.5 space-y-2">
              <div className="flex justify-between">
                <span className="text-[var(--a-text-2)]">Target Ref</span>
                <span className="font-mono font-semibold text-[var(--a-ink)]">
                  {selectedEntry.targetRef}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--a-text-2)]">Reason Code</span>
                <span className="font-mono font-semibold text-[var(--a-ink)]">
                  {selectedEntry.reasonCode}
                </span>
              </div>
            </div>
            <div className="rounded-[10px] border border-[var(--a-line)] bg-[var(--a-surface)] p-3.5">
              <p className="font-semibold text-[var(--a-ink)]">Operator Note</p>
              <p className="mt-1 text-[var(--a-text-2)]">
                {selectedEntry.note ?? "No supplemental note recorded."}
              </p>
            </div>
          </div>
        ) : null}

        {selectedEntry && drawerTab === "attribution" ? (
          <div className="space-y-3 text-xs">
            <div className="rounded-[10px] border border-[var(--a-line)] bg-[var(--a-canvas)] p-3.5 space-y-2">
              <div className="flex justify-between">
                <span className="text-[var(--a-text-2)]">Actor ID</span>
                <span className="font-mono font-semibold">{selectedEntry.actorId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--a-text-2)]">Base Role</span>
                <span className="font-semibold">{selectedEntry.actorRole}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--a-text-2)]">Acting As</span>
                <span className="font-semibold">
                  {selectedEntry.actingAs ?? "Direct session"}
                </span>
              </div>
            </div>
            <p className="rounded-[8px] border border-[var(--a-line)] bg-[var(--a-tint)] p-3 text-[11px] text-[var(--a-ink)]">
              This audit event is immutable (`auditService.ts` exposes append and read operations only).
            </p>
          </div>
        ) : null}
      </AdminDrawer>
    </div>
  );
}

export function SuperPartnersView() {
  const { cityFilter } = usePortalSession();
  const [selectedVenue, setSelectedVenue] = useState<VenueSnapshot | null>(null);
  const [density, setDensity] = useState<AdminDensity>("comfortable");

  useEffect(() => {
    setDensity(readAdminDensity());
  }, []);

  const venues = useMemo(
    () =>
      getVenues().filter((v) => cityFilter === "ALL" || v.city === cityFilter),
    [cityFilter]
  );

  const verifiedBoth = venues.filter(
    (v) => v.dateSafe === "verified" && v.queerFriendly === "verified"
  ).length;
  const totalBookings = venues.reduce((sum, v) => sum + v.monthlyBookings, 0);

  return (
    <div className="space-y-5">
      <AdminPageHeader
        eyebrow="B2B Partner Governance"
        title="Partner Venue Directory"
        purpose="Read-only inspection of partner safety declarations, date-for-two spend bands, commission rates, and booking counts."
      />

      <AdminKpiStrip
        items={[
          {
            label: "Listed Venues",
            value: venues.length,
            meta: cityFilter === "ALL" ? "Across 4 cities" : `Scoped to ${cityFilter}`,
          },
          {
            label: "Dual Safety Verified",
            value: verifiedBoth,
            meta: "Both Date-Safe & Queer-Friendly approved",
            tone: "positive",
          },
          {
            label: "Monthly Date Bookings",
            value: totalBookings.toLocaleString("en-IN"),
            meta: "Voucher-eligible partner reservations",
            highlight: true,
          },
        ]}
      />

      <AdminTable
        rows={venues}
        rowKey={(v) => v.venueId}
        density={density}
        onToggleDensity={() => {
          const next = density === "compact" ? "comfortable" : "compact";
          setDensity(next);
          writeAdminDensity(next);
        }}
        onRowClick={(v) => setSelectedVenue(v)}
        columns={[
          {
            key: "name",
            header: "Venue",
            sortValue: (v) => v.name,
            render: (v) => (
              <div>
                <p className="font-semibold text-[var(--a-ink)]">{v.name}</p>
                <p className="text-xs text-[var(--a-text-2)]">
                  {v.neighborhood}, {v.city}
                </p>
              </div>
            ),
          },
          {
            key: "spend",
            header: "Spend for Two",
            sortValue: (v) => v.spendBand,
            render: (v) => (
              <span className="tabular-nums text-xs font-medium text-[var(--a-ink)]">
                {v.spendBand}
              </span>
            ),
          },
          {
            key: "safety",
            header: "Safety Badges",
            render: (v) => (
              <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
                <span className="rounded bg-[var(--a-tint)] px-2 py-0.5 text-[var(--a-ink)]">
                  Safe: {v.dateSafe}
                </span>
                <span className="rounded bg-[var(--a-pos-bg)] px-2 py-0.5 text-[var(--a-pos)]">
                  QF: {v.queerFriendly}
                </span>
              </div>
            ),
          },
          {
            key: "bookings",
            header: "Monthly Bookings",
            alignRight: true,
            sortValue: (v) => v.monthlyBookings,
            render: (v) => (
              <span className="tabular-nums font-semibold text-[var(--a-ink)]">
                {v.monthlyBookings.toLocaleString("en-IN")}
              </span>
            ),
          },
          {
            key: "comm",
            header: "Commission",
            alignRight: true,
            sortValue: (v) => v.commissionRatePct,
            render: (v) => (
              <span className="tabular-nums text-xs text-[var(--a-text-2)]">
                {v.commissionRatePct}%
              </span>
            ),
          },
        ]}
      />

      <AdminDrawer
        open={Boolean(selectedVenue)}
        title={selectedVenue?.name ?? ""}
        idLabel={selectedVenue?.venueId ?? ""}
        statusLabel={selectedVenue?.city}
        onClose={() => setSelectedVenue(null)}
      >
        {selectedVenue ? (
          <div className="space-y-4 text-xs">
            <div className="rounded-[10px] border border-[var(--a-line)] bg-[var(--a-canvas)] p-3.5 space-y-2">
              <div className="flex justify-between">
                <span className="text-[var(--a-text-2)]">Neighborhood</span>
                <span className="font-semibold text-[var(--a-ink)]">
                  {selectedVenue.neighborhood}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--a-text-2)]">Coordinates</span>
                <span className="tabular-nums font-mono">
                  {selectedVenue.lat.toFixed(4)}, {selectedVenue.lng.toFixed(4)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--a-text-2)]">Dietary Offerings</span>
                <span className="font-medium">
                  {selectedVenue.dietaryTags.join(", ")}
                </span>
              </div>
            </div>
          </div>
        ) : null}
      </AdminDrawer>
    </div>
  );
}

export function SuperClientDataView() {
  const { cityFilter } = usePortalSession();
  const [tab, setTab] = useState<"users" | "matches" | "chats" | "games">("users");

  const users = useMemo(
    () =>
      getClientUsers().filter((u) => cityFilter === "ALL" || u.city === cityFilter),
    [cityFilter]
  );
  const matches = useMemo(
    () =>
      getMatches().filter((m) => cityFilter === "ALL" || m.city === cityFilter),
    [cityFilter]
  );
  const chats = useMemo(
    () =>
      getChatSummaries().filter(
        (c) => cityFilter === "ALL" || c.city === cityFilter
      ),
    [cityFilter]
  );
  const games = useMemo(
    () =>
      getGameResults().filter((g) => cityFilter === "ALL" || g.city === cityFilter),
    [cityFilter]
  );
  const profileStats = useMemo(() => getProfileStats(), []);

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Anonymized Read-Only Bridge"
        title="Client Data Adapter Inspector"
        purpose="All user IDs are hashed (u_*) before entering admin telemetry. Consumer client storage keys are read safely and never mutated."
      />

      <AdminKpiStrip
        items={[
          {
            label: "Sampled Cohort",
            value: users.length,
            meta: "FNV-1a anonymized u_* hashes",
          },
          {
            label: "Active Matches",
            value: matches.length,
            meta: "Compatibility & plan conversion state",
            tone: "positive",
          },
          {
            label: "Chat Threads",
            value: chats.length,
            meta: "Metadata only · message bodies omitted",
          },
          {
            label: "Game Rounds",
            value: games.length,
            meta: "Icebreaker sync outcomes",
          },
        ]}
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-5 rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] p-5 shadow-[var(--a-shadow)]">
          <h3 className="text-sm font-semibold text-[var(--a-ink)]">
            City Active Distribution
          </h3>
          <p className="mb-3 text-xs text-[var(--a-text-2)]">
            Cohort share across India launch hubs
          </p>
          <AdminBarChart
            data={profileStats.cityBreakdown.map((c) => ({
              label: c.city === "Delhi NCR" ? "Delhi" : c.city,
              value: c.activeUsers,
            }))}
            summary="Bengaluru leads active anonymized user volume across seeded telemetry."
          />
        </div>

        <div className="lg:col-span-7 space-y-3">
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["users", `Users (${users.length})`],
                ["matches", `Matches (${matches.length})`],
                ["chats", `Chat Threads (${chats.length})`],
                ["games", `Game Rounds (${games.length})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`rounded-[8px] border px-3 py-1.5 text-xs font-semibold transition-colors ${
                  tab === key
                    ? "border-[var(--a-aqua)] bg-[var(--a-ink)] text-[var(--a-on-ink)]"
                    : "border-[var(--a-line)] bg-[var(--a-surface)] text-[var(--a-text-2)] hover:bg-[var(--a-tint-2)]"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {tab === "users" && (
            <AdminTable
              rows={users}
              rowKey={(u) => u.userRef}
              columns={[
                {
                  key: "ref",
                  header: "Hash Ref",
                  render: (u) => (
                    <code className="text-xs font-semibold text-[var(--a-ink)]">
                      {u.userRef}
                    </code>
                  ),
                },
                {
                  key: "city",
                  header: "Locality",
                  render: (u) => (
                    <span className="text-xs text-[var(--a-text-2)]">
                      {u.neighborhood}, {u.city}
                    </span>
                  ),
                },
                {
                  key: "kyc",
                  header: "KYC / Plan",
                  render: (u) => (
                    <span className="text-xs">
                      {u.kycState} · {u.planTier}
                    </span>
                  ),
                },
                {
                  key: "score",
                  header: "Safety",
                  alignRight: true,
                  sortValue: (u) => u.safetyScore,
                  render: (u) => (
                    <span className="tabular-nums font-semibold text-[var(--a-pos)]">
                      {u.safetyScore}
                    </span>
                  ),
                },
              ]}
            />
          )}

          {tab === "matches" && (
            <AdminTable
              rows={matches}
              rowKey={(m) => m.matchRef}
              columns={[
                {
                  key: "ref",
                  header: "Match Ref",
                  render: (m) => <code className="text-xs">{m.matchRef}</code>,
                },
                {
                  key: "pair",
                  header: "Participants",
                  render: (m) => (
                    <span className="font-mono text-xs">
                      {m.initiatorRef} &amp; {m.peerRef}
                    </span>
                  ),
                },
                {
                  key: "pct",
                  header: "Sync %",
                  alignRight: true,
                  sortValue: (m) => m.compatibilityPct,
                  render: (m) => (
                    <span className="tabular-nums font-semibold">
                      {m.compatibilityPct}%
                    </span>
                  ),
                },
                {
                  key: "state",
                  header: "State",
                  render: (m) => <span className="text-xs">{m.state}</span>,
                },
              ]}
            />
          )}

          {tab === "chats" && (
            <AdminTable
              rows={chats}
              rowKey={(c) => c.threadRef}
              columns={[
                {
                  key: "ref",
                  header: "Thread",
                  render: (c) => <code className="text-xs">{c.threadRef}</code>,
                },
                {
                  key: "msgs",
                  header: "Messages",
                  alignRight: true,
                  sortValue: (c) => c.messageCount,
                  render: (c) => (
                    <span className="tabular-nums text-xs">{c.messageCount}</span>
                  ),
                },
                {
                  key: "vanish",
                  header: "Vanish Mode",
                  render: (c) => (
                    <span className="text-xs">{c.vanishEnabled ? "On" : "Off"}</span>
                  ),
                },
                {
                  key: "last",
                  header: "Last Activity (IST)",
                  render: (c) => (
                    <span className="tabular-nums text-xs text-[var(--a-text-2)]">
                      {formatIstTimestamp(c.lastActivityAt)}
                    </span>
                  ),
                },
              ]}
            />
          )}

          {tab === "games" && (
            <AdminTable
              rows={games}
              rowKey={(g) => g.roundRef}
              columns={[
                {
                  key: "ref",
                  header: "Round",
                  render: (g) => <code className="text-xs">{g.roundRef}</code>,
                },
                {
                  key: "key",
                  header: "Game Type",
                  render: (g) => (
                    <span className="text-xs font-medium">{g.gameKey}</span>
                  ),
                },
                {
                  key: "pct",
                  header: "Agreement",
                  alignRight: true,
                  sortValue: (g) => g.agreementPct,
                  render: (g) => (
                    <span className="tabular-nums font-semibold">
                      {g.agreementPct}%
                    </span>
                  ),
                },
              ]}
            />
          )}
        </div>
      </div>
    </div>
  );
}
