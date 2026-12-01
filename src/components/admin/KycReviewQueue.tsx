"use client";

import React, { useEffect, useMemo, useState } from "react";
import { CheckCircle2, Lock, ShieldCheck, XCircle } from "lucide-react";
import {
  ADMIN_ROLE_LABELS,
  canReviewKyc,
  readAdminRoleFromCookie,
  type AdminRole,
} from "@/lib/roles";
import {
  KYC_REASON_CODES,
  fetchKycQueue,
  submitKycDecision,
  type KycReviewItem,
} from "@/services/admin";

export function KycReviewQueue() {
  const [queue, setQueue] = useState<KycReviewItem[]>([]);
  const [role, setRole] = useState<AdminRole>("MODERATOR");
  const [selectedId, setSelectedId] = useState<string>("");
  const [modalDecision, setModalDecision] = useState<
    "APPROVED" | "REJECTED" | null
  >(null);
  const [reasonCode, setReasonCode] = useState<string>(KYC_REASON_CODES[0]);
  const [note, setNote] = useState("");
  const [modalError, setModalError] = useState("");

  useEffect(() => {
    setRole(readAdminRoleFromCookie());
    void fetchKycQueue().then((items) => {
      setQueue(items);
      setSelectedId(items[0]?.id ?? "");
    });
  }, []);

  const sortedQueue = useMemo(() => {
    return [...queue].sort((a, b) => {
      if (a.priority === "FLAGGED" && b.priority !== "FLAGGED") return -1;
      if (b.priority === "FLAGGED" && a.priority !== "FLAGGED") return 1;
      return 0;
    });
  }, [queue]);

  const selected =
    sortedQueue.find((i) => i.id === selectedId) ?? sortedQueue[0];
  const reviewAllowed = canReviewKyc(role);

  const handleSubmitDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !modalDecision || !reviewAllowed) return;
    if (!reasonCode) {
      setModalError("A mandatory reason code is required.");
      return;
    }

    const entry = {
      id: `AUD-${Date.now()}`,
      timestamp: new Date().toLocaleString(),
      actorRole: ADMIN_ROLE_LABELS[role],
      decision: modalDecision,
      reasonCode,
      note: note.trim() || "Verified against Government ID OCR fields.",
    };

    const updated = await submitKycDecision(
      selected.id,
      entry,
      modalDecision,
      role
    );
    setQueue(updated);
    setModalDecision(null);
    setNote("");
    setModalError("");
  };

  const flaggedCount = queue.filter((q) => q.status === "FLAGGED").length;
  const pendingCount = queue.filter((q) => q.status === "PENDING").length;
  const approvedCount = queue.filter((q) => q.status === "APPROVED").length;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <header>
        <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-slate-900">
          KYC Review Queue
        </h1>
        <p className="mt-1 text-sm font-normal text-slate-500">
          Government ID OCR fields and match confidence scores only. Raw biometric selfies are never stored or displayed.
        </p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl bg-white border border-slate-200/80 p-4">
          <p className="text-xs font-medium text-slate-500">Flagged priority</p>
          <p className="mt-1 text-2xl font-medium text-rose-600">
            {flaggedCount}
          </p>
        </div>
        <div className="rounded-xl bg-white border border-slate-200/80 p-4">
          <p className="text-xs font-medium text-slate-500">Pending review</p>
          <p className="mt-1 text-2xl font-medium text-[#165CE0]">
            {pendingCount}
          </p>
        </div>
        <div className="rounded-xl bg-white border border-slate-200/80 p-4">
          <p className="text-xs font-medium text-slate-500">Approved</p>
          <p className="mt-1 text-2xl font-medium text-emerald-600">
            {approvedCount}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 rounded-xl bg-white border border-slate-200/80 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200/80 bg-[#F8FAFC] text-xs font-medium text-slate-500">
                <th className="py-3 px-4">Applicant</th>
                <th className="py-3 px-4">Match</th>
                <th className="py-3 px-4">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/70 text-sm">
              {sortedQueue.map((item) => {
                const isSelected = selected?.id === item.id;
                return (
                  <tr
                    key={item.id}
                    onClick={() => setSelectedId(item.id)}
                    className={`cursor-pointer transition-colors ${
                      isSelected ? "bg-[#EFEBF5]/70" : "hover:bg-slate-50/70"
                    }`}
                  >
                    <td className="py-3.5 px-4">
                      <p className="font-medium text-slate-900">
                        {item.ocrFields.fullName}
                      </p>
                      <p className="font-mono text-xs text-slate-500">
                        {item.id} · {item.userHash}
                      </p>
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-900">
                      {item.faceMatchConfidence.toFixed(1)}%
                    </td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-xs font-medium ${
                          item.status === "APPROVED"
                            ? "bg-emerald-50 text-emerald-700"
                            : item.status === "REJECTED" ||
                                item.status === "FLAGGED"
                              ? "bg-rose-50 text-rose-700"
                              : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {item.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="lg:col-span-7">
          {selected && (
            <div className="rounded-xl bg-white border border-slate-200/80 p-6 space-y-5">
              <div className="rounded-xl bg-emerald-50 border border-emerald-200/70 px-4 py-2.5 text-xs font-medium text-emerald-700 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                Zero-biometric-storage policy active: OCR fields and confidence scores only.
              </div>

              <div>
                <h2 className="text-sm font-medium text-slate-900 mb-3">
                  Government ID OCR fields
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="rounded-xl bg-[#F8FAFC] border border-slate-200/80 p-3.5">
                    <p className="text-xs text-slate-500">Full name</p>
                    <p className="mt-0.5 text-sm font-medium text-slate-900">
                      {selected.ocrFields.fullName}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F8FAFC] border border-slate-200/80 p-3.5">
                    <p className="text-xs text-slate-500">Date of birth</p>
                    <p className="mt-0.5 text-sm font-medium text-slate-900">
                      {selected.ocrFields.dateOfBirth}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F8FAFC] border border-slate-200/80 p-3.5">
                    <p className="text-xs text-slate-500">Masked document #</p>
                    <p className="mt-0.5 font-mono text-sm font-medium text-slate-900">
                      {selected.ocrFields.maskedDocNumber}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F8FAFC] border border-slate-200/80 p-3.5">
                    <p className="text-xs text-slate-500">Issuing state</p>
                    <p className="mt-0.5 text-sm font-medium text-slate-900">
                      {selected.ocrFields.issuingState}
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-[#F8FAFC] border border-slate-200/80 p-4">
                  <p className="text-xs font-medium text-slate-500">
                    Liveness confidence
                  </p>
                  <p className="mt-1 text-2xl font-medium text-slate-900">
                    {selected.livenessConfidence.toFixed(1)}%
                  </p>
                </div>
                <div className="rounded-xl bg-[#F8FAFC] border border-slate-200/80 p-4">
                  <p className="text-xs font-medium text-slate-500">
                    Face-to-ID match
                  </p>
                  <p className="mt-1 text-2xl font-medium text-[#165CE0]">
                    {selected.faceMatchConfidence.toFixed(1)}%
                  </p>
                </div>
              </div>

              {selected.flagReason && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-3 text-xs font-medium text-amber-800">
                  Flag reason: {selected.flagReason}
                </div>
              )}

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  disabled={!reviewAllowed}
                  onClick={() => setModalDecision("REJECTED")}
                  className={`min-h-[44px] rounded-xl text-sm font-medium inline-flex items-center justify-center gap-2 ${
                    reviewAllowed
                      ? "bg-rose-50 text-rose-700 hover:bg-rose-100/70 cursor-pointer"
                      : "bg-slate-100 text-slate-400 cursor-not-allowed"
                  }`}
                >
                  {reviewAllowed ? (
                    <XCircle className="w-4 h-4" />
                  ) : (
                    <Lock className="w-4 h-4" />
                  )}
                  Reject
                </button>
                <button
                  type="button"
                  disabled={!reviewAllowed}
                  onClick={() => setModalDecision("APPROVED")}
                  className={`min-h-[44px] rounded-xl text-sm font-medium inline-flex items-center justify-center gap-2 ${
                    reviewAllowed
                      ? "bg-[#165CE0] text-white hover:bg-[#124EC2] cursor-pointer"
                      : "bg-slate-100 text-slate-400 cursor-not-allowed"
                  }`}
                >
                  {reviewAllowed ? (
                    <CheckCircle2 className="w-4 h-4" />
                  ) : (
                    <Lock className="w-4 h-4" />
                  )}
                  Approve
                </button>
              </div>

              <div className="pt-3 border-t border-slate-200/80">
                <h3 className="text-xs font-medium text-slate-500 mb-3">
                  Immutable audit log (read-only)
                </h3>
                {selected.auditLog.length === 0 ? (
                  <p className="text-sm text-slate-500">
                    No manual decisions recorded yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {selected.auditLog.map((entry) => (
                      <div
                        key={entry.id}
                        className="rounded-xl bg-[#F8FAFC] border border-slate-200/80 p-3 text-xs"
                      >
                        <div className="flex flex-wrap justify-between gap-2 font-medium text-slate-900">
                          <span>
                            {entry.decision} · {entry.reasonCode}
                          </span>
                          <span className="text-slate-500">
                            {entry.timestamp}
                          </span>
                        </div>
                        <p className="mt-1 text-slate-600">
                          Actor: {entry.actorRole} — {entry.note}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>

      {modalDecision && selected && (
        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleSubmitDecision}
            className="w-full max-w-md rounded-2xl bg-white border border-slate-200/80 p-6 space-y-4 shadow-xl"
          >
            <h2 className="text-lg font-medium text-slate-900">
              Confirm KYC {modalDecision === "APPROVED" ? "approval" : "rejection"}
            </h2>
            <p className="text-sm text-slate-500">
              Select a mandatory reason code for {selected.id}.
            </p>

            {modalError && (
              <p className="text-sm font-medium text-rose-600">{modalError}</p>
            )}

            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">
                Reason code
              </span>
              <select
                value={reasonCode}
                onChange={(e) => setReasonCode(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm text-slate-900"
              >
                {KYC_REASON_CODES.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-sm font-medium text-slate-700">
                Audit note
              </span>
              <textarea
                rows={3}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Optional context for compliance audit..."
                className="w-full p-3 rounded-xl bg-[#F8FAFC] border border-slate-200 text-sm text-slate-900"
              />
            </label>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setModalDecision(null)}
                className="flex-1 min-h-[44px] rounded-xl bg-slate-100 text-slate-700 font-medium text-sm cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="flex-1 min-h-[44px] rounded-xl bg-[#165CE0] text-white font-medium text-sm cursor-pointer"
              >
                Commit decision
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
