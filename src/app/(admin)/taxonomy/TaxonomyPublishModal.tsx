"use client";

import React, { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { ReasonCodeSelect } from "@/components/ui/ReasonCodeSelect";
import { CheckCircle2, ShieldAlert, ArrowRight, Copy, Check } from "lucide-react";
import type { TaxonomyPublishResponse } from "@/lib/types";

interface TaxonomyPublishModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentVersion: string;
  baseEtag: string;
  onConfirmPublish: (reasonCode: string, reasonNote?: string) => Promise<TaxonomyPublishResponse>;
}

export const TaxonomyPublishModal: React.FC<TaxonomyPublishModalProps> = ({
  isOpen,
  onClose,
  currentVersion,
  onConfirmPublish,
}) => {
  const [reasonCode, setReasonCode] = useState<string>("");
  const [reasonNote, setReasonNote] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [publishedResult, setPublishedResult] = useState<TaxonomyPublishResponse | null>(null);
  const [copied, setCopied] = useState<boolean>(false);

  const nextVersionNum = (parseFloat(currentVersion.replace("v", "")) + 0.1).toFixed(1);
  const targetVersion = `v${nextVersionNum}`;

  const handlePublish = async () => {
    if (!reasonCode) {
      setError("You must select a standardized justification reason code.");
      return;
    }

    try {
      setIsSubmitting(true);
      setError(null);
      const res = await onConfirmPublish(reasonCode, reasonNote);
      setPublishedResult(res);
    } catch (err) {
      const e = err as { message?: string };
      setError(e.message || "Failed to publish taxonomy changes.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setReasonCode("");
    setReasonNote("");
    setError(null);
    setPublishedResult(null);
    onClose();
  };

  const copyAuditId = () => {
    if (publishedResult?.audit_id) {
      navigator.clipboard.writeText(publishedResult.audit_id);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={publishedResult ? "Taxonomy Published Successfully" : "Publish Dynamic Taxonomy Changes"}
      description={
        publishedResult
          ? "The new taxonomy version has been committed and broadcast to the live mobile discovery API."
          : "Commit your draft changes to production. This action will immediately update mobile discovery tags."
      }
      size="md"
      footer={
        publishedResult ? (
          <Button variant="primary" size="sm" onClick={handleClose}>
            Done
          </Button>
        ) : (
          <div className="flex w-full items-center justify-between">
            <Button variant="outline" size="sm" onClick={handleClose} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handlePublish}
              isLoading={isSubmitting}
            >
              Confirm &amp; Publish
            </Button>
          </div>
        )
      }
    >
      <div className="space-y-4 py-2 text-sm">
        {publishedResult ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-950/60 dark:bg-emerald-950/30">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-5 w-5 text-emerald-600 mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
                    Live Release Committed: {publishedResult.new_version}
                  </h4>
                  <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-300">
                    Mobile clients will reflect the updated gender identities, pronouns, and interests without requiring an App Store release.
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 dark:border-slate-800 dark:bg-slate-900 space-y-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Immutable Operator Audit Trail
              </span>
              <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white p-2 text-xs dark:border-slate-800 dark:bg-slate-950">
                <div className="flex items-center gap-2">
                  <span className="text-slate-500">Audit ID:</span>
                  <span className="font-mono font-bold text-brand-600 dark:text-brand-400">
                    {publishedResult.audit_id}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={copyAuditId}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800 dark:hover:text-slate-200"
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
              <div className="flex justify-between text-xs text-slate-500">
                <span>Timestamp:</span>
                <span>{new Date(publishedResult.published_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST</span>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Version Bump Pill */}
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900">
              <div>
                <span className="text-xs text-slate-500">Target Version Bump:</span>
                <div className="mt-0.5 flex items-center gap-2 text-sm font-extrabold text-slate-900 dark:text-white">
                  <span className="font-mono">{currentVersion}</span>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-400" />
                  <span className="font-mono text-brand-600 dark:text-brand-400">{targetVersion}</span>
                </div>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-semibold uppercase text-slate-400">Release Scope</span>
                <p className="text-xs font-medium text-slate-700 dark:text-slate-300">Zero-Downtime Live Push</p>
              </div>
            </div>

            {/* Mandatory Reason Code Select */}
            <div className="space-y-1">
              <ReasonCodeSelect
                context="taxonomy"
                value={reasonCode}
                onChange={(code) => {
                  setReasonCode(code);
                  setError(null);
                }}
                noteValue={reasonNote}
                onNoteChange={setReasonNote}
                error={error || undefined}
              />
            </div>

            {/* Safety Warning */}
            <div className="flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/70 p-3 text-xs text-amber-800 dark:border-amber-900/40 dark:bg-amber-950/40 dark:text-amber-300">
              <ShieldAlert className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
              <span>
                Every state-changing taxonomy publication creates an immutable audit record permanently tied to your operator ID.
              </span>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
