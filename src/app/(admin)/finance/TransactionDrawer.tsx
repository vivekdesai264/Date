"use client";

import React from "react";
import { Drawer } from "@/components/ui/Drawer";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { formatPaiseToINR, formatToIST } from "@/lib/utils";
import type { TransactionDetail } from "@/lib/types";
import {
  CreditCard,
  History,
  ShieldCheck,
  RotateCcw,
  ExternalLink,
  Coins,
  CheckCircle2,
} from "lucide-react";

interface TransactionDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  transaction: TransactionDetail | null;
  isLoading: boolean;
  onInitiateRefund: (txn: TransactionDetail) => void;
  canRefund: boolean;
}

export const TransactionDrawer: React.FC<TransactionDrawerProps> = ({
  isOpen,
  onClose,
  transaction,
  isLoading,
  onInitiateRefund,
  canRefund,
}) => {
  if (!isOpen) return null;

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={`Transaction: ${transaction?.id || "Loading..."}`}
      description="Double-entry ledger legs, payment gateway references, and companion escrow splits."
      size="lg"
      footer={
        <div className="flex w-full items-center justify-between">
          <Button variant="outline" size="sm" onClick={onClose}>
            Close
          </Button>
          {transaction && transaction.refundable_amount_paise > 0 && canRefund && (
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                onClose();
                onInitiateRefund(transaction);
              }}
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            >
              Issue Refund ({formatPaiseToINR(transaction.refundable_amount_paise)})
            </Button>
          )}
        </div>
      }
    >
      {isLoading || !transaction ? (
        <div className="py-12 flex flex-col items-center justify-center space-y-3">
          <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
          <p className="text-xs text-slate-500">Loading ledger detail and webhook settlement logs...</p>
        </div>
      ) : (
        <div className="space-y-6 text-sm">
          {/* Header Metric */}
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Transaction Amount
                </span>
                <p className="text-2xl font-black text-slate-900 dark:text-white">
                  {formatPaiseToINR(transaction.amount_paise)}
                </p>
              </div>
              <div className="text-right">
                <Badge
                  variant={
                    transaction.status === "SETTLED"
                      ? "success"
                      : transaction.status === "REFUNDED"
                      ? "default"
                      : "brand"
                  }
                  size="md"
                >
                  {transaction.status}
                </Badge>
                <p className="text-[10px] font-mono text-slate-400 mt-1">{transaction.type}</p>
              </div>
            </div>
          </div>

          {/* Double-Entry Ledger Accounts */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Coins className="h-4 w-4 text-brand-600" />
              <span>Double-Entry Ledger Legs</span>
            </h4>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
              <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-950 space-y-1">
                <span className="font-semibold text-rose-600 dark:text-rose-400">Debit Account (Source)</span>
                <p className="font-mono text-slate-800 dark:text-slate-200">{transaction.debit_account}</p>
              </div>
              <div className="rounded-lg bg-slate-50 p-3 dark:bg-slate-950 space-y-1">
                <span className="font-semibold text-emerald-600 dark:text-emerald-400">Credit Account (Destination)</span>
                <p className="font-mono text-slate-800 dark:text-slate-200">{transaction.credit_account}</p>
              </div>
            </div>
          </div>

          {/* 80/20 Escrow Split Visualization (Only if Escrow Split exists) */}
          {transaction.escrow_split && (
            <div className="rounded-xl border border-brand-200 bg-brand-50/60 p-4 dark:border-brand-900/40 dark:bg-brand-950/30 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-brand-900 dark:text-brand-300 flex items-center gap-1.5">
                  <ShieldCheck className="h-4 w-4 text-brand-600" />
                  <span>80/20 Companion Escrow Split</span>
                </h4>
                <span className="text-[10px] text-brand-600 dark:text-brand-400 font-mono">
                  Exact Backend Paise
                </span>
              </div>

              {/* Graphical Split Bar */}
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800 flex">
                <div style={{ width: "80%" }} className="bg-emerald-500" title="Companion Share (80%)" />
                <div style={{ width: "20%" }} className="bg-brand-600" title="Platform Commission (20%)" />
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs pt-1">
                <div className="rounded-lg bg-white p-2.5 shadow-xs dark:bg-slate-900">
                  <span className="text-slate-500">Companion Payout (80%):</span>
                  <p className="font-bold text-emerald-600 text-sm mt-0.5">
                    {formatPaiseToINR(transaction.escrow_split.companion_payout_paise)}
                  </p>
                  <p className="text-[10px] text-slate-400 font-mono">
                    {transaction.escrow_split.companion_payout_paise} paise
                  </p>
                </div>
                <div className="rounded-lg bg-white p-2.5 shadow-xs dark:bg-slate-900">
                  <span className="text-slate-500">Platform Commission (20%):</span>
                  <p className="font-bold text-brand-600 text-sm mt-0.5">
                    {formatPaiseToINR(transaction.escrow_split.platform_commission_paise)}
                  </p>
                  <p className="text-[10px] text-slate-400 font-mono">
                    GST: {formatPaiseToINR(transaction.escrow_split.gst_paise)}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Payment Gateway Identifiers */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-2.5 text-xs">
            <h4 className="font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <CreditCard className="h-4 w-4 text-brand-600" />
              <span>Razorpay Settlement &amp; Webhook Signatures</span>
            </h4>
            <div className="space-y-1.5 font-mono">
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-400">Razorpay Payment ID:</span>
                <span className="font-bold text-slate-800 dark:text-slate-200">{transaction.razorpay_payment_id || "N/A"}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-400">Order Reference:</span>
                <span className="text-slate-700 dark:text-slate-300">{transaction.razorpay_order_id || "N/A"}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-100 dark:border-slate-800">
                <span className="text-slate-400">Webhook Event ID:</span>
                <span className="text-slate-700 dark:text-slate-300">{transaction.razorpay_webhook_id || "N/A"}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Settlement Status:</span>
                <span className="font-bold text-emerald-600">{transaction.razorpay_settlement_status}</span>
              </div>
            </div>
          </div>

          {/* Status Timeline */}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <History className="h-4 w-4 text-brand-600" />
              <span>Transaction State Timeline</span>
            </h4>
            <div className="relative pl-5 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800 text-xs">
              {transaction.status_history.map((event, idx) => (
                <div key={idx} className="relative space-y-0.5">
                  <span className="absolute -left-[1.6rem] top-1 h-2.5 w-2.5 rounded-full bg-brand-500 shadow-xs" />
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900 dark:text-white">{event.status}</span>
                    <span className="text-[10px] text-slate-400 font-mono">{formatToIST(event.timestamp)}</span>
                  </div>
                  <p className="text-slate-500">{event.detail}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </Drawer>
  );
};
