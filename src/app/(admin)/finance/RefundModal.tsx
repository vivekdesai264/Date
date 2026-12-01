"use client";

import React, { useState, useEffect } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { ReasonCodeSelect } from "@/components/ui/ReasonCodeSelect";
import { formatPaiseToINR } from "@/lib/utils";
import api, { ApiError } from "@/lib/api";
import { RotateCcw, AlertTriangle, CheckCircle2, Copy, Check } from "lucide-react";
import type { PaymentTransactionItem, TransactionDetail, RefundItem } from "@/lib/types";

interface RefundModalProps {
  isOpen: boolean;
  onClose: () => void;
  transaction: PaymentTransactionItem | TransactionDetail | null;
  onSuccess: (refund: RefundItem, auditId: string) => void;
}

export const RefundModal: React.FC<RefundModalProps> = ({
  isOpen,
  onClose,
  transaction,
  onSuccess,
}) => {
  const [amountRupees, setAmountRupees] = useState<string>("");
  const [reasonCode, setReasonCode] = useState<string>("");
  const [reasonNote, setReasonNote] = useState<string>("");
  const [idempotencyKey, setIdempotencyKey] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [refundResult, setRefundResult] = useState<{ refund: RefundItem; audit_id: string } | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen && transaction) {
      const maxRupees = (transaction.refundable_amount_paise / 100).toFixed(2);
      setAmountRupees(maxRupees);
      setReasonCode("");
      setReasonNote("");
      setFormError(null);
      setRefundResult(null);
      // Fresh idempotency key generated per modal open
      setIdempotencyKey(`idemp_rfnd_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`);
    }
  }, [isOpen, transaction]);

  if (!isOpen || !transaction) return null;

  const maxPaise = transaction.refundable_amount_paise;
  const requestedPaise = Math.round(parseFloat(amountRupees || "0") * 100);

  const handleSubmit = async () => {
    if (isNaN(requestedPaise) || requestedPaise <= 0) {
      setFormError("Refund amount must be greater than ₹0.00.");
      return;
    }
    if (requestedPaise > maxPaise) {
      setFormError(
        `Refund amount cannot exceed the maximum refundable balance of ${formatPaiseToINR(maxPaise)}.`,
      );
      return;
    }
    if (!reasonCode) {
      setFormError("Standardized justification reason code is mandatory for all financial refunds.");
      return;
    }

    const finalNote = reasonNote.trim() || "Operations approved refund reversal";

    try {
      setIsSubmitting(true);
      setFormError(null);

      const res = await api.initiateRefund(
        {
          transaction_id: transaction.id,
          amount_paise: requestedPaise,
          reason_code: reasonCode,
          reason_note: finalNote,
        },
        idempotencyKey,
      );

      setRefundResult({ refund: res.refund, audit_id: res.audit_id });
      onSuccess(res.refund, res.audit_id);
    } catch (err) {
      const e = err as ApiError;
      setFormError(e.message || "Failed to process refund.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyAuditId = () => {
    if (refundResult?.audit_id) {
      navigator.clipboard.writeText(refundResult.audit_id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title={refundResult ? "Refund Processed Successfully" : `Initiate Refund: ${transaction.id}`}
      description={
        refundResult
          ? "The reversal has been dispatched through the payment gateway with immutable audit trail capture."
          : `Refund funds back to user bank account. Max refundable: ${formatPaiseToINR(maxPaise)}.`
      }
      size="md"
      footer={
        refundResult ? (
          <Button variant="primary" size="sm" onClick={onClose}>
            Done
          </Button>
        ) : (
          <div className="flex w-full items-center justify-between">
            <Button variant="outline" size="sm" onClick={onClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={handleSubmit}
              isLoading={isSubmitting}
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            >
              Confirm Refund ({formatPaiseToINR(requestedPaise || 0)})
            </Button>
          </div>
        )
      }
    >
      <div className="space-y-4 py-2 text-sm">
        {refundResult ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-950/60 dark:bg-emerald-950/30">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
                    Reversal Dispatched ({formatPaiseToINR(refundResult.refund.amount_paise)})
                  </h4>
                  <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-300">
                    Refund reference {refundResult.refund.id} recorded in double-entry ledger.
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900 space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Immutable Financial Audit Trail
              </span>
              <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-2 text-xs dark:border-slate-800 dark:bg-slate-950">
                <div className="flex items-center gap-2">
                  <span className="text-slate-500">Audit ID:</span>
                  <span className="font-mono font-bold text-brand-600 dark:text-brand-400">
                    {refundResult.audit_id}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={copyAuditId}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800"
                >
                  {copied ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-600" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      <span>Copy</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {formError && (
              <div className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300">
                {formError}
              </div>
            )}

            {/* Amount Input */}
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1.5">
                Refund Amount (INR)
              </label>
              <div className="relative rounded-md shadow-sm">
                <span className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400 font-bold">
                  ₹
                </span>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  max={(maxPaise / 100).toFixed(2)}
                  value={amountRupees}
                  onChange={(e) => setAmountRupees(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white py-2 pl-8 pr-3 text-sm text-slate-900 font-bold focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                />
              </div>
              <p className="mt-1 text-[11px] text-slate-500">
                Max refundable balance: <strong className="font-mono">{formatPaiseToINR(maxPaise)}</strong> ({maxPaise} integer paise).
              </p>
            </div>

            {/* Mandatory Reason Code Select */}
            <div>
              <ReasonCodeSelect
                context="refund"
                value={reasonCode}
                onChange={(code) => setReasonCode(code)}
                noteValue={reasonNote}
                onNoteChange={setReasonNote}
              />
            </div>

            {/* Idempotency Notice */}
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-2 text-[10px] text-slate-500 dark:border-slate-800 dark:bg-slate-950">
              <span className="font-bold">Idempotent Safe Reversal:</span> Guarded by key{" "}
              <span className="font-mono">{idempotencyKey}</span> to prevent double refund charges on network retries.
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
