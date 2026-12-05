"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Download, Lock, RotateCcw, Search } from "lucide-react";
import {
  canTriggerRefund,
  readAdminRoleFromCookie,
  type AdminRole,
} from "@/lib/roles";
import {
  fetchPaymentTransactions,
  submitRefundTransaction,
  type PaymentTransaction,
} from "@/services/admin";

export function FinanceDashboard() {
  const [txns, setTxns] = useState<PaymentTransaction[]>([]);
  const [role, setRole] = useState<AdminRole>("MODERATOR");
  const [query, setQuery] = useState("");
  const [tab, setTab] = useState<"ledger" | "refunds">("ledger");
  const [dateFrom, setDateFrom] = useState("2026-11-28");
  const [dateTo, setDateTo] = useState("2026-11-29");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    setRole(readAdminRoleFromCookie());
    void fetchPaymentTransactions().then(setTxns);
  }, []);

  const refundAllowed = canTriggerRefund(role);

  const filtered = useMemo(() => {
    return txns.filter((t) => {
      if (tab === "refunds" && t.settlementStatus !== "REFUNDED") return false;
      const q = query.trim().toLowerCase();
      if (!q) return true;
      return (
        t.id.toLowerCase().includes(q) ||
        t.ledgerRef.toLowerCase().includes(q) ||
        t.razorpayPaymentId.toLowerCase().includes(q) ||
        t.userHash.toLowerCase().includes(q) ||
        t.planType.toLowerCase().includes(q)
      );
    });
  }, [txns, tab, query]);

  const handleTriggerRefund = async (txnId: string) => {
    if (!refundAllowed) return;
    const updated = await submitRefundTransaction(txnId, role);
    setTxns(updated);
    setNotice(`Refund initiated via Razorpay for ${txnId}.`);
  };

  const handleExportCsv = () => {
    const header = [
      "ID",
      "LedgerRef",
      "CreatedAt",
      "UserHash",
      "PlanType",
      "GrossINR",
      "PlatformSplitINR",
      "PartnerEscrowINR",
      "RazorpayID",
      "Status",
    ].join(",");

    const rows = filtered.map((t) =>
      [
        t.id,
        t.ledgerRef,
        t.createdAt,
        t.userHash,
        t.planType,
        t.grossInr,
        t.platformSplitInr,
        t.partnerEscrowInr,
        t.razorpayPaymentId,
        t.settlementStatus,
      ].join(",")
    );

    const blob = new Blob([[header, ...rows].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `date2-ledger-${dateFrom}-to-${dateTo}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    setNotice(
      `Exported ${filtered.length} ledger rows (${dateFrom} to ${dateTo}).`
    );
  };

  const totalGross = txns.reduce((sum, t) => sum + t.grossInr, 0);
  const totalEscrow = txns.reduce((sum, t) => sum + t.partnerEscrowInr, 0);
  const graceCount = txns.filter(
    (t) => t.settlementStatus === "GRACE_PERIOD"
  ).length;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-slate-900">
            Financial Reconciliation
          </h1>
          <p className="mt-1 text-sm font-normal text-slate-500">
            Double-entry ledger, Razorpay settlements, 80/20 escrow splits, and refunds.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={dateFrom}
            onChange={(e) => setDateFrom(e.target.value)}
            className="min-h-[40px] px-3 rounded-xl bg-white border border-slate-200/80 text-xs font-medium text-slate-700"
          />
          <input
            type="date"
            value={dateTo}
            onChange={(e) => setDateTo(e.target.value)}
            className="min-h-[40px] px-3 rounded-xl bg-white border border-slate-200/80 text-xs font-medium text-slate-700"
          />
          <button
            type="button"
            onClick={handleExportCsv}
            className="min-h-[40px] px-4 rounded-xl bg-[#165CE0] text-white text-xs font-medium inline-flex items-center gap-2 hover:bg-[#124EC2] cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Export CSV
          </button>
        </div>
      </header>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-white border border-slate-200/80 p-4">
          <p className="text-xs font-medium text-slate-500">Gross volume</p>
          <p className="mt-1 text-2xl font-medium text-slate-900">
            ₹{totalGross.toLocaleString("en-IN")}
          </p>
        </div>
        <div className="rounded-xl bg-white border border-slate-200/80 p-4">
          <p className="text-xs font-medium text-slate-500">
            80/20 partner escrow
          </p>
          <p className="mt-1 text-2xl font-medium text-[#165CE0]">
            ₹{totalEscrow.toLocaleString("en-IN")}
          </p>
        </div>
        <div className="rounded-xl bg-white border border-slate-200/80 p-4">
          <p className="text-xs font-medium text-slate-500">
            Subscription &amp; plan tiers
          </p>
          <p className="mt-1 text-base font-medium text-slate-900">
            ₹50 / ₹100 · ₹29–₹49
          </p>
        </div>
        <div className="rounded-xl bg-white border border-slate-200/80 p-4">
          <p className="text-xs font-medium text-slate-500">
            Mandate grace period
          </p>
          <p className="mt-1 text-2xl font-medium text-amber-600">
            {graceCount} active
          </p>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-medium text-emerald-700">
          {notice}
        </div>
      )}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab("ledger")}
            className={`min-h-[40px] px-4 rounded-xl text-sm font-medium cursor-pointer ${
              tab === "ledger"
                ? "bg-[#165CE0] text-white"
                : "bg-white border border-slate-200/80 text-slate-600"
            }`}
          >
            All transactions
          </button>
          <button
            type="button"
            onClick={() => setTab("refunds")}
            className={`min-h-[40px] px-4 rounded-xl text-sm font-medium cursor-pointer ${
              tab === "refunds"
                ? "bg-[#165CE0] text-white"
                : "bg-white border border-slate-200/80 text-slate-600"
            }`}
          >
            Refunds
          </button>
        </div>

        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Razorpay ID, ledger ref..."
            className="w-full min-h-[42px] pl-10 pr-4 rounded-xl bg-white border border-slate-200/80 text-sm text-slate-900 focus:outline-none focus:border-[#165CE0]"
          />
        </div>
      </div>

      <div className="rounded-xl bg-white border border-slate-200/80 overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[820px]">
          <thead>
            <tr className="border-b border-slate-200/80 bg-[#F8FAFC] text-xs font-medium text-slate-500">
              <th className="py-3 px-4">Ledger ref</th>
              <th className="py-3 px-4">Plan / split</th>
              <th className="py-3 px-4">Gross</th>
              <th className="py-3 px-4">Platform / escrow</th>
              <th className="py-3 px-4">Razorpay ID</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/70 text-sm">
            {filtered.map((t) => (
              <tr key={t.id} className="hover:bg-slate-50/70">
                <td className="py-3.5 px-4">
                  <p className="font-medium text-slate-900">{t.ledgerRef}</p>
                  <p className="text-xs text-slate-500">{t.createdAt}</p>
                </td>
                <td className="py-3.5 px-4 text-slate-700">{t.planType}</td>
                <td className="py-3.5 px-4 font-medium text-slate-900">
                  ₹{t.grossInr}
                </td>
                <td className="py-3.5 px-4 text-slate-500">
                  ₹{t.platformSplitInr} / ₹{t.partnerEscrowInr}
                </td>
                <td className="py-3.5 px-4 font-mono text-xs text-slate-500">
                  {t.razorpayPaymentId}
                </td>
                <td className="py-3.5 px-4">
                  <span
                    className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium ${
                      t.settlementStatus === "SETTLED"
                        ? "bg-emerald-50 text-emerald-700"
                        : t.settlementStatus === "GRACE_PERIOD" ||
                            t.settlementStatus === "DISPUTE_FROZEN"
                          ? "bg-rose-50 text-rose-700"
                          : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {t.settlementStatus.replace("_", " ")}
                  </span>
                </td>
                <td className="py-3.5 px-4 text-right">
                  {t.settlementStatus !== "REFUNDED" && (
                    <button
                      type="button"
                      disabled={!refundAllowed}
                      onClick={() => void handleTriggerRefund(t.id)}
                      className={`min-h-[34px] px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 ${
                        refundAllowed
                          ? "bg-[#EFEBF5] text-[#165CE0] hover:bg-[#E4DDF0] cursor-pointer"
                          : "bg-slate-100 text-slate-400 cursor-not-allowed"
                      }`}
                    >
                      {refundAllowed ? (
                        <RotateCcw className="w-3.5 h-3.5" />
                      ) : (
                        <Lock className="w-3.5 h-3.5" />
                      )}
                      Refund
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
