"use client";

import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2, FileCheck2, ShieldAlert, XCircle } from "lucide-react";
import { can } from "@/portals/auth/permissions";
import { usePortalSession } from "@/portals/guards/PortalSessionContext";
import type { AuditLogEntry, KycQueueItem } from "@/portals/mock/portalData";
import { readAuditEntriesForRoleModule } from "@/portals/services/auditService";
import { decideKycItem, getKycQueue } from "@/portals/services/kycService";
import { ReasonCodeModal } from "@/portals/ui/ReasonCodeModal";
import {
  AdminEmptyState,
  AdminKpiStrip,
  AdminPageHeader,
  AdminReadOnlyButton,
  AdminSkeleton,
  AdminTable,
  AdminToastStack,
  formatIstTimestamp,
  type AdminToast,
} from "@/components/admin/AdminPrimitives";
import {
  appendAdminNotification,
  readAdminDensity,
  writeAdminDensity,
  type AdminDensity,
} from "@/components/admin/adminStorage";

export function KycPortalView() {
  const { session, cityFilter } = usePortalSession();
  const [queue, setQueue] = useState<KycQueueItem[]>([]);
  const [auditEntries, setAuditEntries] = useState<AuditLogEntry[]>([]);
  const [statusFilter, setStatusFilter] = useState<
    "open" | "all" | KycQueueItem["status"]
  >("open");
  const [idTypeFilter, setIdTypeFilter] = useState<string>("all");
  const [maxConfidencePct, setMaxConfidencePct] = useState<number>(100);
  const [density, setDensity] = useState<AdminDensity>("comfortable");

  const [activeRowIndex, setActiveRowIndex] = useState<number>(0);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [modalTarget, setModalTarget] = useState<{
    item: KycQueueItem;
    decision: "approved" | "rejected";
  } | null>(null);
  const [toasts, setToasts] = useState<AdminToast[]>([]);

  function pushToast(message: string) {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [{ id, message }, ...prev].slice(0, 3));
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }

  useEffect(() => {
    setDensity(readAdminDensity());
  }, []);

  useEffect(() => {
    if (!session) return;
    const loaded = getKycQueue(session);
    setQueue(loaded);
    setAuditEntries(readAuditEntriesForRoleModule(session, "kyc"));
    if (loaded.length > 0 && !selectedId) {
      setSelectedId(loaded[0].id);
    }
  }, [session, selectedId]);

  const cityRows = useMemo(
    () =>
      queue.filter((i) => cityFilter === "ALL" || i.city === cityFilter),
    [queue, cityFilter]
  );

  const filtered = useMemo(() => {
    return cityRows.filter((item) => {
      if (statusFilter === "open") {
        if (item.status !== "flagged" && item.status !== "pending") return false;
      } else if (statusFilter !== "all" && item.status !== statusFilter) {
        return false;
      }
      if (idTypeFilter !== "all" && item.idType !== idTypeFilter) return false;
      const minFieldPct = Math.round(
        Math.min(item.ocrConfidence, item.matchConfidence) * 100
      );
      if (minFieldPct > maxConfidencePct) return false;
      return true;
    });
  }, [cityRows, statusFilter, idTypeFilter, maxConfidencePct]);

  useEffect(() => {
    setActiveRowIndex((idx) =>
      filtered.length === 0 ? 0 : Math.min(idx, filtered.length - 1)
    );
    if (filtered.length > 0 && !filtered.some((i) => i.id === selectedId)) {
      setSelectedId(filtered[0].id);
    }
  }, [filtered, selectedId]);

  const selectedItem = useMemo(
    () =>
      filtered.find((i) => i.id === selectedId) ??
      filtered[activeRowIndex] ??
      null,
    [filtered, selectedId, activeRowIndex]
  );

  useEffect(() => {
    function handleKeys(e: KeyboardEvent) {
      if (!session || modalTarget) return;
      const tag = (document.activeElement?.tagName ?? "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      const k = e.key.toLowerCase();
      if (k === "j" && filtered.length > 0) {
        e.preventDefault();
        const nextIdx = Math.min(filtered.length - 1, activeRowIndex + 1);
        setActiveRowIndex(nextIdx);
        setSelectedId(filtered[nextIdx].id);
      } else if (k === "k" && filtered.length > 0) {
        e.preventDefault();
        const nextIdx = Math.max(0, activeRowIndex - 1);
        setActiveRowIndex(nextIdx);
        setSelectedId(filtered[nextIdx].id);
      } else if (
        (k === "a" || k === "r") &&
        selectedItem &&
        can(session, "kyc:decide") &&
        (selectedItem.status === "pending" || selectedItem.status === "flagged")
      ) {
        e.preventDefault();
        setModalTarget({
          item: selectedItem,
          decision: k === "a" ? "approved" : "rejected",
        });
      }
    }
    window.addEventListener("keydown", handleKeys);
    return () => window.removeEventListener("keydown", handleKeys);
  }, [session, filtered, activeRowIndex, selectedItem, modalTarget]);

  if (!session) return <AdminSkeleton rows={4} />;

  const flaggedCount = cityRows.filter((i) => i.status === "flagged").length;
  const openCount = cityRows.filter(
    (i) => i.status === "flagged" || i.status === "pending"
  ).length;
  const approvedCount = cityRows.filter((i) => i.status === "approved").length;
  const avgMatchPct =
    cityRows.length === 0
      ? 0
      : Math.round(
          (cityRows.reduce((s, r) => s + r.matchConfidence, 0) /
            cityRows.length) *
            100
        );

  function handleDecisionConfirm(reasonCode: string, note: string) {
    if (!session || !modalTarget) return;
    const next = decideKycItem(
      session,
      modalTarget.item.id,
      modalTarget.decision,
      reasonCode,
      note
    );
    setQueue(next);
    setAuditEntries(readAuditEntriesForRoleModule(session, "kyc"));
    appendAdminNotification({
      title: `KYC ${modalTarget.decision} for ${modalTarget.item.userRef}`,
      detail: `${modalTarget.item.idType} **${modalTarget.item.last4Digits} · ${reasonCode}`,
      timeLabel: "Just now",
      href: "/admin/kyc",
    });
    pushToast(
      `KYC ${modalTarget.item.id} marked ${modalTarget.decision} (${reasonCode}).`
    );
    setModalTarget(null);
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Digilocker OCR & Biometric Privacy Guard"
        title="KYC Verification Queue"
        purpose="Inspect masked government ID OCR metadata and automated confidence scores without storing facial camera captures."
      />

      <AdminKpiStrip
        items={[
          {
            label: "Open Review Queue",
            value: openCount,
            meta: "Flagged items prioritized first",
            highlight: openCount > 0,
            tone: openCount > 0 ? "warning" : "positive",
          },
          {
            label: "OCR / DOB Warnings",
            value: flaggedCount,
            meta: "Requires manual ID field check",
            tone: flaggedCount > 0 ? "negative" : "default",
          },
          {
            label: "Verified Cohort",
            value: approvedCount,
            meta: "Cleared for active matchmaking",
            tone: "positive",
          },
          {
            label: "Avg Match Score",
            value: `${avgMatchPct}%`,
            meta: "Hardware enclave match certainty",
          },
        ]}
      />

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] p-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["open", `Open (${openCount})`],
              ["flagged", `Flagged (${flaggedCount})`],
              ["approved", `Approved (${approvedCount})`],
              ["rejected", "Rejected"],
              ["all", "All"],
            ] as const
          ).map(([k, label]) => (
            <button
              key={k}
              type="button"
              onClick={() => setStatusFilter(k)}
              className={`rounded-[8px] px-3 py-1.5 text-xs font-semibold ${
                statusFilter === k
                  ? "bg-[var(--a-ink)] text-[var(--a-on-ink)]"
                  : "bg-[var(--a-canvas)] text-[var(--a-text-2)] hover:bg-[var(--a-tint-2)]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          <select
            aria-label="Filter ID type"
            value={idTypeFilter}
            onChange={(e) => setIdTypeFilter(e.target.value)}
            className="rounded-[8px] border border-[var(--a-line)] bg-[var(--a-canvas)] px-2.5 py-1.5"
          >
            <option value="all">All ID Types</option>
            <option value="Aadhaar">Aadhaar</option>
            <option value="PAN">PAN</option>
            <option value="Passport">Passport</option>
            <option value="Driving Licence">Driving Licence</option>
          </select>

          <label className="flex items-center gap-2 text-xs text-[var(--a-text-2)]">
            <span>Max Confidence &le; {maxConfidencePct}%</span>
            <input
              type="range"
              min={50}
              max={100}
              step={5}
              value={maxConfidencePct}
              onChange={(e) => setMaxConfidencePct(Number(e.target.value))}
              className="w-24 accent-[var(--a-ink)]"
            />
          </label>
        </div>
      </div>

      {/* 7 / 5 Queue & OCR Inspection Split Pane */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7">
          <AdminTable
            rows={filtered}
            rowKey={(r) => r.id}
            density={density}
            onToggleDensity={() => {
              const next = density === "compact" ? "comfortable" : "compact";
              setDensity(next);
              writeAdminDensity(next);
            }}
            activeRowIndex={activeRowIndex}
            onRowClick={(row, idx) => {
              setActiveRowIndex(idx);
              setSelectedId(row.id);
            }}
            emptyActionLabel="Show all KYC records"
            onEmptyAction={() => {
              setStatusFilter("all");
              setIdTypeFilter("all");
              setMaxConfidencePct(100);
            }}
            columns={[
              {
                key: "user",
                header: "Member & City",
                sortValue: (r) => r.userRef,
                render: (r) => (
                  <div>
                    <p className="font-mono text-xs font-semibold text-[var(--a-ink)]">
                      {r.initials} · {r.userRef}
                    </p>
                    <p className="text-[11px] text-[var(--a-text-2)]">
                      {r.city}
                    </p>
                  </div>
                ),
              },
              {
                key: "doc",
                header: "Document",
                sortValue: (r) => r.idType,
                render: (r) => (
                  <div>
                    <p className="text-xs font-medium text-[var(--a-ink)]">
                      {r.idType} (**{r.last4Digits})
                    </p>
                    <p className="text-[11px] text-[var(--a-text-2)]">
                      DOB {r.dobYear}
                    </p>
                  </div>
                ),
              },
              {
                key: "scores",
                header: "OCR / Match",
                alignRight: true,
                sortValue: (r) => Math.min(r.ocrConfidence, r.matchConfidence),
                render: (r) => (
                  <span
                    className={`tabular-nums text-xs font-semibold ${
                      Math.min(r.ocrConfidence, r.matchConfidence) < 0.78
                        ? "text-[var(--a-neg)]"
                        : "text-[var(--a-pos)]"
                    }`}
                  >
                    {Math.round(r.ocrConfidence * 100)}% /{" "}
                    {Math.round(r.matchConfidence * 100)}%
                  </span>
                ),
              },
              {
                key: "status",
                header: "Status",
                sortValue: (r) => r.status,
                render: (r) => (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                      r.status === "flagged"
                        ? "bg-[var(--a-neg-bg)] text-[var(--a-neg)]"
                        : r.status === "pending"
                          ? "bg-[var(--a-warn-bg)] text-[var(--a-warn)]"
                          : r.status === "approved"
                            ? "bg-[var(--a-pos-bg)] text-[var(--a-pos)]"
                            : "bg-[var(--a-tint)] text-[var(--a-text-2)]"
                    }`}
                  >
                    {r.status}
                  </span>
                ),
              },
            ]}
          />
        </div>

        {/* Right 5 cols: Side OCR Inspection Split Pane */}
        <div className="lg:col-span-5">
          {!selectedItem ? (
            <AdminEmptyState
              title="Select a verification submission"
              description="Choose any row from the KYC queue or press J / K to inspect masked OCR metadata."
            />
          ) : (
            <div className="rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] p-5 shadow-[var(--a-shadow)] space-y-4">
              <div className="flex items-start justify-between gap-2 border-b border-[var(--a-line)] pb-3">
                <div>
                  <p className="font-mono text-xs text-[var(--a-text-2)]">
                    {selectedItem.id} · {selectedItem.userRef}
                  </p>
                  <h3 className="mt-0.5 text-base font-semibold text-[var(--a-ink)]">
                    {selectedItem.initials} — {selectedItem.idType}
                  </h3>
                  <p className="tabular-nums text-[11px] text-[var(--a-text-2)]">
                    Submitted {formatIstTimestamp(selectedItem.submittedAt)}
                  </p>
                </div>
                <span className="rounded-full border border-[var(--a-line)] bg-[var(--a-tint)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--a-ink)]">
                  {selectedItem.status}
                </span>
              </div>

              {selectedItem.flagReason ? (
                <div className="rounded-[10px] border border-[var(--a-warn)] bg-[var(--a-warn-bg)] p-3 text-xs text-[var(--a-warn)]">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <ShieldAlert className="h-4 w-4" />
                    Automated Flag Reason
                  </div>
                  <p className="mt-1">{selectedItem.flagReason}</p>
                </div>
              ) : null}

              <div className="rounded-[10px] border border-[var(--a-line)] bg-[var(--a-canvas)] p-3.5 text-xs space-y-2">
                <div className="flex items-center gap-1.5 font-semibold text-[var(--a-ink)]">
                  <FileCheck2 className="h-4 w-4 text-[var(--a-pos)]" />
                  Masked OCR Metadata
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--a-text-2)]">Issuing Authority</span>
                  <span className="font-medium text-right">
                    {selectedItem.issuingAuthority}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--a-text-2)]">Masked Suffix</span>
                  <code className="font-semibold">**{selectedItem.last4Digits}</code>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--a-text-2)]">Birth / Expiry Year</span>
                  <span className="tabular-nums font-semibold">
                    {selectedItem.dobYear} / {selectedItem.expiryYear}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--a-text-2)]">OCR Field Confidence</span>
                  <span className="tabular-nums font-semibold">
                    {Math.round(selectedItem.ocrConfidence * 100)}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--a-text-2)]">Enclave Match Score</span>
                  <span className="tabular-nums font-semibold">
                    {Math.round(selectedItem.matchConfidence * 100)}%
                  </span>
                </div>
              </div>

              <p className="rounded-[8px] border border-[var(--a-line)] bg-[var(--a-tint)] px-3 py-2 text-[11px] text-[var(--a-text-2)]">
                Privacy Lock: Camera captures remain exclusively in hardware
                enclave storage and are never exposed to admin queues.
              </p>

              {(selectedItem.status === "pending" ||
                selectedItem.status === "flagged") &&
                (can(session, "kyc:decide") ? (
                  <div className="flex gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        setModalTarget({
                          item: selectedItem,
                          decision: "approved",
                        })
                      }
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[8px] bg-[var(--a-pos)] px-3 py-2.5 text-xs font-semibold text-[var(--a-on-ink)]"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Approve (A)
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setModalTarget({
                          item: selectedItem,
                          decision: "rejected",
                        })
                      }
                      className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-[8px] bg-[var(--a-neg)] px-3 py-2.5 text-xs font-semibold text-[var(--a-on-ink)]"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      Reject (R)
                    </button>
                  </div>
                ) : (
                  <AdminReadOnlyButton label="Decide KYC Item" />
                ))}
            </div>
          )}
        </div>
      </div>

      {/* Immutable Audit Trail */}
      <div className="rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] p-5 shadow-[var(--a-shadow)]">
        <h3 className="text-sm font-semibold text-[var(--a-ink)]">
          Recent KYC Decisions (Append-Only Audit Trail)
        </h3>
        <div className="mt-3 space-y-2 text-xs">
          {auditEntries.length === 0 ? (
            <p className="text-[var(--a-text-2)]">
              Approve or reject any submission above to record an immutable audit entry.
            </p>
          ) : (
            auditEntries.slice(0, 6).map((entry) => (
              <div
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[var(--a-line)] bg-[var(--a-canvas)] px-3 py-2"
              >
                <div>
                  <span className="font-semibold text-[var(--a-ink)]">
                    {entry.action}
                  </span>{" "}
                  · <code className="text-[11px]">{entry.targetRef}</code>
                </div>
                <span className="tabular-nums text-[11px] text-[var(--a-text-2)]">
                  {entry.reasonCode} · {formatIstTimestamp(entry.createdAt)}
                </span>
              </div>
            ))
          )}
        </div>
      </div>

      <ReasonCodeModal
        open={Boolean(modalTarget)}
        title={
          modalTarget?.decision === "approved"
            ? `Approve KYC (${modalTarget.item.userRef})`
            : `Reject KYC (${modalTarget?.item.userRef ?? ""})`
        }
        description="Every identity verdict appends an immutable actor & reason code entry."
        confirmLabel="Confirm KYC Decision"
        reasonOptions={[
          { code: "DIGILOCKER_MATCH_VERIFIED", label: "Digilocker OCR & Age Match Confirmed" },
          { code: "MANUAL_DOCUMENT_CLEAR", label: "Manual Review Cleared Glare Flag" },
          { code: "DOB_OR_TAMPER_MISMATCH", label: "DOB Mismatch / Document Tamper Risk" },
        ]}
        onCancel={() => setModalTarget(null)}
        onConfirm={handleDecisionConfirm}
      />

      <AdminToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
      />
    </div>
  );
}
