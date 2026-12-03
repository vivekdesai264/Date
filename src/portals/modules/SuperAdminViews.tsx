"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  getChatSummaries,
  getClientUsers,
  getGameResults,
  getMatches,
  getOperationalTelemetry,
  getProfileStats,
  getVenues,
  runAdapterSelfCheck,
  type AnonymizedClientUser,
  type ClientChatSummary,
  type ClientGameResultSnapshot,
  type ClientMatchSnapshot,
  type ClientProfileAggregate,
  type OperationalTelemetrySnapshot,
  type VenueSnapshot,
} from "@/portals/adapters/clientDataAdapter";
import {
  PERMISSIONS,
  PORTAL_ROUTE_POLICIES,
  ROLE_PERMISSIONS,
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
import { DataTable } from "@/portals/ui/DataTable";
import { KpiCard } from "@/portals/ui/KpiCard";
import { AreaLineChart, BarChart, DonutGauge } from "@/portals/ui/SvgCharts";

export function SuperOverviewView() {
  const { session, cityFilter } = usePortalSession();
  const [telemetry, setTelemetry] = useState<OperationalTelemetrySnapshot | null>(
    null
  );
  const [counts, setCounts] = useState({
    kycFlagged: 0,
    appealsPending: 0,
    sosHigh: 0,
    taxonomyVer: 14,
    financeInr: 0,
  });

  useEffect(() => {
    setTelemetry(getOperationalTelemetry());
    const kyc = getKycQueue(session).filter(
      (k) => cityFilter === "ALL" || k.city === cityFilter
    );
    const mod = getModerationIncidents(session).filter(
      (m) => cityFilter === "ALL" || m.city === cityFilter
    );
    const sos = getSosBookings(session).filter(
      (s) => cityFilter === "ALL" || s.city === cityFilter
    );
    const tax = getTaxonomyState(session);
    const fin = getFinanceLedger(session).filter(
      (f) => cityFilter === "ALL" || f.city === cityFilter
    );
    setCounts({
      kycFlagged: kyc.filter((k) => k.status === "flagged").length,
      appealsPending: mod.filter((m) => m.appealStatus === "pending_appeal").length,
      sosHigh: sos.filter((s) => s.sosPriority === "high").length,
      taxonomyVer: tax.liveVersion,
      financeInr: fin.reduce((s, r) => s + r.amountInr, 0),
    });
  }, [session, cityFilter]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Daily Active Users"
          value={telemetry?.dailyActiveUsers ?? 4892}
          sublabel={`${telemetry?.matchesToday ?? 612} matches today`}
          accent="teal"
        />
        <KpiCard
          label="Flagged KYC / Appeals"
          value={`${counts.kycFlagged} / ${counts.appealsPending}`}
          sublabel="Moderator attention queue"
          accent="pink"
        />
        <KpiCard
          label="Live High SOS"
          value={counts.sosHigh}
          sublabel={`${telemetry?.checkInsCompleted ?? 148} check-ins verified`}
          accent="peach"
        />
        <KpiCard
          label="Ledger Volume (Filtered)"
          value={`₹${counts.financeInr.toLocaleString("en-IN")}`}
          sublabel={`Taxonomy schema v${counts.taxonomyVer}`}
          accent="lilac"
        />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-white)] p-5 lg:col-span-2">
          <h2 className="text-base font-bold text-[var(--p-ink)]">
            Cross-City Match &amp; Safety Activity
          </h2>
          <AreaLineChart
            data={[
              { label: "Mon", value: 420 },
              { label: "Tue", value: 490 },
              { label: "Wed", value: 530 },
              { label: "Thu", value: 515 },
              { label: "Fri", value: 590 },
              { label: "Today", value: telemetry?.matchesToday ?? 612 },
            ]}
          />
        </div>
        <div className="flex items-center rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-white)] p-5">
          <DonutGauge
            percent={91}
            label="KYC Verified Share"
            color="var(--blue)"
          />
        </div>
      </div>

      {/* Module Read-Only Jump Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PORTAL_ROUTE_POLICIES.filter(
          (p) => p.allowedRoles.includes("SUPER_ADMIN") && p.path !== "/admin/super"
        ).map((policy) => (
          <Link
            key={policy.path}
            href={policy.path}
            className="flex flex-col justify-between rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-white)] p-4 transition-colors hover:bg-[var(--p-mist)]"
          >
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.06em] text-[var(--p-slate)]">
                {policy.module}
              </p>
              <h3 className="mt-1 text-base font-bold text-[var(--p-ink)]">
                {policy.label}
              </h3>
            </div>
            <span className="mt-3 inline-block text-xs font-bold text-[var(--p-ink)] underline">
              Inspect (Read-Only) →
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function SuperRbacView() {
  return (
    <div className="space-y-6">
      <div className="rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-mist)] px-4 py-3 text-sm font-semibold text-[var(--p-ink)]">
        Single Source of Truth: Derived directly from{" "}
        <code className="font-mono">src/portals/auth/permissions.ts</code>.
        Super Admin retains read-only visibility and password-verified role switching.
      </div>

      <div className="w-full overflow-x-auto rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-white)]">
        <table className="w-full border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[var(--p-sky-border)] bg-[var(--p-paper)]">
              <th className="px-3 py-3 font-bold uppercase text-[var(--p-slate)]">
                Permission
              </th>
              {ROLES.map((role) => (
                <th
                  key={role}
                  className="px-3 py-3 font-bold text-[var(--p-ink)]"
                >
                  {ROLE_META[role].shortLabel}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--p-mist)]">
            {PERMISSIONS.map((perm) => (
              <tr key={perm} className="hover:bg-[var(--p-paper)]">
                <td className="px-3 py-2.5 font-mono font-semibold text-[var(--p-ink)]">
                  {perm}
                </td>
                {ROLES.map((role) => {
                  const has = ROLE_PERMISSIONS[role].includes(perm);
                  return (
                    <td key={role} className="px-3 py-2.5">
                      <span
                        className={`inline-block rounded-[8px] px-2 py-0.5 font-bold ${
                          has
                            ? "bg-[var(--p-teal)] text-[var(--p-ink)]"
                            : "bg-[var(--p-paper)] text-[var(--p-muted)]"
                        }`}
                      >
                        {has ? "Allow" : "—"}
                      </span>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function SuperAuditView() {
  const { session } = usePortalSession();
  const [entries, setEntries] = useState<AuditLogEntry[]>([]);
  const [moduleFilter, setModuleFilter] = useState<
    "ALL" | AuditLogEntry["module"]
  >("ALL");

  useEffect(() => {
    setEntries(listAuditEntries(session));
  }, [session]);

  const filtered = entries.filter(
    (e) => moduleFilter === "ALL" || e.module === moduleFilter
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-white)] p-4">
        <p className="text-sm font-semibold text-[var(--p-ink)]">
          Global Append-Only Audit Stream ({filtered.length} entries)
        </p>
        <select
          aria-label="Filter audit entries by module"
          value={moduleFilter}
          onChange={(e) =>
            setModuleFilter(e.target.value as "ALL" | AuditLogEntry["module"])
          }
          className="min-h-[48px] rounded-[8px] border border-[var(--p-sky-border)] bg-[var(--p-paper)] px-3 text-sm"
        >
          <option value="ALL">All Modules</option>
          <option value="auth">Auth / Role Switch</option>
          <option value="kyc">KYC</option>
          <option value="moderation">Moderation</option>
          <option value="sos">SOS &amp; Escrow</option>
          <option value="taxonomy">Taxonomy</option>
          <option value="finance">Finance</option>
          <option value="partner">Partner</option>
        </select>
      </div>

      <DataTable
        rowKey={(e) => e.id}
        rows={filtered}
        columns={[
          {
            key: "time",
            header: "Timestamp",
            render: (e) => (
              <span className="font-mono text-xs">{e.createdAt.slice(0, 19)}</span>
            ),
          },
          {
            key: "actor",
            header: "Actor / Role",
            render: (e) => (
              <div>
                <p className="font-semibold">{e.actorRole}</p>
                {e.actingAs && (
                  <p className="text-xs text-[var(--p-slate)]">
                    Acting as: {e.actingAs}
                  </p>
                )}
              </div>
            ),
          },
          {
            key: "action",
            header: "Action & Target",
            render: (e) => (
              <div>
                <p className="font-bold">
                  [{e.module.toUpperCase()}] {e.action}
                </p>
                <p className="font-mono text-xs text-[var(--p-slate)]">
                  Target: {e.targetRef}
                </p>
              </div>
            ),
          },
          {
            key: "reason",
            header: "Reason Code",
            render: (e) => (
              <div>
                <p className="font-mono text-xs font-bold">{e.reasonCode}</p>
                {e.note && (
                  <p className="text-xs text-[var(--p-slate)]">{e.note}</p>
                )}
              </div>
            ),
          },
        ]}
      />
    </div>
  );
}

export function SuperPartnersView() {
  const { cityFilter } = usePortalSession();
  const [venues, setVenues] = useState<readonly VenueSnapshot[]>([]);

  useEffect(() => {
    setVenues(getVenues());
  }, []);

  const filtered = venues.filter(
    (v) => cityFilter === "ALL" || v.city === cityFilter
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <KpiCard
          label="Partner Venues"
          value={filtered.length}
          sublabel="Read-only snapshot from adapter"
          accent="peach"
        />
        <KpiCard
          label="Date-Safe Verified"
          value={filtered.filter((v) => v.dateSafe === "verified").length}
          sublabel="Partner safety certification"
          accent="teal"
        />
        <KpiCard
          label="Monthly Bookings"
          value={filtered.reduce((s, v) => s + v.monthlyBookings, 0)}
          sublabel="Across active partner cafes"
          accent="aqua"
        />
      </div>

      <DataTable
        rowKey={(v) => v.venueId}
        rows={filtered}
        columns={[
          {
            key: "venue",
            header: "Venue & Neighborhood",
            render: (v) => (
              <div>
                <p className="font-bold">{v.name}</p>
                <p className="text-xs text-[var(--p-slate)]">
                  {v.neighborhood}, {v.city} · {v.spendBand}
                </p>
              </div>
            ),
          },
          {
            key: "badges",
            header: "Badges",
            render: (v) => (
              <div className="flex flex-wrap gap-1 text-xs font-bold">
                <span className="rounded-[8px] bg-[var(--p-sky)] px-2 py-0.5">
                  Queer-Friendly: {v.queerFriendly}
                </span>
                <span className="rounded-[8px] bg-[var(--p-mist)] px-2 py-0.5">
                  Date-Safe: {v.dateSafe}
                </span>
              </div>
            ),
          },
          {
            key: "bookings",
            header: "Bookings / Comm.",
            render: (v) => (
              <span>
                {v.monthlyBookings} / {v.commissionRatePct}%
              </span>
            ),
          },
        ]}
      />
    </div>
  );
}

export function SuperClientDataView() {
  const { cityFilter } = usePortalSession();
  const [users, setUsers] = useState<readonly AnonymizedClientUser[]>([]);
  const [matches, setMatches] = useState<readonly ClientMatchSnapshot[]>([]);
  const [chats, setChats] = useState<readonly ClientChatSummary[]>([]);
  const [games, setGames] = useState<readonly ClientGameResultSnapshot[]>([]);
  const [stats, setStats] = useState<ClientProfileAggregate | null>(null);
  const [selfCheck, setSelfCheck] = useState<{
    ok: boolean;
    frozenUsers: boolean;
    anonymizedRefsOnly: boolean;
  } | null>(null);

  useEffect(() => {
    setUsers(getClientUsers());
    setMatches(getMatches());
    setChats(getChatSummaries());
    setGames(getGameResults());
    setStats(getProfileStats());
    setSelfCheck(runAdapterSelfCheck());
  }, []);

  const filteredUsers = users.filter(
    (u) => cityFilter === "ALL" || u.city === cityFilter
  );

  return (
    <div className="space-y-6">
      <div className="rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-mist)] px-4 py-3 text-sm font-semibold text-[var(--p-ink)]">
        Read-Only Adapter Self-Check:{" "}
        {selfCheck?.ok
          ? "PASSED (Deep-frozen output, hashed u_... refs, zero client writes)"
          : "Checking..."}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Anonymized Users"
          value={filteredUsers.length}
          sublabel={`${stats?.verifiedPct ?? 91.4}% KYC verified globally`}
          accent="aqua"
        />
        <KpiCard
          label="Matches Snapshot"
          value={matches.filter((m) => cityFilter === "ALL" || m.city === cityFilter).length}
          sublabel="Mutual connections"
          accent="lilac"
        />
        <KpiCard
          label="Chat Metadata Threads"
          value={chats.filter((c) => cityFilter === "ALL" || c.city === cityFilter).length}
          sublabel="Zero message body exposure"
          accent="teal"
        />
        <KpiCard
          label="Icebreaker Rounds"
          value={games.filter((g) => cityFilter === "ALL" || g.city === cityFilter).length}
          sublabel="Average compatibility game rate"
          accent="peach"
        />
      </div>

      {stats && (
        <div className="rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-white)] p-5">
          <h2 className="text-base font-bold text-[var(--p-ink)]">
            Active Profiles by City (Client Adapter Aggregate)
          </h2>
          <BarChart
            barColor="var(--lime)"
            data={stats.cityBreakdown.map((c) => ({
              label: c.city,
              value: c.activeUsers,
            }))}
          />
        </div>
      )}

      <DataTable
        rowKey={(u) => u.userRef}
        rows={filteredUsers}
        columns={[
          {
            key: "ref",
            header: "Hashed Member Ref",
            render: (u) => <span className="font-mono font-bold">{u.userRef}</span>,
          },
          {
            key: "loc",
            header: "City / Neighborhood",
            render: (u) => `${u.neighborhood}, ${u.city}`,
          },
          {
            key: "kyc",
            header: "KYC / Plan",
            render: (u) => `${u.kycState} · ${u.planTier}`,
          },
          {
            key: "safety",
            header: "Safety Score",
            render: (u) => `${u.safetyScore}/100`,
          },
        ]}
      />
    </div>
  );
}
