"use client";

import React, { useEffect, useState } from "react";
import { Download } from "lucide-react";
import { usePortalSession } from "@/portals/guards/PortalSessionContext";
import { readAuditEntriesForRoleModule } from "@/portals/services/auditService";
import {
  checkDoubleEntryBalance,
  exportLedgerCsv,
  getFinanceLedger,
  initiateTransactionRefund,
} from "@/portals/services/financeService";
import type { AuditLogEntry, FinanceLedgerPair } from "@/portals/mock/portalData";
import { Can } from "@/portals/ui/Can";
import { DataTable } from "@/portals/ui/DataTable";
import { KpiCard } from "@/portals/ui/KpiCard";
import { ReasonCodeModal } from "@/portals/ui/ReasonCodeModal";
import { AreaLineChart, BarChart } from "@/portals/ui/SvgCharts";

type FinanceViewTab =
  | "all"
  | "autopay"
  | "date_plans"
  | "escrow"
  | "grace_failed"
  | "refunds";

const REFUND_REASONS = [
  { code: "DUPLICATE_UPI_DEBIT", label: "Duplicate UPI AutoPay debit" },
  { code: "VENUE_NO_SHOW_ESCROW", label: "Escrow dispute resolved in diner favor" },
  { code: "DATE_PLAN_GEN_ERROR", label: "Date Plan generation failed after capture" },
] as const;

export function FinancePortalView() {
  const { session, cityFilter } = usePortalSession();
  const [rows, setRows] = useState<FinanceLedgerPair[]>([]);
  const [auditEntries, setAuditEntries] = useState<AuditLogEntry[]>([]);
  const [tab, setTab] = useState<FinanceViewTab>("all");
  const [search, setSearch] = useState("");
  const [startDate, setStartDate] = useState("2026-11-01");
  const [endDate, setEndDate] = useState("2026-12-31");
  const [refundTarget, setRefundTarget] = useState<FinanceLedgerPair | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setRows(getFinanceLedger(session));
    setAuditEntries(readAuditEntriesForRoleModule(session, "finance"));
  }, [session]);

  const filtered = rows
    .filter((r) => cityFilter === "ALL" || r.city === cityFilter)
    .filter((r) => {
      if (tab === "autopay") {
        return r.stream === "autopay_50" || r.stream === "autopay_100";
      }
      if (tab === "date_plans") {
        return r.stream === "date_plan_29" || r.stream === "date_plan_49";
      }
      if (tab === "escrow") return r.stream === "companion_escrow";
      if (tab === "grace_failed") {
        return (
          r.mandateState === "failed_mandate" ||
          r.settlementStatus === "grace_period"
        );
      }
      if (tab === "refunds") return r.settlementStatus === "refunded";
      return true;
    })
    .filter((r) => {
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        r.txId.toLowerCase().includes(q) ||
        r.userRef.toLowerCase().includes(q) ||
        r.debitAccount.toLowerCase().includes(q) ||
        r.creditAccount.toLowerCase().includes(q)
      );
    })
    .filter((r) => {
      const day = r.createdAt.slice(0, 10);
      return (!startDate || day >= startDate) && (!endDate || day <= endDate);
    });

  const balance = checkDoubleEntryBalance(filtered);
  const escrowRows = filtered.filter((r) => r.stream === "companion_escrow");
  const failedMandates = filtered.filter((r) => r.mandateState === "failed_mandate");

  const handleDownloadCsv = () => {
    const csv = exportLedgerCsv(session, filtered);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `date2-finance-ledger-${startDate}-to-${endDate}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setNotice(`Exported ${filtered.length} ledger rows to CSV.`);
  };

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Filtered Volume"
          value={`₹${balance.totalDebitsInr.toLocaleString("en-IN")}`}
          sublabel={`${filtered.length} double-entry pairs`}
          accent="teal"
        />
        <KpiCard
          label="Double-Entry Check"
          value={balance.netsToZero ? "Nets to ₹0 ✓" : `Delta ₹${balance.netBalanceInr}`}
          sublabel={`Credits: ₹${balance.totalCreditsInr.toLocaleString("en-IN")}`}
          accent="aqua"
        />
        <KpiCard
          label="80/20 Companion Escrow"
          value={`₹${escrowRows
            .reduce((s, r) => s + r.companionShareInr, 0)
            .toLocaleString("en-IN")}`}
          sublabel={`Platform 20% fee: ₹${escrowRows
            .reduce((s, r) => s + r.platformFeeInr, 0)
            .toLocaleString("en-IN")}`}
          accent="lilac"
        />
        <KpiCard
          label="Failed Mandates / Grace"
          value={failedMandates.length}
          sublabel="3-day UPI AutoPay grace period"
          accent="pink"
        />
      </div>

      {notice && (
        <div className="rounded-[16px] border border-[var(--a-line)] bg-[var(--a-tint)] px-4 py-3 text-sm font-semibold text-[var(--a-ink)]">
          {notice}
        </div>
      )}

      {/* Bento Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-[16px] border border-[var(--a-line)] bg-[var(--a-surface)] p-5 shadow-[var(--a-shadow)]">
          <h2 className="text-base font-semibold text-[var(--a-ink)]">
            Daily Settlement Trajectory (₹ INR)
          </h2>
          <p className="mb-3 text-sm text-[var(--a-text-2)]">
            Combined UPI AutoPay (₹50 / ₹100) + Date Passes (₹29–₹49) + Escrow
          </p>
          <AreaLineChart
            strokeColor="var(--a-aqua)"
            fillColor="var(--a-tint)"
            data={[
              { label: "Mon", value: 1420 },
              { label: "Tue", value: 1890 },
              { label: "Wed", value: 2150 },
              { label: "Thu", value: 1740 },
              { label: "Fri", value: 2980 },
              { label: "Today", value: Math.max(400, balance.totalDebitsInr) },
            ]}
          />
        </div>

        <div className="rounded-[16px] border border-[var(--a-line)] bg-[var(--a-surface)] p-5 shadow-[var(--a-shadow)]">
          <h2 className="text-base font-semibold text-[var(--a-ink)]">
            Volume by Stream (₹ INR)
          </h2>
          <p className="mb-3 text-sm text-[var(--a-text-2)]">
            Micro-subscriptions, single date passes & companion escrow
          </p>
          <BarChart
            barColor="var(--a-aqua)"
            data={[
              {
                label: "₹50/100",
                value: rows
                  .filter((r) => r.stream.startsWith("autopay"))
                  .reduce((s, r) => s + r.amountInr, 0),
              },
              {
                label: "₹29/49",
                value: rows
                  .filter((r) => r.stream.startsWith("date_plan"))
                  .reduce((s, r) => s + r.amountInr, 0),
              },
              {
                label: "Escrow 80",
                value: rows.reduce((s, r) => s + r.companionShareInr, 0),
              },
              {
                label: "Fee 20",
                value: rows
                  .filter((r) => r.stream === "companion_escrow")
                  .reduce((s, r) => s + r.platformFeeInr, 0),
              },
            ]}
          />
        </div>
      </div>

      {/* Filters + CSV Export */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[var(--a-line)] bg-[var(--a-surface)] p-4 shadow-[var(--a-shadow)]">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["all", "All Transactions"],
              ["autopay", "₹50/₹100 AutoPay"],
              ["date_plans", "₹29–₹49 Passes"],
              ["escrow", "80/20 Escrow"],
              ["grace_failed", "Failed Mandates"],
              ["refunds", "Refunds"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`min-h-[48px] rounded-[8px] px-3 text-sm font-semibold transition-colors ${
                tab === key
                  ? "bg-[var(--a-ink)] text-[var(--a-on-ink)]"
                  : "border border-[var(--a-line)] bg-[var(--a-surface)] text-[var(--a-text-2)] hover:bg-[var(--a-tint-2)] hover:text-[var(--a-ink)]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search TX or account..."
            aria-label="Search payment transactions"
            className="min-h-[48px] rounded-[8px] border border-[var(--a-line)] bg-[var(--a-tint-2)] px-3 text-sm text-[var(--a-text)] placeholder:text-[var(--a-text-2)]"
          />
          <input
            type="date"
            aria-label="Export start date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            className="min-h-[48px] rounded-[8px] border border-[var(--a-line)] bg-[var(--a-tint-2)] px-3 text-sm text-[var(--a-text)]"
          />
          <input
            type="date"
            aria-label="Export end date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            className="min-h-[48px] rounded-[8px] border border-[var(--a-line)] bg-[var(--a-tint-2)] px-3 text-sm text-[var(--a-text)]"
          />
          <Can permission="finance:export">
            <button
              type="button"
              onClick={handleDownloadCsv}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-[8px] bg-[var(--a-ink)] px-4 text-sm font-semibold text-[var(--a-on-ink)] hover:bg-[var(--a-ink-hover)]"
            >
              <Download className="h-4 w-4 text-[var(--a-aqua)]" />
              <span>Export CSV</span>
            </button>
          </Can>
        </div>
      </div>

      {/* Double-Entry Ledger Table */}
      <DataTable
        rowKey={(r) => r.txId}
        rows={filtered}
        columns={[
          {
            key: "txId",
            header: "TX / Member Ref",
            render: (r) => (
              <div>
                <p className="font-mono font-bold">{r.txId}</p>
                <p className="text-xs text-[var(--a-text-2)]">
                  {r.userRef} · {r.city}
                </p>
              </div>
            ),
          },
          {
            key: "accounts",
            header: "Double-Entry Pair",
            render: (r) => (
              <div className="font-mono text-xs">
                <p>DR: {r.debitAccount}</p>
                <p className="text-[var(--a-text-2)]">CR: {r.creditAccount}</p>
              </div>
            ),
          },
          {
            key: "split",
            header: "Debit / Credit Split",
            render: (r) => (
              <div>
                <p className="font-bold">₹{r.amountInr}</p>
                {r.stream === "companion_escrow" && (
                  <p className="text-xs text-[var(--a-text-2)]">
                    80% ₹{r.companionShareInr} / 20% ₹{r.platformFeeInr}
                  </p>
                )}
              </div>
            ),
          },
          {
            key: "status",
            header: "Razorpay / Mandate",
            render: (r) => (
              <span
                className={`inline-block rounded-full px-2.5 py-1 text-xs font-bold ${
                  r.settlementStatus === "settled"
                    ? "bg-[var(--a-pos-bg)] text-[var(--a-pos)]"
                    : r.settlementStatus === "grace_period"
                      ? "bg-[var(--a-neg-bg)] text-[var(--a-neg)]"
                      : r.settlementStatus === "refunded"
                        ? "border border-[var(--a-line)] bg-[var(--a-tint)] text-[var(--a-ink)]"
                        : "bg-[var(--a-warn-bg)] text-[var(--a-warn)]"
                }`}
              >
                {r.settlementStatus} ({r.mandateState})
              </span>
            ),
          },
          {
            key: "actions",
            header: "Actions",
            render: (r) => (
              <Can permission="refund:initiate">
                <button
                  type="button"
                  disabled={r.settlementStatus === "refunded"}
                  onClick={() => setRefundTarget(r)}
                  className="min-h-[48px] rounded-[8px] border border-[var(--a-line)] bg-[var(--a-surface)] px-3 text-xs font-bold text-[var(--a-ink)] hover:bg-[var(--a-tint-2)] disabled:cursor-not-allowed disabled:bg-[var(--a-tint)] disabled:text-[var(--a-text-2)]"
                >
                  {r.settlementStatus === "refunded" ? "Refunded" : "Initiate Refund"}
                </button>
              </Can>
            ),
          },
        ]}
      />

      {/* Module Audit Entries */}
      <div className="rounded-[16px] border border-[var(--a-line)] bg-[var(--a-surface)] p-5 shadow-[var(--a-shadow)]">
        <h2 className="text-base font-semibold text-[var(--a-ink)]">
          Finance Refund Audit Log (Read-Only)
        </h2>
        {auditEntries.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--a-text-2)]">
            No refunds recorded in this session yet.
          </p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm">
            {auditEntries.map((a) => (
              <li
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[var(--a-line)] bg-[var(--a-tint-2)] px-3 py-2"
              >
                <span className="font-semibold text-[var(--a-ink)]">
                  {a.action} · {a.targetRef} ({a.reasonCode})
                </span>
                <span className="text-xs text-[var(--a-text-2)]">
                  {a.actorRole} · {a.createdAt.slice(0, 16)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <ReasonCodeModal
        open={Boolean(refundTarget)}
        title={`Initiate Refund for ${refundTarget?.txId ?? ""}`}
        description={`Amount ₹${refundTarget?.amountInr ?? 0} will be reversed in double-entry clearing and logged immutably.`}
        confirmLabel="Confirm Refund"
        reasonOptions={REFUND_REASONS}
        onCancel={() => setRefundTarget(null)}
        onConfirm={(reasonCode, note) => {
          if (!refundTarget) return;
          const updated = initiateTransactionRefund(
            session,
            refundTarget.txId,
            reasonCode,
            note
          );
          setRows(updated);
          setAuditEntries(readAuditEntriesForRoleModule(session, "finance"));
          setNotice(`Refund initiated for ${refundTarget.txId} (${reasonCode}).`);
          setRefundTarget(null);
        }}
      />
    </div>
  );
}
