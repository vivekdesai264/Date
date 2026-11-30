"use client";

import React, { useEffect, useState } from "react";
import { Download } from "lucide-react";
import {
  fetchCommissionStatements,
  type CommissionStatementRow,
} from "@/services/partner";

export function CommissionStatements() {
  const [rows, setRows] = useState<CommissionStatementRow[]>([]);

  useEffect(() => {
    void fetchCommissionStatements().then(setRows);
  }, []);

  const totalCommission = rows.reduce((s, r) => s + r.commissionEarnedInr, 0);
  const totalDiners = rows.reduce((s, r) => s + r.redeemedDiners, 0);
  const totalGross = rows.reduce((s, r) => s + r.grossBillInr, 0);

  const handleExport = () => {
    const header =
      "Month,RedeemedDiners,GrossBillINR,CommissionRate%,CommissionEarnedINR,Status";
    const body = rows.map((r) =>
      [
        r.monthLabel,
        r.redeemedDiners,
        r.grossBillInr,
        r.commissionRatePercent,
        r.commissionEarnedInr,
        r.payoutStatus,
      ].join(",")
    );
    const blob = new Blob([[header, ...body].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "date2-partner-commission-statements.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-slate-900">
            Commission Statements
          </h1>
          <p className="mt-1 text-sm font-normal text-slate-500">
            Monthly redeemed diner footfall and 10%–15% referral commission ledger.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExport}
          className="min-h-[44px] px-4 rounded-xl bg-[#165CE0] text-white text-sm font-medium inline-flex items-center gap-2 hover:bg-[#124EC2] cursor-pointer"
        >
          <Download className="w-4 h-4" />
          Download CSV
        </button>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl bg-white border border-slate-200/80 p-4">
          <p className="text-xs font-medium text-slate-500">Redeemed diners</p>
          <p className="mt-1 text-2xl font-medium text-slate-900">
            {totalDiners}
          </p>
        </div>
        <div className="rounded-xl bg-white border border-slate-200/80 p-4">
          <p className="text-xs font-medium text-slate-500">Gross date spend</p>
          <p className="mt-1 text-2xl font-medium text-slate-900">
            ₹{totalGross.toLocaleString("en-IN")}
          </p>
        </div>
        <div className="rounded-xl bg-white border border-slate-200/80 p-4">
          <p className="text-xs font-medium text-slate-500">
            Referral commission (10%–15%)
          </p>
          <p className="mt-1 text-2xl font-medium text-[#165CE0]">
            ₹{totalCommission.toLocaleString("en-IN")}
          </p>
        </div>
      </div>

      <div className="rounded-xl bg-white border border-slate-200/80 overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[680px]">
          <thead>
            <tr className="border-b border-slate-200/80 bg-[#F8FAFC] text-xs font-medium text-slate-500">
              <th className="py-3 px-4">Period</th>
              <th className="py-3 px-4">Redeemed diners</th>
              <th className="py-3 px-4">Gross bill</th>
              <th className="py-3 px-4">Rate</th>
              <th className="py-3 px-4">Commission</th>
              <th className="py-3 px-4">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/70 text-sm">
            {rows.map((r) => (
              <tr key={r.id} className="hover:bg-slate-50/70">
                <td className="py-3.5 px-4 font-medium text-slate-900">
                  {r.monthLabel}
                </td>
                <td className="py-3.5 px-4 text-slate-700">
                  {r.redeemedDiners}
                </td>
                <td className="py-3.5 px-4 text-slate-500">
                  ₹{r.grossBillInr.toLocaleString("en-IN")}
                </td>
                <td className="py-3.5 px-4 font-medium text-[#165CE0]">
                  {r.commissionRatePercent}%
                </td>
                <td className="py-3.5 px-4 font-medium text-slate-900">
                  ₹{r.commissionEarnedInr.toLocaleString("en-IN")}
                </td>
                <td className="py-3.5 px-4">
                  <span
                    className={`inline-flex px-2.5 py-1 rounded-full text-xs font-medium ${
                      r.payoutStatus === "PAID"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-slate-100 text-slate-700"
                    }`}
                  >
                    {r.payoutStatus}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
