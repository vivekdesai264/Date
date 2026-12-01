import { assertCan, type PortalSessionLike } from "@/portals/auth/permissions";
import { INITIAL_KYC_QUEUE, type KycQueueItem } from "@/portals/mock/portalData";
import { appendAuditEntry } from "./auditService";
import { readPortalStorage, writePortalStorage } from "./portalStorage";

const KYC_STORAGE_SUFFIX = "kyc:v1";

export function getKycQueue(session: PortalSessionLike): KycQueueItem[] {
  // TODO(backend): GET /v1/admin/kyc/queue
  assertCan(session, "kyc:read");
  const items = readPortalStorage<KycQueueItem[]>(KYC_STORAGE_SUFFIX, [
    ...INITIAL_KYC_QUEUE,
  ]);
  // Prioritize flagged items before pending, then settled
  return [...items].sort((a, b) => {
    const rank = { flagged: 0, pending: 1, approved: 2, rejected: 3 };
    return rank[a.status] - rank[b.status];
  });
}

export function decideKycItem(
  session: PortalSessionLike,
  itemId: string,
  decision: "approved" | "rejected",
  reasonCode: string,
  note?: string
): KycQueueItem[] {
  // TODO(backend): POST /v1/admin/kyc/{id}/decision
  assertCan(session, "kyc:decide");
  if (!reasonCode.trim()) {
    throw new Error("A reason code is required for KYC decisions.");
  }
  const current = getKycQueue(session);
  let targetUserRef = itemId;
  const next = current.map((item) => {
    if (item.id !== itemId) return item;
    targetUserRef = item.userRef;
    return {
      ...item,
      status: decision,
    };
  });
  writePortalStorage(KYC_STORAGE_SUFFIX, next);
  appendAuditEntry(session, {
    module: "kyc",
    action: decision === "approved" ? "KYC_APPROVED" : "KYC_REJECTED",
    targetRef: targetUserRef,
    reasonCode,
    note,
  });
  return next;
}
