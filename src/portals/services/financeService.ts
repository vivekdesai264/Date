import { assertCan, type PortalSessionLike } from "@/portals/auth/permissions";
import {
  INITIAL_FINANCE_LEDGER,
  type FinanceLedgerPair,
} from "@/portals/mock/portalData";
import { appendAuditEntry } from "./auditService";
import { readPortalStorage, writePortalStorage } from "./portalStorage";

const FINANCE_STORAGE_SUFFIX = "finance:v1";

export function getFinanceLedger(
  session: PortalSessionLike
): FinanceLedgerPair[] {
  // TODO(backend): GET /v1/admin/finance/transactions
  assertCan(session, "finance:read");
  return readPortalStorage<FinanceLedgerPair[]>(FINANCE_STORAGE_SUFFIX, [
    ...INITIAL_FINANCE_LEDGER,
  ]);
}

export function checkDoubleEntryBalance(rows: readonly FinanceLedgerPair[]): {
  totalDebitsInr: number;
  totalCreditsInr: number;
  netBalanceInr: number;
  netsToZero: boolean;
} {
  const totalDebitsInr = rows.reduce((sum, r) => sum + r.amountInr, 0);
  const totalCreditsInr = rows.reduce(
    (sum, r) => sum + r.companionShareInr + r.platformFeeInr,
    0
  );
  const netBalanceInr = totalDebitsInr - totalCreditsInr;
  return {
    totalDebitsInr,
    totalCreditsInr,
    netBalanceInr,
    netsToZero: netBalanceInr === 0,
  };
}

export function initiateTransactionRefund(
  session: PortalSessionLike,
  txId: string,
  reasonCode: string,
  note?: string
): FinanceLedgerPair[] {
  // TODO(backend): POST /v1/admin/finance/refunds
  assertCan(session, "refund:initiate");
  if (!reasonCode.trim()) {
    throw new Error("A reason code is required to initiate a refund.");
  }
  const rows = getFinanceLedger(session);
  const next = rows.map((row) =>
    row.txId === txId ? { ...row, settlementStatus: "refunded" as const } : row
  );
  writePortalStorage(FINANCE_STORAGE_SUFFIX, next);
  appendAuditEntry(session, {
    module: "finance",
    action: "REFUND_INITIATED",
    targetRef: txId,
    reasonCode,
    note,
  });
  return next;
}

export function exportLedgerCsv(
  session: PortalSessionLike,
  rows: readonly FinanceLedgerPair[]
): string {
  // TODO(backend): GET /v1/admin/finance/export.csv
  assertCan(session, "finance:export");
  const header = [
    "txId",
    "userRef",
    "city",
    "stream",
    "debitAccount",
    "creditAccount",
    "amountInr",
    "companionShareInr",
    "platformFeeInr",
    "settlementStatus",
    "mandateState",
    "createdAt",
  ].join(",");
  const lines = rows.map((r) =>
    [
      r.txId,
      r.userRef,
      r.city,
      r.stream,
      r.debitAccount,
      r.creditAccount,
      r.amountInr,
      r.companionShareInr,
      r.platformFeeInr,
      r.settlementStatus,
      r.mandateState,
      r.createdAt,
    ]
      .map((cell) => `"${String(cell).replaceAll('"', '""')}"`)
      .join(",")
  );
  return [header, ...lines].join("\n");
}
