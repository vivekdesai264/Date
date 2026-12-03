"use client";

import React, { useEffect, useState } from "react";
import { usePortalSession } from "@/portals/guards/PortalSessionContext";
import type { AuditLogEntry, KycQueueItem } from "@/portals/mock/portalData";
import { readAuditEntriesForRoleModule } from "@/portals/services/auditService";
import { decideKycItem, getKycQueue } from "@/portals/services/kycService";
import { Can } from "@/portals/ui/Can";
import { DataTable } from "@/portals/ui/DataTable";
import { KpiCard } from "@/portals/ui/KpiCard";
import { ReasonCodeModal } from "@/portals/ui/ReasonCodeModal";

const KYC_REASONS = [
  { code: "DIGILOCKER_OCR_MATCH", label: "OCR & issuing authority verified" },
  { code: "DOB_MISMATCH_REJECT", label: "DOB year does not match onboarding" },
  { code: "DOCUMENT_GLARE_RESUBMIT", label: "Glare/unreadable ID — request re-upload" },
] as const;

/**
 * Privacy-Preserving KYC Queue:
 * Shows Government ID OCR fields and numeric confidence scores ONLY.
 * Never renders, imports, or stores biometric camera captures or photo media.
 */
export function KycPortalView() {
  const { session, cityFilter } = usePortalSession();
  const [queue, setQueue] = useState<KycQueueItem[]>([]);
  const [auditEntries, setAuditEntries] = useState<AuditLogEntry[]>([]);
  const [decisionTarget, setDecisionTarget] = useState<{
    item: KycQueueItem;
    decision: "approved" | "rejected";
  } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setQueue(getKycQueue(session));
    setAuditEntries(readAuditEntriesForRoleModule(session, "kyc"));
  }, [session]);

  const filtered = queue.filter(
    (item) => cityFilter === "ALL" || item.city === cityFilter
  );

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Flagged Priority"
          value={filtered.filter((i) => i.status === "flagged").length}
          sublabel="Requires manual OCR review"
          accent="pink"
        />
        <KpiCard
          label="Pending Standard"
          value={filtered.filter((i) => i.status === "pending").length}
          sublabel="DigiLocker / Passport queue"
          accent="aqua"
        />
        <KpiCard
          label="Mean OCR Score"
          value={`${Math.round(
            filtered.reduce((s, i) => s + i.ocrConfidence, 0) /
              Math.max(1, filtered.length)
          )}%`}
          sublabel="No raw face media accessed"
          accent="teal"
        />
        <KpiCard
          label="Audit Decisions"
          value={auditEntries.length}
          sublabel="Append-only KYC trail"
          accent="lilac"
        />
      </div>

      <div className="rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-mist)] px-4 py-3 text-sm font-semibold text-[var(--p-ink)]">
        Biometric Privacy Guard Active: Only Government ID OCR metadata and
        confidence scores are displayed. Zero facial captures exist in this view.
      </div>

      {notice && (
        <div className="rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-sky)] px-4 py-3 text-sm font-semibold text-[var(--p-ink)]">
          {notice}
        </div>
      )}

      <DataTable
        rowKey={(r) => r.id}
        rows={filtered}
        columns={[
          {
            key: "member",
            header: "Member Ref & Initials",
            render: (r) => (
              <div>
                <p className="font-bold">
                  {r.initials} ({r.userRef})
                </p>
                <p className="text-xs text-[var(--p-slate)]">{r.city}</p>
              </div>
            ),
          },
          {
            key: "ocr",
            header: "Government ID OCR",
            render: (r) => (
              <div className="text-xs">
                <p className="font-bold">
                  {r.idType} ••••{r.last4Digits}
                </p>
                <p className="text-[var(--p-slate)]">
                  DOB {r.dobYear} · Exp {r.expiryYear} · {r.issuingAuthority}
                </p>
                {r.flagReason && (
                  <p className="mt-1 font-semibold text-[var(--p-ink)]">
                    Flag: {r.flagReason}
                  </p>
                )}
              </div>
            ),
          },
          {
            key: "scores",
            header: "OCR / Match Scores",
            render: (r) => (
              <div className="font-mono text-xs">
                <p>OCR: {r.ocrConfidence}%</p>
                <p>Match: {r.matchConfidence}%</p>
              </div>
            ),
          },
          {
            key: "status",
            header: "Status",
            render: (r) => (
              <span
                className={`rounded-[8px] px-2.5 py-1 text-xs font-bold uppercase ${
                  r.status === "flagged"
                    ? "bg-[var(--warning-soft)] text-[var(--warning)]"
                    : r.status === "approved"
                      ? "bg-[var(--success-soft)] text-[var(--success)]"
                      : r.status === "rejected"
                        ? "bg-[var(--danger-soft)] text-[var(--danger)]"
                        : "bg-[var(--sage)] text-[var(--ink)]"
                }`}
              >
                {r.status}
              </span>
            ),
          },
          {
            key: "decide",
            header: "Decision",
            render: (r) => (
              <div className="flex flex-wrap gap-2">
                <Can permission="kyc:decide">
                  <button
                    type="button"
                    onClick={() =>
                      setDecisionTarget({ item: r, decision: "approved" })
                    }
                    className="min-h-[48px] rounded-[12px] bg-[var(--lime)] px-3 text-xs font-bold text-[var(--ink)] hover:bg-[var(--lime-hover)]"
                  >
                    Approve
                  </button>
                </Can>
                <Can permission="kyc:decide">
                  <button
                    type="button"
                    onClick={() =>
                      setDecisionTarget({ item: r, decision: "rejected" })
                    }
                    className="min-h-[48px] rounded-[12px] bg-[var(--danger)] px-3 text-xs font-bold text-[var(--white)] hover:opacity-90"
                  >
                    Reject
                  </button>
                </Can>
              </div>
            ),
          },
        ]}
      />

      {/* Immutable Read-Only Audit Trail */}
      <div className="rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-white)] p-5">
        <h2 className="text-base font-bold text-[var(--p-ink)]">
          KYC Audit Trail (Append-Only, Read-Only)
        </h2>
        {auditEntries.length === 0 ? (
          <p className="mt-2 text-sm text-[var(--p-slate)]">
            Approve or reject a queued item with a reason code to record an entry.
          </p>
        ) : (
          <ul className="mt-3 space-y-2 text-sm">
            {auditEntries.map((a) => (
              <li
                key={a.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[var(--p-sky-border)] bg-[var(--p-paper)] px-3 py-2"
              >
                <span className="font-semibold">
                  {a.action} · {a.targetRef} · Reason: {a.reasonCode}
                </span>
                <span className="text-xs text-[var(--p-slate)]">
                  {a.actorId} ({a.actorRole}) · {a.createdAt.slice(0, 16)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <ReasonCodeModal
        open={Boolean(decisionTarget)}
        title={
          decisionTarget?.decision === "approved"
            ? `Approve KYC · ${decisionTarget.item.userRef}`
            : `Reject KYC · ${decisionTarget?.item.userRef ?? ""}`
        }
        description="Every KYC decision requires a reason code and appends to the immutable audit log."
        confirmLabel="Submit Decision"
        reasonOptions={KYC_REASONS}
        onCancel={() => setDecisionTarget(null)}
        onConfirm={(reasonCode, note) => {
          if (!decisionTarget) return;
          const updated = decideKycItem(
            session,
            decisionTarget.item.id,
            decisionTarget.decision,
            reasonCode,
            note
          );
          setQueue(updated);
          setAuditEntries(readAuditEntriesForRoleModule(session, "kyc"));
          setNotice(
            `KYC ${decisionTarget.decision} for ${decisionTarget.item.userRef} (${reasonCode}).`
          );
          setDecisionTarget(null);
        }}
      />
    </div>
  );
}
