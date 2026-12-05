"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api, { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth/AuthContext";
import { hasPermission } from "@/lib/permissions";
import { formatToIST } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/ErrorState";
import { Modal } from "@/components/ui/Modal";
import { ReasonCodeSelect } from "@/components/ui/ReasonCodeSelect";
import { useToast } from "@/components/ui/Toast";
import type { ModerationAppealDetailResponse } from "@/lib/types";
import {
  ArrowLeft,
  ShieldAlert,
  Scale,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Lock,
  History,
  Copy,
  Check,
  ShieldCheck,
  HelpCircle,
  RefreshCw,
} from "lucide-react";

export default function AppealAdjudicationPage() {
  const params = useParams();
  const queryClient = useQueryClient();
  const { showToast } = useToast();
  const { role, permissions } = useAuth();

  const appealId = params.id as string;

  const canAdjudicate =
    hasPermission(permissions, "moderation:appeal:decide") ||
    role === "SENIOR_MODERATOR" ||
    role === "SUPER_ADMIN";

  // Decision Modal State
  const [decisionModalOpen, setDecisionModalOpen] = useState<boolean>(false);
  const [decisionAction, setDecisionAction] = useState<"UPHELD" | "REINSTATED">("UPHELD");
  const [reasonCode, setReasonCode] = useState<string>("");
  const [reasonNote, setReasonNote] = useState<string>("");
  const [confirmKeyword, setConfirmKeyword] = useState<string>("");
  const [formError, setFormError] = useState<string | null>(null);
  const [concurrencyError, setConcurrencyError] = useState<string | null>(null);
  const [copiedAuditId, setCopiedAuditId] = useState<boolean>(false);

  // Fetch appeal detail dossier
  const {
    data: appealData,
    isLoading,
    isError,
    error,
    refetch,
  } = useQuery<ModerationAppealDetailResponse>({
    queryKey: ["moderation", "appeal", appealId],
    queryFn: () => api.getModerationAppeal(appealId),
  });

  // Decision mutation
  const decisionMutation = useMutation({
    mutationFn: (payload: {
      action: "UPHELD" | "REINSTATED";
      reason_code: string;
      reason_note: string;
      confirm_keyword?: string;
    }) => api.submitModerationDecision(appealId, payload),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ["moderation", "appeal", appealId] });
      queryClient.invalidateQueries({ queryKey: ["moderation", "appeals"] });
      queryClient.invalidateQueries({ queryKey: ["moderation", "incidents"] });
      setDecisionModalOpen(false);
      showToast({
        title: `Appeal ${data.action}`,
        message: `Adjudication recorded with Audit ID: ${data.audit_id}`,
        type: "success",
      });
    },
    onError: (err: ApiError) => {
      if (err.status === 409) {
        setConcurrencyError(
          err.message || "This appeal was already adjudicated by another Senior Moderator.",
        );
        setDecisionModalOpen(false);
      } else {
        setFormError(err.message || "Failed to submit moderation decision.");
      }
    },
  });

  const appeal = appealData?.appeal;

  const openDecisionModal = (action: "UPHELD" | "REINSTATED") => {
    setDecisionAction(action);
    setReasonCode("");
    setReasonNote("");
    setConfirmKeyword("");
    setFormError(null);
    setConcurrencyError(null);
    setDecisionModalOpen(true);
  };

  const handleDecisionSubmit = () => {
    if (!reasonCode) {
      setFormError("A standardized justification reason code is mandatory.");
      return;
    }
    if (!reasonNote || reasonNote.trim().length < 10) {
      setFormError("Operator explanation note must be at least 10 characters long.");
      return;
    }
    if (decisionAction === "UPHELD" && confirmKeyword !== "UPHOLD") {
      setFormError('You must type "UPHOLD" exactly to confirm permanent biometric hash blacklisting.');
      return;
    }

    setFormError(null);
    decisionMutation.mutate({
      action: decisionAction,
      reason_code: reasonCode,
      reason_note: reasonNote,
      confirm_keyword: decisionAction === "UPHELD" ? confirmKeyword : undefined,
    });
  };

  const copyAudit = (id: string) => {
    navigator.clipboard.writeText(id);
    setCopiedAuditId(true);
    setTimeout(() => setCopiedAuditId(false), 2000);
  };

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto py-8 space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-60 w-full" />
      </div>
    );
  }

  if (isError || !appeal) {
    const err = error as { message?: string; code?: string; requestId?: string } | null;
    return (
      <div className="max-w-4xl mx-auto py-12">
        <ErrorState
          title="Appeal Dossier Unavailable"
          message={err?.message || `Moderation appeal dossier ${appealId} not found`}
          code={err?.code}
          requestId={err?.requestId}
          onRetry={() => refetch()}
        />
        <div className="mt-4 text-center">
          <Link href="/moderation">
            <Button variant="outline" size="sm">
              Back to Moderation Feed
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto animate-fadeIn pb-12">
      {/* ── Breadcrumb & Top Bar ────────────────────────────────────────── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Link href="/moderation">
            <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}>
              Back to Feed
            </Button>
          </Link>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-extrabold tracking-tight text-slate-900 dark:text-white">
                Appeal Adjudication: {appeal.id}
              </h1>
              {appeal.status === "PENDING" && (
                <Badge variant="warning" size="sm" dot>
                  PENDING REVIEW
                </Badge>
              )}
              {appeal.status === "UPHELD" && (
                <Badge variant="danger" size="sm">
                  UPHELD (PERMANENT BLACKLIST)
                </Badge>
              )}
              {appeal.status === "REINSTATED" && (
                <Badge variant="success" size="sm">
                  REINSTATED (FALSE POSITIVE)
                </Badge>
              )}
            </div>
            <p className="text-xs text-slate-500 font-mono mt-0.5">
              Hashed Subject ID: {appeal.user_id_hash} • Submitted: {formatToIST(appeal.submitted_at)}
            </p>
          </div>
        </div>

        {/* Action Controls for Senior Moderator */}
        {appeal.status === "PENDING" && canAdjudicate && (
          <div className="flex items-center gap-2">
            <Button
              variant="danger"
              size="sm"
              onClick={() => openDecisionModal("UPHELD")}
              leftIcon={<XCircle className="h-4 w-4" />}
            >
              Uphold Ban
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => openDecisionModal("REINSTATED")}
              leftIcon={<CheckCircle2 className="h-4 w-4" />}
            >
              Reinstate Account
            </Button>
          </div>
        )}
      </div>

      {/* ── 409 Double-Decision Conflict Banner ──────────────────────────── */}
      {concurrencyError && (
        <div className="rounded-xl border border-rose-300 bg-rose-50 p-4 dark:border-rose-900 dark:bg-rose-950/40">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-rose-600 mt-0.5 flex-shrink-0" />
            <div>
              <h4 className="text-sm font-bold text-rose-900 dark:text-rose-200">
                Concurrent Adjudication Notice
              </h4>
              <p className="text-xs text-rose-700 dark:text-rose-300 mt-0.5">{concurrencyError}</p>
              <Button
                variant="outline"
                size="sm"
                className="mt-2"
                onClick={() => refetch()}
                leftIcon={<RefreshCw className="h-3 w-3" />}
              >
                Reload Updated Appeal
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ── Strict Privacy Notice ────────────────────────────────────────── */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-brand-600 flex-shrink-0" />
          <span>
            <strong className="text-slate-800 dark:text-slate-200">Strict Privacy Boundary:</strong> In compliance with
            non-negotiable safety standards, operator access is restricted to anonymized incident telemetry and user-submitted
            text. No original chat transcripts or biometrics are loaded.
          </span>
        </div>
        <span className="font-mono text-[10px] text-slate-400">Zero Raw Media</span>
      </div>

      {/* ── 1. Anonymized Trigger Incident Metadata ─────────────────────── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <ShieldAlert className="h-4 w-4 text-brand-600" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              Automated Classifier Trigger Metadata
            </h2>
          </div>
          <span className="font-mono text-xs font-semibold text-slate-500">
            Incident: {appeal.incident_metadata.id}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950 space-y-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Trigger Source
            </span>
            <div className="flex items-center gap-1.5">
              <Badge
                variant={appeal.incident_metadata.source === "NLP_TEXT" ? "brand" : "warning"}
                size="sm"
              >
                {appeal.incident_metadata.source}
              </Badge>
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950 space-y-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Confidence Score
            </span>
            <p className="font-mono text-base font-extrabold text-slate-900 dark:text-white">
              {appeal.incident_metadata.confidence_score.toFixed(2)}{" "}
              <span className="text-xs font-normal text-slate-500">
                ({Math.round(appeal.incident_metadata.confidence_score * 100)}%)
              </span>
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950 space-y-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Model Version
            </span>
            <p className="font-mono text-xs font-semibold text-slate-800 dark:text-slate-200">
              {appeal.incident_metadata.model_version}
            </p>
          </div>

          <div className="rounded-xl bg-slate-50 p-3 dark:bg-slate-950 space-y-1">
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              Auto-Ban Executed
            </span>
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
              {formatToIST(appeal.incident_metadata.auto_ban_timestamp)}
            </p>
          </div>
        </div>
      </div>

      {/* ── 2. User-Submitted Appeal Statement ───────────────────────────── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Scale className="h-4 w-4 text-brand-600" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-white">
              User Appeal Submission Statement
            </h2>
          </div>
          {appeal.is_sensitive && (
            <Badge variant="warning" size="sm">
              Flagged as Sensitive
            </Badge>
          )}
        </div>

        <div className="rounded-xl border border-slate-100 bg-slate-50 p-4 text-sm text-slate-800 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-200 leading-relaxed font-sans">
          &ldquo;{appeal.appeal_statement}&rdquo;
        </div>

        <p className="text-[11px] text-slate-400">
          Submitted directly by user hash <span className="font-mono">{appeal.user_id_hash}</span> during account suspension appeal screen.
        </p>
      </div>

      {/* ── 3. Chronological Incident & Appeal Timeline ─────────────────── */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-3 dark:border-slate-800">
          <History className="h-4 w-4 text-brand-600" />
          <h2 className="text-sm font-bold text-slate-900 dark:text-white">
            Audit History Timeline
          </h2>
        </div>

        <div className="relative pl-6 space-y-6 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200 dark:before:bg-slate-800">
          {appeal.history_timeline.map((event, idx) => (
            <div key={idx} className="relative space-y-1">
              <span className="absolute -left-[1.85rem] top-1 h-3 w-3 rounded-full border-2 border-white bg-brand-500 shadow-xs dark:border-slate-900" />
              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-900 dark:text-white">
                  {event.event}
                </span>
                <span className="text-[10px] text-slate-400 font-mono">
                  {formatToIST(event.timestamp)}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400">{event.description}</p>
              <p className="text-[10px] text-slate-400">Actor: {event.actor}</p>
            </div>
          ))}
        </div>
      </div>

      {/* ── 4. Existing Decision Record (if already adjudicated) ─────────── */}
      {appeal.decision && (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-5 dark:border-emerald-950/60 dark:bg-emerald-950/30 space-y-3">
          <div className="flex items-center justify-between border-b border-emerald-200/60 pb-3 dark:border-emerald-900/60">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
              <h3 className="text-sm font-bold text-emerald-950 dark:text-emerald-200">
                Official Senior Moderator Adjudication Record
              </h3>
            </div>
            <Badge variant={appeal.decision.action === "UPHELD" ? "danger" : "success"} size="sm">
              {appeal.decision.action}
            </Badge>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 text-xs">
            <div>
              <span className="text-slate-500">Adjudicated By:</span>
              <p className="font-semibold text-slate-900 dark:text-white">
                {appeal.decision.operator_name} (Senior Moderator)
              </p>
            </div>
            <div>
              <span className="text-slate-500">Decided At:</span>
              <p className="font-medium text-slate-900 dark:text-white">
                {formatToIST(appeal.decision.decided_at)}
              </p>
            </div>
            <div>
              <span className="text-slate-500">Reason Code:</span>
              <p className="font-mono font-bold text-brand-700 dark:text-brand-300">
                {appeal.decision.reason_code}
              </p>
            </div>
            <div>
              <span className="text-slate-500">Immutable Audit ID:</span>
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-slate-900 dark:text-white">
                  {appeal.decision.audit_id}
                </span>
                <button
                  type="button"
                  onClick={() => copyAudit(appeal.decision?.audit_id || "")}
                  className="text-slate-500 hover:text-slate-800"
                  title="Copy Audit ID"
                >
                  {copiedAuditId ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>
          </div>

          <div className="pt-2 border-t border-emerald-200/60 dark:border-emerald-900/60 text-xs">
            <span className="text-slate-500">Adjudication Rationale Note:</span>
            <p className="mt-1 text-slate-800 dark:text-slate-200 font-sans italic">
              &ldquo;{appeal.decision.reason_note}&rdquo;
            </p>
          </div>
        </div>
      )}

      {/* ── Adjudication Decision Modal ─────────────────────────────────── */}
      <Modal
        isOpen={decisionModalOpen}
        onClose={() => setDecisionModalOpen(false)}
        title={decisionAction === "UPHELD" ? "Uphold Account Ban" : "Reinstate Account (False Positive)"}
        description={
          decisionAction === "UPHELD"
            ? "Confirm permanent 512-d biometric hash blacklisting. The user will be permanently barred from accessing the platform."
            : "Restore account access and mark automated classifier detection as a false positive."
        }
        size="md"
        footer={
          <div className="flex w-full items-center justify-between">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setDecisionModalOpen(false)}
              disabled={decisionMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              variant={decisionAction === "UPHELD" ? "danger" : "primary"}
              size="sm"
              onClick={handleDecisionSubmit}
              isLoading={decisionMutation.isPending}
            >
              Confirm Adjudication
            </Button>
          </div>
        }
      >
        <div className="space-y-4 py-2 text-sm">
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-xs text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300">
              {formError}
            </div>
          )}

          {decisionAction === "UPHELD" && (
            <div className="rounded-xl border border-rose-300 bg-rose-50/80 p-3.5 text-xs text-rose-900 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-200 space-y-2">
              <div className="flex items-center gap-2 font-bold">
                <AlertTriangle className="h-4 w-4 text-rose-600 flex-shrink-0" />
                <span>IRREVERSIBLE ACTION: Permanent Biometric Blacklisting</span>
              </div>
              <p>
                Upholding this ban will permanently write the user&apos;s 512-dimensional facial vector hash to the
                platform blacklist. The user can never register a new companion profile or diner account with this face.
              </p>
              <div className="pt-2">
                <label className="block font-semibold text-rose-900 dark:text-rose-200 mb-1">
                  Type <span className="font-mono bg-rose-200 px-1 py-0.5 rounded text-rose-950">UPHOLD</span> to confirm:
                </label>
                <input
                  type="text"
                  value={confirmKeyword}
                  onChange={(e) => setConfirmKeyword(e.target.value)}
                  placeholder='Type "UPHOLD"'
                  className="w-full rounded-md border border-rose-300 bg-white p-2 text-xs font-mono font-bold tracking-wider text-rose-950 placeholder:text-rose-300 focus:outline-none focus:ring-2 focus:ring-rose-500"
                />
              </div>
            </div>
          )}

          {/* Mandatory Reason Code Selection */}
          <div>
            <ReasonCodeSelect
              context="appeal"
              value={reasonCode}
              onChange={(code) => setReasonCode(code)}
              noteValue={reasonNote}
              onNoteChange={setReasonNote}
              error={!reasonCode && formError ? "Reason code is mandatory" : undefined}
            />
          </div>

          <div className="flex items-center gap-2 text-[11px] text-slate-500">
            <HelpCircle className="h-3.5 w-3.5 text-slate-400" />
            <span>This decision generates an immutable audit record tied to your Senior Moderator identity.</span>
          </div>
        </div>
      </Modal>
    </div>
  );
}
