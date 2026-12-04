"use client";

import React, { Suspense, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, Download, RotateCcw } from "lucide-react";
import { can } from "@/portals/auth/permissions";
import { usePortalSession } from "@/portals/guards/PortalSessionContext";
import type { AuditLogEntry, FinanceLedgerPair } from "@/portals/mock/portalData";
import { readAuditEntriesForRoleModule } from "@/portals/services/auditService";
import {
  checkDoubleEntryBalance,
  exportLedgerCsv,
  getFinanceLedger,
  initiateTransactionRefund,
} from "@/portals/services/financeService";
import { Can } from "@/portals/ui/Can";
import { ReasonCodeModal } from "@/portals/ui/ReasonCodeModal";
import {
  AdminAreaChart,
  AdminBarChart,
  AdminDrawer,
  AdminKpiStrip,
  AdminPageHeader,
  AdminSkeleton,
  AdminTable,
  AdminToastStack,
  formatInr,
  formatIstTimestamp,
  type AdminToast,
} from "@/components/admin/AdminPrimitives";
import {
  appendAdminNotification,
  readAdminDensity,
  writeAdminDensity,
  type AdminDensity,
} from "@/components/admin/adminStorage";

type StreamTab = "all" | "autopay" | "passes" | "escrow";

function FinanceUrlSync({
  onSync,
}: {
  onSync: (state: {
    stream: StreamTab;
    status: string;
    fromDate: string;
    toDate: string;
  }) => void;
}) {
  const searchParams = useSearchParams();
  useEffect(() => {
    const st = searchParams.get("stream");
    const stream: StreamTab =
      st === "autopay" || st === "passes" || st === "escrow" ? st : "all";
    const status = searchParams.get("status") ?? "all";
    const fromDate = searchParams.get("from") ?? "";
    const toDate = searchParams.get("to") ?? "";
    onSync({ stream, status, fromDate, toDate });
  }, [searchParams, onSync]);
  return null;
}

const STREAM_LABELS: Record<FinanceLedgerPair["stream"], string> = {
  autopay_50: "UPI AutoPay ₹50",
  autopay_100: "UPI AutoPay ₹100",
  date_plan_29: "Date Pass ₹29",
  date_plan_49: "Date Pass ₹49",
  companion_escrow: "80/20 Venue Escrow",
};

export function FinancePortalView() {
  const pathname = usePathname();
  const router = useRouter();
  const { session, cityFilter } = usePortalSession();

  const [ledger, setLedger] = useState<FinanceLedgerPair[]>([]);
  const [auditEntries, setAuditEntries] = useState<AuditLogEntry[]>([]);
  const [streamTab, setStreamTab] = useState<StreamTab>("all");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [fromDate, setFromDate] = useState<string>("");
  const [toDate, setToDate] = useState<string>("");
  const [density, setDensity] = useState<AdminDensity>("comfortable");

  const [selectedTx, setSelectedTx] = useState<FinanceLedgerPair | null>(null);
  const [drawerTab, setDrawerTab] = useState("overview");
  const [refundTarget, setRefundTarget] = useState<FinanceLedgerPair | null>(
    null
  );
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
    setLedger(getFinanceLedger(session));
    setAuditEntries(readAuditEntriesForRoleModule(session, "finance"));
  }, [session]);

  const syncFromUrl = React.useCallback(
    (s: {
      stream: StreamTab;
      status: string;
      fromDate: string;
      toDate: string;
    }) => {
      setStreamTab(s.stream);
      setStatusFilter(s.status);
      setFromDate(s.fromDate);
      setToDate(s.toDate);
    },
    []
  );

  function pushUrlFilters(patch: {
    stream?: StreamTab;
    status?: string;
    fromDate?: string;
    toDate?: string;
  }) {
    const nextStream = patch.stream ?? streamTab;
    const nextStatus = patch.status ?? statusFilter;
    const nextFrom = patch.fromDate ?? fromDate;
    const nextTo = patch.toDate ?? toDate;

    setStreamTab(nextStream);
    setStatusFilter(nextStatus);
    setFromDate(nextFrom);
    setToDate(nextTo);

    const params = new URLSearchParams(window.location.search);
    if (nextStream === "all") params.delete("stream");
    else params.set("stream", nextStream);
    if (nextStatus === "all") params.delete("status");
    else params.set("status", nextStatus);
    if (!nextFrom) params.delete("from");
    else params.set("from", nextFrom);
    if (!nextTo) params.delete("to");
    else params.set("to", nextTo);

    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  }

  const cityRows = useMemo(
    () =>
      ledger.filter((r) => cityFilter === "ALL" || r.city === cityFilter),
    [ledger, cityFilter]
  );

  const filtered = useMemo(() => {
    return cityRows.filter((row) => {
      if (
        streamTab === "autopay" &&
        row.stream !== "autopay_50" &&
        row.stream !== "autopay_100"
      ) {
        return false;
      }
      if (
        streamTab === "passes" &&
        row.stream !== "date_plan_29" &&
        row.stream !== "date_plan_49"
      ) {
        return false;
      }
      if (streamTab === "escrow" && row.stream !== "companion_escrow") {
        return false;
      }
      if (statusFilter !== "all" && row.settlementStatus !== statusFilter) {
        return false;
      }
      const isoDay = row.createdAt.slice(0, 10);
      if (fromDate && isoDay < fromDate) return false;
      if (toDate && isoDay > toDate) return false;
      return true;
    });
  }, [cityRows, streamTab, statusFilter, fromDate, toDate]);

  if (!session) return <AdminSkeleton rows={4} />;

  const balance = checkDoubleEntryBalance(filtered);
  const partnerEscrowTotal = filtered.reduce(
    (s, r) => s + r.companionShareInr,
    0
  );
  const platformFeeTotal = filtered.reduce((s, r) => s + r.platformFeeInr, 0);
  const failedMandates = cityRows.filter(
    (r) =>
      r.mandateState === "failed_mandate" ||
      r.settlementStatus === "grace_period"
  );

  const streamChart = [
    {
      label: "₹50/100 UPI",
      value: cityRows
        .filter((r) => r.stream === "autopay_50" || r.stream === "autopay_100")
        .reduce((s, r) => s + r.amountInr, 0),
    },
    {
      label: "₹29/49 Pass",
      value: cityRows
        .filter(
          (r) => r.stream === "date_plan_29" || r.stream === "date_plan_49"
        )
        .reduce((s, r) => s + r.amountInr, 0),
    },
    {
      label: "80/20 Escrow",
      value: cityRows
        .filter((r) => r.stream === "companion_escrow")
        .reduce((s, r) => s + r.amountInr, 0),
    },
  ];

  const settlementSeries = cityRows.slice(0, 6).map((r) => ({
    label: r.txId,
    value: r.amountInr,
  }));

  function handleExportCsv() {
    if (!session) return;
    const csv = exportLedgerCsv(session, filtered);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `date2-finance-ledger-${cityFilter.toLowerCase()}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    pushToast(`Exported ${filtered.length} ledger rows to CSV.`);
  }

  function handleRefund(reasonCode: string, note: string) {
    if (!session || !refundTarget) return;
    const next = initiateTransactionRefund(
      session,
      refundTarget.txId,
      reasonCode,
      note
    );
    setLedger(next);
    setAuditEntries(readAuditEntriesForRoleModule(session, "finance"));
    const updated = next.find((r) => r.txId === refundTarget.txId) ?? null;
    setSelectedTx(updated);
    appendAdminNotification({
      title: `Refund initiated for ${refundTarget.txId}`,
      detail: `${formatInr(refundTarget.amountInr)} · ${reasonCode}`,
      timeLabel: "Just now",
      href: "/admin/finance",
    });
    pushToast(
      `Refund initiated on ${refundTarget.txId} (${formatInr(refundTarget.amountInr)}).`
    );
    setRefundTarget(null);
  }

  return (
    <div className="space-y-6">
      <Suspense fallback={null}>
        <FinanceUrlSync onSync={syncFromUrl} />
      </Suspense>

      <AdminPageHeader
        eyebrow="Razorpay Settlements & Double-Entry Clearing"
        title="Micro-Subscriptions, Escrow & Ledger"
        purpose="Track ₹50/₹100 UPI AutoPay mandates, ₹29/₹49 Date Passes, and 80/20 partner escrow splits with date-scoped exports."
        actions={
          <Can permission="finance:export" mode="disable">
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 rounded-[8px] bg-[var(--a-ink)] px-3.5 py-2 text-xs font-semibold text-[var(--a-on-ink)] hover:bg-[var(--a-ink-hover)] disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              Export Filtered CSV ({filtered.length})
            </button>
          </Can>
        }
      />

      <AdminKpiStrip
        items={[
          {
            label: "Gross Volume",
            value: formatInr(balance.totalDebitsInr),
            meta: `${filtered.length} transactions in current view`,
            highlight: true,
          },
          {
            label: "80% Partner Escrow",
            value: formatInr(partnerEscrowTotal),
            meta: "Payable clearing balance",
            tone: "positive",
          },
          {
            label: "20% Platform Fee",
            value: formatInr(platformFeeTotal),
            meta: "Net Date² fee accrual",
          },
          {
            label: "Ledger Equilibrium",
            value: balance.netsToZero
              ? "Balanced (₹0)"
              : formatInr(balance.netBalanceInr),
            meta: balance.netsToZero
              ? "Debits equal credits across all pairs"
              : "Discrepancy detected",
            tone: balance.netsToZero ? "positive" : "negative",
          },
        ]}
      />

      {/* Stream Breakdown Charts (8 / 4 asymmetric split) */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] p-5 shadow-[var(--a-shadow)]">
          <h3 className="text-sm font-semibold text-[var(--a-ink)]">
            Transaction Settlement Flow
          </h3>
          <p className="mb-2 text-xs text-[var(--a-text-2)]">
            Recent cleared amounts in Indian Rupees (INR)
          </p>
          <AdminAreaChart
            data={settlementSeries}
            summary="Double-entry ledger clears UPI AutoPay mandates and date booking escrow pairs in real time."
          />
        </div>

        <div className="lg:col-span-5 space-y-4">
          <div className="rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] p-5 shadow-[var(--a-shadow)]">
            <h3 className="text-sm font-semibold text-[var(--a-ink)]">
              Revenue by Pricing Tier
            </h3>
            <AdminBarChart
              data={streamChart}
              highlightLabel="80/20 Escrow"
              summary="UPI AutoPay (₹50/₹100), Date Passes (₹29/₹49), and Escrow splits."
            />
          </div>

          <div className="rounded-[12px] border border-[var(--a-line)] bg-[var(--a-tint)] p-4 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--a-ink)]">
                <AlertCircle className="h-4 w-4 text-[var(--a-warn)]" />
                UPI AutoPay Grace & Failed Mandates
              </span>
              <span className="tabular-nums font-bold text-[var(--a-warn)]">
                {failedMandates.length}
              </span>
            </div>
            <p className="mt-1 text-[var(--a-text-2)]">
              {failedMandates.length === 0
                ? "All recurring AutoPay mandates cleared with zero soft-locks."
                : `${failedMandates.map((m) => m.txId).join(", ")} in 72-hour Razorpay retry grace window.`}
            </p>
          </div>
        </div>
      </div>

      {/* Filters Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] p-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["all", "All Streams"],
              ["autopay", "UPI AutoPay (₹50/₹100)"],
              ["passes", "Date Passes (₹29/₹49)"],
              ["escrow", "80/20 Escrow"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => pushUrlFilters({ stream: k })}
              className={`rounded-[8px] px-3 py-1.5 text-xs font-semibold ${
                streamTab === k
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
            aria-label="Settlement status"
            value={statusFilter}
            onChange={(e) => pushUrlFilters({ status: e.target.value })}
            className="rounded-[8px] border border-[var(--a-line)] bg-[var(--a-canvas)] px-2.5 py-1.5"
          >
            <option value="all">All Settlement States</option>
            <option value="settled">Settled</option>
            <option value="pending_razorpay">Pending Razorpay</option>
            <option value="grace_period">Grace Period</option>
            <option value="refunded">Refunded</option>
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

      {/* Ledger Table */}
      <AdminTable
        rows={filtered}
        rowKey={(r) => r.txId}
        density={density}
        onToggleDensity={() => {
          const next = density === "compact" ? "comfortable" : "compact";
          setDensity(next);
          writeAdminDensity(next);
        }}
        onRowClick={(row) => {
          setSelectedTx(row);
          setDrawerTab("overview");
        }}
        emptyActionLabel="Reset ledger filters"
        onEmptyAction={() =>
          pushUrlFilters({
            stream: "all",
            status: "all",
            fromDate: "",
            toDate: "",
          })
        }
        columns={[
          {
            key: "txId",
            header: "TX & Member",
            sortValue: (r) => r.txId,
            render: (r) => (
              <div>
                <p className="font-mono text-xs font-semibold text-[var(--a-ink)]">
                  {r.txId}
                </p>
                <p className="font-mono text-[11px] text-[var(--a-text-2)]">
                  {r.userRef} · {r.city}
                </p>
              </div>
            ),
          },
          {
            key: "stream",
            header: "Stream & Mandate",
            sortValue: (r) => r.stream,
            render: (r) => (
              <div>
                <p className="text-xs font-medium text-[var(--a-ink)]">
                  {STREAM_LABELS[r.stream]}
                </p>
                <p className="text-[11px] text-[var(--a-text-2)]">
                  Mandate: {r.mandateState}
                </p>
              </div>
            ),
          },
          {
            key: "amount",
            header: "Gross Amount",
            alignRight: true,
            sortValue: (r) => r.amountInr,
            render: (r) => (
              <span className="tabular-nums font-semibold text-[var(--a-ink)]">
                {formatInr(r.amountInr)}
              </span>
            ),
          },
          {
            key: "split",
            header: "80/20 Split",
            alignRight: true,
            render: (r) => (
              <span className="tabular-nums text-xs text-[var(--a-text-2)]">
                {formatInr(r.companionShareInr)} / {formatInr(r.platformFeeInr)}
              </span>
            ),
          },
          {
            key: "status",
            header: "Settlement",
            sortValue: (r) => r.settlementStatus,
            render: (r) => (
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                  r.settlementStatus === "settled"
                    ? "bg-[var(--a-pos-bg)] text-[var(--a-pos)]"
                    : r.settlementStatus === "grace_period"
                      ? "bg-[var(--a-warn-bg)] text-[var(--a-warn)]"
                      : r.settlementStatus === "refunded"
                        ? "bg-[var(--a-neg-bg)] text-[var(--a-neg)]"
                        : "bg-[var(--a-tint)] text-[var(--a-ink)]"
                }`}
              >
                {r.settlementStatus}
              </span>
            ),
          },
        ]}
      />

      {/* Transaction Detail Drawer */}
      <AdminDrawer
        open={Boolean(selectedTx)}
        title={selectedTx ? STREAM_LABELS[selectedTx.stream] : ""}
        idLabel={selectedTx?.txId ?? ""}
        statusLabel={selectedTx?.settlementStatus}
        timestampLabel={selectedTx ? formatIstTimestamp(selectedTx.createdAt) : ""}
        onClose={() => setSelectedTx(null)}
        tabs={[
          { key: "overview", label: "Overview" },
          { key: "double_entry", label: "Double-Entry" },
          { key: "audit", label: "Audit" },
        ]}
        activeTab={drawerTab}
        onTabChange={setDrawerTab}
        footer={
          selectedTx && selectedTx.settlementStatus !== "refunded" ? (
            <Can permission="refund:initiate" mode="disable">
              <button
                type="button"
                onClick={() => setRefundTarget(selectedTx)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-[8px] bg-[var(--a-neg)] px-4 py-2.5 text-xs font-semibold text-[var(--a-on-ink)] disabled:opacity-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                {can(session, "refund:initiate")
                  ? `Initiate Razorpay Refund (${formatInr(selectedTx.amountInr)})`
                  : "Initiate Refund (Read-only)"}
              </button>
            </Can>
          ) : null
        }
      >
        {selectedTx && drawerTab === "overview" ? (
          <div className="space-y-3 text-xs">
            <div className="rounded-[10px] border border-[var(--a-line)] bg-[var(--a-canvas)] p-3.5 space-y-2">
              <div className="flex justify-between">
                <span className="text-[var(--a-text-2)]">Member Hash</span>
                <code className="font-semibold">{selectedTx.userRef}</code>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--a-text-2)]">City</span>
                <span className="font-semibold">{selectedTx.city}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--a-text-2)]">Mandate Status</span>
                <span className="font-semibold">{selectedTx.mandateState}</span>
              </div>
            </div>
          </div>
        ) : null}

        {selectedTx && drawerTab === "double_entry" ? (
          <div className="space-y-3 text-xs">
            <div className="rounded-[10px] border border-[var(--a-line)] bg-[var(--a-canvas)] p-3.5 space-y-2">
              <div className="flex justify-between">
                <span className="text-[var(--a-text-2)]">Debit Account</span>
                <code className="font-semibold">{selectedTx.debitAccount}</code>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--a-text-2)]">Credit Account</span>
                <code className="font-semibold">{selectedTx.creditAccount}</code>
              </div>
              <div className="flex justify-between border-t border-[var(--a-line)] pt-2">
                <span className="text-[var(--a-text-2)]">Gross Debit</span>
                <span className="tabular-nums font-bold">
                  {formatInr(selectedTx.amountInr)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--a-text-2)]">Partner / Companion Share</span>
                <span className="tabular-nums font-semibold text-[var(--a-pos)]">
                  {formatInr(selectedTx.companionShareInr)}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[var(--a-text-2)]">Platform Fee</span>
                <span className="tabular-nums font-semibold">
                  {formatInr(selectedTx.platformFeeInr)}
                </span>
              </div>
            </div>
          </div>
        ) : null}

        {selectedTx && drawerTab === "audit" ? (
          <div className="space-y-2 text-xs">
            {auditEntries.filter((a) => a.targetRef === selectedTx.txId)
              .length === 0 ? (
              <p className="text-[var(--a-text-2)]">
                No refund or manual adjustment entries recorded for{" "}
                {selectedTx.txId}.
              </p>
            ) : (
              auditEntries
                .filter((a) => a.targetRef === selectedTx.txId)
                .map((e) => (
                  <div
                    key={e.id}
                    className="rounded-[8px] border border-[var(--a-line)] bg-[var(--a-canvas)] p-3"
                  >
                    <p className="font-semibold text-[var(--a-ink)]">
                      {e.action}
                    </p>
                    <p className="text-[11px] text-[var(--a-text-2)]">
                      {e.reasonCode} · {formatIstTimestamp(e.createdAt)}
                    </p>
                  </div>
                ))
            )}
          </div>
        ) : null}
      </AdminDrawer>

      <ReasonCodeModal
        open={Boolean(refundTarget)}
        title={`Initiate Refund for ${refundTarget?.txId ?? ""}`}
        description={`Reverse ${formatInr(refundTarget?.amountInr ?? 0)} and log double-entry adjustment.`}
        confirmLabel="Confirm Refund"
        reasonOptions={[
          { code: "BOOKING_CANCELLED_SAFETY", label: "Booking Cancelled for Safety / SOS" },
          { code: "DUPLICATE_MANDATE_CHARGE", label: "Duplicate UPI AutoPay Debit" },
          { code: "VENDOR_NO_SHOW", label: "Partner Venue Unable to Honor Pass" },
        ]}
        onCancel={() => setRefundTarget(null)}
        onConfirm={handleRefund}
      />

      <AdminToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
      />
    </div>
  );
}
