"use client";

import React, { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import api, { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth/AuthContext";
import { hasPermission } from "@/lib/permissions";
import { formatPaiseToINR, formatToIST } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { EmptyState } from "@/components/ui/EmptyState";
import { ErrorState } from "@/components/ui/ErrorState";
import { useToast } from "@/components/ui/Toast";
import { TransactionDrawer } from "./TransactionDrawer";
import { RefundModal } from "./RefundModal";
import { ExportModal } from "./ExportModal";
import type {
  PaymentTransactionType,
  PaymentTransactionStatus,
  PaymentTransactionItem,
  TransactionDetail,
  FinanceTransactionsResponse,
  RefundsListResponse,
  RefundItem,
} from "@/lib/types";
import {
  Coins,
  CreditCard,
  Download,
  Search,
  Filter,
  RefreshCw,
  Lock,
  ArrowRight,
  ShieldAlert,
  Clock,
  RotateCcw,
  CheckCircle2,
  Copy,
  Check,
} from "lucide-react";

export default function FinancePage() {
  const { role, permissions } = useAuth();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<"TRANSACTIONS" | "REFUNDS">("TRANSACTIONS");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [typeFilter, setTypeFilter] = useState<PaymentTransactionType | "ALL">("ALL");
  const [statusFilter, setStatusFilter] = useState<PaymentTransactionStatus | "ALL">("ALL");
  const [mandateFilter, setMandateFilter] = useState<string>("ALL");

  // Modals & Drawers
  const [selectedTxnId, setSelectedTxnId] = useState<string | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [refundTargetTxn, setRefundTargetTxn] = useState<PaymentTransactionItem | TransactionDetail | null>(null);
  const [isRefundModalOpen, setIsRefundModalOpen] = useState<boolean>(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState<boolean>(false);
  const [copiedAuditId, setCopiedAuditId] = useState<string | null>(null);

  const canViewFinance =
    hasPermission(permissions, "finance:view") ||
    role === "FINANCE_OPS" ||
    role === "SUPER_ADMIN";

  const canRefund =
    hasPermission(permissions, "finance:refund") ||
    role === "FINANCE_OPS" ||
    role === "SUPER_ADMIN";

  // 1. Transactions Query
  const {
    data: transactionsData,
    isLoading: isTxnsLoading,
    isError: isTxnsError,
    error: txnsError,
    refetch: refetchTxns,
  } = useQuery<FinanceTransactionsResponse>({
    queryKey: ["finance", "transactions", typeFilter, statusFilter, mandateFilter, searchQuery],
    queryFn: () =>
      api.getFinanceTransactions({
        type: typeFilter !== "ALL" ? typeFilter : undefined,
        status: statusFilter !== "ALL" ? statusFilter : undefined,
        mandate_state: mandateFilter !== "ALL" ? mandateFilter : undefined,
        search: searchQuery.trim() || undefined,
      }),
    enabled: canViewFinance,
  });

  // 2. Transaction Detail Query (for drawer)
  const {
    data: detailData,
    isLoading: isDetailLoading,
  } = useQuery({
    queryKey: ["finance", "transaction", selectedTxnId],
    queryFn: () => (selectedTxnId ? api.getFinanceTransactionDetail(selectedTxnId) : null),
    enabled: !!selectedTxnId && isDrawerOpen,
  });

  // 3. Refunds Query
  const {
    data: refundsData,
    isLoading: isRefundsLoading,
    isError: isRefundsError,
    error: refundsError,
    refetch: refetchRefunds,
  } = useQuery<RefundsListResponse>({
    queryKey: ["finance", "refunds"],
    queryFn: () => api.getRefunds(),
    enabled: canViewFinance && activeTab === "REFUNDS",
  });

  // Permission Guard (403 Forbidden)
  if (!canViewFinance) {
    return (
      <div className="p-8 max-w-4xl mx-auto">
        <div className="bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/50 rounded-xl p-8 text-center space-y-4">
          <div className="inline-flex p-3 bg-rose-100 dark:bg-rose-900/50 rounded-full text-rose-600 dark:text-rose-400">
            <Lock className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-slate-100">
            Access Restricted (403 Forbidden)
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-md mx-auto">
            You do not have the required permissions (finance:view) to access the Financial Reconciliation Ledger. Access is restricted to Finance Operations and Super Administrators.
          </p>
          <p className="text-xs font-mono text-slate-500">Request ID: req_fin_denied_403</p>
        </div>
      </div>
    );
  }

  const handleOpenDrawer = (txnId: string) => {
    setSelectedTxnId(txnId);
    setIsDrawerOpen(true);
  };

  const handleInitiateRefund = (txn: PaymentTransactionItem | TransactionDetail) => {
    setRefundTargetTxn(txn);
    setIsRefundModalOpen(true);
  };

  const handleRefundSuccess = (refund: RefundItem, auditId: string) => {
    queryClient.invalidateQueries({ queryKey: ["finance", "transactions"] });
    queryClient.invalidateQueries({ queryKey: ["finance", "refunds"] });
    if (selectedTxnId) {
      queryClient.invalidateQueries({ queryKey: ["finance", "transaction", selectedTxnId] });
    }
    showToast({
      title: "Refund Initiated",
      message: `Refund of ${formatPaiseToINR(refund.amount_paise)} recorded. Audit ID: ${auditId}`,
      type: "success",
    });
  };

  const handleCopyAuditId = (auditId: string) => {
    navigator.clipboard.writeText(auditId);
    setCopiedAuditId(auditId);
    setTimeout(() => setCopiedAuditId(null), 2000);
  };

  const summary = transactionsData?.summary;
  const transactions = transactionsData?.transactions || [];
  const refunds = refundsData?.refunds || [];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Coins className="w-6 h-6 text-indigo-600 dark:text-indigo-400" />
            Financial Reconciliation & Ledger
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Double-entry ledger of payments, Razorpay webhook reconciliations, mandate grace states, and 80/20 companion escrow splits.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsExportModalOpen(true)}
            className="flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            Export Accounting CSV
          </Button>

          <Button
            variant="secondary"
            size="sm"
            onClick={() => {
              if (activeTab === "TRANSACTIONS") refetchTxns();
              else refetchRefunds();
            }}
            className="flex items-center gap-1.5"
          >
            <RefreshCw className="w-4 h-4" />
            Refresh
          </Button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Total Settled</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {summary ? formatPaiseToINR(summary.total_settled_paise) : <Skeleton className="h-8 w-24" />}
          </div>
          <p className="mt-1 text-xs text-slate-500">Gross funds settled via Razorpay</p>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Escrow In-Flight</span>
            <Coins className="w-4 h-4 text-indigo-500" />
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-indigo-600 dark:text-indigo-400">
            {summary ? formatPaiseToINR(summary.total_escrow_paise) : <Skeleton className="h-8 w-24" />}
          </div>
          <p className="mt-1 text-xs text-slate-500">Pre-completion companion funds held</p>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Total Refunds</span>
            <RotateCcw className="w-4 h-4 text-amber-500" />
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            {summary ? formatPaiseToINR(summary.total_refunds_paise) : <Skeleton className="h-8 w-24" />}
          </div>
          <p className="mt-1 text-xs text-slate-500">Processed returns & reversals</p>
        </div>

        <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Failed Mandates in Grace</span>
            <ShieldAlert className="w-4 h-4 text-rose-500" />
          </div>
          <div className="mt-2 text-2xl font-bold tracking-tight text-rose-600 dark:text-rose-400">
            {summary ? summary.failed_mandates_grace_count : <Skeleton className="h-8 w-12" />}
          </div>
          <p className="mt-1 text-xs text-slate-500">Active retries before service suspension</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-slate-200 dark:border-slate-800">
        <nav className="flex space-x-8" aria-label="Tabs">
          <button
            onClick={() => setActiveTab("TRANSACTIONS")}
            className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === "TRANSACTIONS"
                ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
                : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300 dark:text-slate-400 dark:hover:text-slate-200"
            }`}
          >
            Ledger Transactions ({transactions.length})
          </button>
          <button
            onClick={() => setActiveTab("REFUNDS")}
            className={`py-3 px-1 border-b-2 font-medium text-sm transition-colors ${
              activeTab === "REFUNDS"
                ? "border-indigo-600 text-indigo-600 dark:text-indigo-400"
                : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300 dark:text-slate-400 dark:hover:text-slate-200"
            }`}
          >
            Refunds History
          </button>
        </nav>
      </div>

      {/* TAB 1: LEDGER TRANSACTIONS */}
      {activeTab === "TRANSACTIONS" && (
        <div className="space-y-4">
          {/* Filters Bar */}
          <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex flex-col md:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search by Transaction ID or Razorpay ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <select
                aria-label="Filter by Transaction Type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as PaymentTransactionType | "ALL")}
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="ALL">All Types</option>
                <option value="ESCROW">Escrow Booking</option>
                <option value="SUBSCRIPTION_AUTOPAY_100">AutoPay (₹100)</option>
                <option value="SUBSCRIPTION_AUTOPAY_50">AutoPay (₹50)</option>
                <option value="PAY_PER_PLAN">Pay-Per-Plan</option>
                <option value="REFUND">Refund Reversal</option>
              </select>

              <select
                aria-label="Filter by Status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as PaymentTransactionStatus | "ALL")}
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="ALL">All Statuses</option>
                <option value="SETTLED">Settled</option>
                <option value="CAPTURED">Captured</option>
                <option value="REFUNDED">Refunded</option>
                <option value="FAILED">Failed</option>
              </select>

              <select
                aria-label="Filter by Mandate State"
                value={mandateFilter}
                onChange={(e) => setMandateFilter(e.target.value)}
                className="px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="ALL">All Mandate States</option>
                <option value="ACTIVE">Mandate: Active</option>
                <option value="GRACE_PERIOD">Mandate: Grace Period</option>
                <option value="PAUSED">Mandate: Paused</option>
                <option value="REVOKED">Mandate: Revoked</option>
              </select>

              {(typeFilter !== "ALL" || statusFilter !== "ALL" || mandateFilter !== "ALL" || searchQuery) && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setTypeFilter("ALL");
                    setStatusFilter("ALL");
                    setMandateFilter("ALL");
                    setSearchQuery("");
                  }}
                  className="text-xs text-slate-500 hover:text-slate-900 dark:hover:text-slate-100"
                >
                  Clear Filters
                </Button>
              )}
            </div>
          </div>

          {/* Transactions Ledger Table */}
          {isTxnsLoading && (
            <div className="space-y-3">
              {[...Array(5)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full rounded-xl" />
              ))}
            </div>
          )}

          {isTxnsError && (
            <ErrorState
              title="Unable to load financial transactions"
              message={(txnsError as ApiError)?.message || "Internal server error occurred while retrieving double-entry ledger."}
              onRetry={() => refetchTxns()}
            />
          )}

          {!isTxnsLoading && !isTxnsError && transactions.length === 0 && (
            <EmptyState
              title="No transactions found"
              description="No ledger records matched the selected filters and search query."
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setTypeFilter("ALL");
                    setStatusFilter("ALL");
                    setMandateFilter("ALL");
                    setSearchQuery("");
                  }}
                >
                  Reset Filters
                </Button>
              }
            />
          )}

          {!isTxnsLoading && !isTxnsError && transactions.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <th className="py-3.5 px-4">Transaction ID / Gateway</th>
                    <th className="py-3.5 px-4">Type</th>
                    <th className="py-3.5 px-4">Amount (INR)</th>
                    <th className="py-3.5 px-4">Double-Entry Legs</th>
                    <th className="py-3.5 px-4">Settlement Status</th>
                    <th className="py-3.5 px-4">Mandate State</th>
                    <th className="py-3.5 px-4">Timestamp (IST)</th>
                    <th className="py-3.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-sans">
                  {transactions.map((txn) => {
                    const isRefundable = txn.refundable_amount_paise > 0;

                    return (
                      <tr
                        key={txn.id}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4">
                          <div className="font-mono font-medium text-slate-900 dark:text-slate-100">
                            {txn.id}
                          </div>
                          {txn.razorpay_payment_id && (
                            <div className="text-xs font-mono text-slate-400 dark:text-slate-500">
                              {txn.razorpay_payment_id}
                            </div>
                          )}
                        </td>

                        <td className="py-3 px-4">
                          <Badge
                            variant={
                              txn.type === "ESCROW"
                                ? "info"
                                : txn.type.startsWith("SUBSCRIPTION")
                                ? "default"
                                : txn.type === "REFUND"
                                ? "danger"
                                : "default"
                            }
                          >
                            {txn.type.replace(/_/g, " ")}
                          </Badge>
                        </td>

                        <td className="py-3 px-4">
                          <div className="font-semibold text-slate-900 dark:text-slate-100">
                            {formatPaiseToINR(txn.amount_paise)}
                          </div>
                          {txn.refundable_amount_paise < txn.amount_paise && txn.refundable_amount_paise > 0 && (
                            <div className="text-xs text-amber-600 dark:text-amber-400">
                              Max ref: {formatPaiseToINR(txn.refundable_amount_paise)}
                            </div>
                          )}
                        </td>

                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5 text-xs font-mono">
                            <span className="text-rose-600 dark:text-rose-400 font-medium">
                              Dr: {txn.debit_leg}
                            </span>
                            <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" />
                            <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                              Cr: {txn.credit_leg}
                            </span>
                          </div>
                        </td>

                        <td className="py-3 px-4">
                          <Badge
                            variant={
                              txn.status === "SETTLED"
                                ? "success"
                                : txn.status === "CAPTURED"
                                ? "info"
                                : txn.status === "REFUNDED"
                                ? "default"
                                : "danger"
                            }
                          >
                            {txn.status}
                          </Badge>
                          {txn.razorpay_settlement_status && (
                            <span className="block text-[10px] text-slate-400 uppercase mt-0.5 font-mono">
                              RZP: {txn.razorpay_settlement_status}
                            </span>
                          )}
                        </td>

                        <td className="py-3 px-4">
                          {txn.mandate_state ? (
                            <div>
                              <Badge
                                variant={
                                  txn.mandate_state === "ACTIVE"
                                    ? "success"
                                    : txn.mandate_state === "GRACE_PERIOD"
                                    ? "warning"
                                    : "default"
                                }
                              >
                                {txn.mandate_state}
                              </Badge>
                              {txn.mandate_state === "GRACE_PERIOD" && txn.grace_period_days_left !== undefined && txn.grace_period_days_left !== null && (
                                <span className="block text-xs font-medium text-amber-600 dark:text-amber-400 mt-0.5">
                                  {txn.grace_period_days_left}d grace left
                                </span>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">—</span>
                          )}
                        </td>

                        <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                          {formatToIST(txn.created_at)}
                        </td>

                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleOpenDrawer(txn.id)}
                              className="text-xs"
                            >
                              View Legs
                            </Button>

                            {isRefundable && canRefund && (
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleInitiateRefund(txn)}
                                className="text-xs text-rose-600 border-rose-200 hover:bg-rose-50 dark:border-rose-800 dark:hover:bg-rose-950/40"
                              >
                                Refund
                              </Button>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: REFUNDS HISTORY */}
      {activeTab === "REFUNDS" && (
        <div className="space-y-4">
          {isRefundsLoading && (
            <div className="space-y-3">
              {[...Array(4)].map((_, i) => (
                <Skeleton key={i} className="h-16 w-full rounded-xl" />
              ))}
            </div>
          )}

          {isRefundsError && (
            <ErrorState
              title="Unable to load refunds history"
              message={(refundsError as ApiError)?.message || "Failed to load refund transactions."}
              onRetry={() => refetchRefunds()}
            />
          )}

          {!isRefundsLoading && !isRefundsError && refunds.length === 0 && (
            <EmptyState
              title="No refunds on record"
              description="No refund transactions have been initiated yet."
            />
          )}

          {!isRefundsLoading && !isRefundsError && refunds.length > 0 && (
            <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-sm">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    <th className="py-3.5 px-4">Refund ID</th>
                    <th className="py-3.5 px-4">Transaction Ref</th>
                    <th className="py-3.5 px-4">Amount (INR)</th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">Reason Code</th>
                    <th className="py-3.5 px-4">Justification Note</th>
                    <th className="py-3.5 px-4">Audit ID</th>
                    <th className="py-3.5 px-4">Operator</th>
                    <th className="py-3.5 px-4">Timestamp (IST)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-sans">
                  {refunds.map((rfnd) => (
                    <tr
                      key={rfnd.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-medium text-slate-900 dark:text-slate-100">
                        {rfnd.id}
                      </td>

                      <td className="py-3 px-4 font-mono text-xs text-indigo-600 dark:text-indigo-400">
                        {rfnd.transaction_id}
                      </td>

                      <td className="py-3 px-4 font-semibold text-rose-600 dark:text-rose-400">
                        {formatPaiseToINR(rfnd.amount_paise)}
                      </td>

                      <td className="py-3 px-4">
                        <Badge variant={rfnd.status === "PROCESSED" ? "success" : "danger"}>
                          {rfnd.status}
                        </Badge>
                      </td>

                      <td className="py-3 px-4">
                        <Badge variant="default">{rfnd.reason_code}</Badge>
                      </td>

                      <td className="py-3 px-4 text-xs text-slate-600 dark:text-slate-400 max-w-xs truncate" title={rfnd.reason_note}>
                        {rfnd.reason_note}
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5 font-mono text-xs text-slate-600 dark:text-slate-400">
                          <span>{rfnd.audit_id}</span>
                          <button
                            onClick={() => handleCopyAuditId(rfnd.audit_id)}
                            className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                            title="Copy Audit ID"
                          >
                            {copiedAuditId === rfnd.audit_id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-500" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </td>

                      <td className="py-3 px-4 text-xs text-slate-500 font-mono">
                        {rfnd.operator_name}
                      </td>

                      <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">
                        {formatToIST(rfnd.created_at)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Transaction Details Drawer */}
      <TransactionDrawer
        isOpen={isDrawerOpen}
        onClose={() => {
          setIsDrawerOpen(false);
          setSelectedTxnId(null);
        }}
        transaction={detailData?.transaction || null}
        isLoading={isDetailLoading}
        onInitiateRefund={(txn) => {
          setIsDrawerOpen(false);
          handleInitiateRefund(txn);
        }}
        canRefund={canRefund}
      />

      {/* Refund Trigger Modal */}
      <RefundModal
        isOpen={isRefundModalOpen}
        onClose={() => {
          setIsRefundModalOpen(false);
          setRefundTargetTxn(null);
        }}
        transaction={refundTargetTxn}
        onSuccess={handleRefundSuccess}
      />

      {/* Export CSV Modal */}
      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
      />
    </div>
  );
}
