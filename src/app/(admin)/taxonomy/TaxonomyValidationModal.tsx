"use client";

import React from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { CheckCircle2, AlertTriangle, XCircle } from "lucide-react";
import type { TaxonomyValidateResponse } from "@/lib/types";

interface TaxonomyValidationModalProps {
  isOpen: boolean;
  onClose: () => void;
  validationResult: TaxonomyValidateResponse | null;
  isLoading: boolean;
  onRetry: () => void;
}

export const TaxonomyValidationModal: React.FC<TaxonomyValidationModalProps> = ({
  isOpen,
  onClose,
  validationResult,
  isLoading,
  onRetry,
}) => {
  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Schema Integrity Validation"
      description="Automated pre-flight check verifying mobile discovery constraints and unique key collisions."
      size="md"
      footer={
        <div className="flex w-full items-center justify-between">
          <Button variant="outline" size="sm" onClick={onRetry} isLoading={isLoading}>
            Re-run Validation
          </Button>
          <Button variant="primary" size="sm" onClick={onClose}>
            Close
          </Button>
        </div>
      }
    >
      <div className="space-y-4 py-2">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-8 space-y-3">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
            <p className="text-xs text-slate-500">Checking category schemas and localization completeness...</p>
          </div>
        ) : validationResult?.is_valid ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 dark:border-emerald-950/60 dark:bg-emerald-950/30">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-5 w-5 text-emerald-600 mt-0.5 flex-shrink-0" />
              <div>
                <h4 className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
                  Schema Integrity Verified
                </h4>
                <p className="mt-1 text-xs text-emerald-700 dark:text-emerald-300">
                  All category keys, default labels, and mobile sorting orders satisfy production validation rules. Ready for live staging preview and publish.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 dark:border-rose-950/60 dark:bg-rose-950/30">
              <div className="flex items-start gap-3">
                <XCircle className="h-5 w-5 text-rose-600 mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="text-sm font-bold text-rose-900 dark:text-rose-200">
                    Schema Integrity Violations Detected
                  </h4>
                  <p className="mt-1 text-xs text-rose-700 dark:text-rose-300">
                    {validationResult?.errors.length || 0} error(s) must be resolved before this draft can be committed to the mobile discovery API.
                  </p>
                </div>
              </div>
            </div>

            <div className="max-h-60 overflow-y-auto space-y-2 rounded-lg border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
              {validationResult?.errors.map((err, idx) => (
                <div
                  key={idx}
                  className="flex items-start gap-2 text-xs border-b border-slate-100 pb-2 last:border-b-0 dark:border-slate-800"
                >
                  <AlertTriangle className="h-4 w-4 text-rose-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-200">
                      [{err.category}] {err.key}
                    </span>
                    <p className="text-rose-600 dark:text-rose-400 mt-0.5">{err.message}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {validationResult?.warnings && validationResult.warnings.length > 0 && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-950/60 dark:bg-amber-950/30">
            <div className="flex items-start gap-2 text-xs text-amber-800 dark:text-amber-300">
              <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-semibold">Review Notices:</p>
                <ul className="mt-1 list-disc list-inside space-y-0.5">
                  {validationResult.warnings.map((w, idx) => (
                    <li key={idx}>{w}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
