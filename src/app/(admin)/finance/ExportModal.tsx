"use client";

import React, { useState, useEffect, useRef } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import api, { ApiError } from "@/lib/api";
import { Download, FileText, CheckCircle2, AlertTriangle, Loader2 } from "lucide-react";
import type { ExportJobResponse } from "@/lib/types";

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({ isOpen, onClose }) => {
  const today = new Date().toISOString().split("T")[0];
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];

  const [startDate, setStartDate] = useState<string>(thirtyDaysAgo);
  const [endDate, setEndDate] = useState<string>(today);
  const [status, setStatus] = useState<"IDLE" | "STARTING" | "POLLING" | "COMPLETED" | "FAILED">("IDLE");
  const [jobInfo, setJobInfo] = useState<ExportJobResponse | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const pollTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (isOpen) {
      setStartDate(thirtyDaysAgo);
      setEndDate(today);
      setStatus("IDLE");
      setJobInfo(null);
      setErrorMessage(null);
    } else {
      if (pollTimerRef.current) {
        clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    }

    return () => {
      if (pollTimerRef.current) {
        clearInterval(pollTimerRef.current);
      }
    };
  }, [isOpen]);

  const startExport = async () => {
    setStatus("STARTING");
    setErrorMessage(null);

    try {
      const response = await api.createFinanceExportJob({
        start_date: startDate,
        end_date: endDate,
        format: "CSV",
      });

      setJobInfo(response);

      if (response.status === "COMPLETED") {
        setStatus("COMPLETED");
        return;
      }

      setStatus("POLLING");

      // Begin polling
      const pollJob = async () => {
        try {
          const statusRes = await api.getFinanceExportJob(response.job_id);
          setJobInfo(statusRes);

          if (statusRes.status === "COMPLETED") {
            setStatus("COMPLETED");
            if (pollTimerRef.current) {
              clearInterval(pollTimerRef.current);
              pollTimerRef.current = null;
            }
          } else if (statusRes.status === "FAILED") {
            setStatus("FAILED");
            setErrorMessage("Ledger export generation failed on backend service.");
            if (pollTimerRef.current) {
              clearInterval(pollTimerRef.current);
              pollTimerRef.current = null;
            }
          }
        } catch (err: unknown) {
          const apiErr = err as ApiError;
          setStatus("FAILED");
          setErrorMessage(apiErr?.message || "Failed checking export job status.");
          if (pollTimerRef.current) {
            clearInterval(pollTimerRef.current);
            pollTimerRef.current = null;
          }
        }
      };

      pollTimerRef.current = setInterval(pollJob, 1000);
      // Run once immediately
      await pollJob();
    } catch (err: unknown) {
      const apiErr = err as ApiError;
      setStatus("FAILED");
      setErrorMessage(apiErr?.message || "Unable to initiate export job.");
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Export Reconciliation Ledger (CSV)"
      size="md"
    >
      <div className="space-y-5">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Generate an asynchronous double-entry transaction ledger export containing all settlement legs, escrow splits, and Razorpay transaction identifiers.
        </p>

        {status === "IDLE" && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                  Start Date
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-700 dark:text-slate-300 mb-1">
                  End Date
                </label>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                />
              </div>
            </div>

            <div className="p-3 bg-slate-50 dark:bg-slate-800/60 rounded-lg border border-slate-200 dark:border-slate-700 text-xs text-slate-600 dark:text-slate-400 flex items-center gap-2">
              <FileText className="w-4 h-4 text-indigo-500 shrink-0" />
              <span>Format: <strong>RFC-4180 CSV</strong> (Integer paise converted to exact INR, UTC & IST timestamps)</span>
            </div>

            <div className="flex justify-end gap-3 pt-3">
              <Button variant="secondary" onClick={onClose}>
                Cancel
              </Button>
              <Button onClick={startExport}>
                Generate Export
              </Button>
            </div>
          </div>
        )}

        {(status === "STARTING" || status === "POLLING") && (
          <div className="py-6 flex flex-col items-center justify-center text-center space-y-4">
            <Loader2 className="w-8 h-8 text-indigo-600 animate-spin" />
            <div>
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Compiling ledger transactions...
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Processing double-entry legs and Razorpay reconciliation data.
              </p>
            </div>

            <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-2.5 overflow-hidden">
              <div
                className="bg-indigo-600 h-2.5 rounded-full transition-all duration-300"
                style={{ width: `${jobInfo?.progress_percentage ?? 25}%` }}
              />
            </div>
            <span className="text-xs font-mono text-slate-500">
              {jobInfo?.progress_percentage ?? 25}% completed
            </span>
          </div>
        )}

        {status === "COMPLETED" && (
          <div className="py-4 space-y-4">
            <div className="p-4 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-lg flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">
                  Reconciliation CSV Ready
                </p>
                <p className="text-xs text-emerald-700 dark:text-emerald-400 mt-0.5">
                  Export successfully generated. Available for download for 24 hours.
                </p>
                {jobInfo?.expires_at && (
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-2">
                    Expires at: {new Date(jobInfo.expires_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })} IST
                  </p>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button variant="secondary" onClick={onClose}>
                Close
              </Button>
              {jobInfo?.download_url && (
                <a
                  href={jobInfo.download_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white shadow-sm transition-colors"
                >
                  <Download className="w-4 h-4" />
                  Download Reconciliation CSV
                </a>
              )}
            </div>
          </div>
        )}

        {status === "FAILED" && (
          <div className="py-4 space-y-4">
            <div className="p-4 bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 rounded-lg flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-rose-900 dark:text-rose-200">
                  Export Generation Failed
                </p>
                <p className="text-xs text-rose-700 dark:text-rose-400 mt-0.5">
                  {errorMessage || "An unexpected error occurred during report generation."}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <Button variant="secondary" onClick={onClose}>
                Close
              </Button>
              <Button onClick={startExport}>
                Retry Generation
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
};
