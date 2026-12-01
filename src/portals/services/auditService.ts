import { assertCan, getEffectiveRole, type PortalSessionLike } from "@/portals/auth/permissions";
import type { Role } from "@/portals/auth/roles";
import { INITIAL_AUDIT_LOG, type AuditLogEntry } from "@/portals/mock/portalData";
import { readPortalStorage, writePortalStorage } from "./portalStorage";

const AUDIT_STORAGE_SUFFIX = "audit:v1";

/**
 * Append-only audit log store.
 * Intentionally exposes NO update or delete methods.
 */
export function appendAuditEntry(
  session: PortalSessionLike,
  entry: {
    module: AuditLogEntry["module"];
    action: string;
    targetRef: string;
    reasonCode: string;
    note?: string;
  }
): AuditLogEntry {
  const record: AuditLogEntry = {
    id: `aud-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    actorId: session.userId,
    actorRole: session.role,
    actingAs: session.actingAs,
    module: entry.module,
    action: entry.action,
    targetRef: entry.targetRef,
    reasonCode: entry.reasonCode,
    note: entry.note,
    createdAt: new Date().toISOString(),
  };
  const existing = readPortalStorage<AuditLogEntry[]>(AUDIT_STORAGE_SUFFIX, [
    ...INITIAL_AUDIT_LOG,
  ]);
  writePortalStorage(AUDIT_STORAGE_SUFFIX, [record, ...existing]);
  return record;
}

export function listAuditEntries(session: PortalSessionLike): AuditLogEntry[] {
  assertCan(session, "audit:read");
  return readPortalStorage<AuditLogEntry[]>(AUDIT_STORAGE_SUFFIX, [
    ...INITIAL_AUDIT_LOG,
  ]);
}

export function readAuditEntriesForRoleModule(
  session: PortalSessionLike,
  moduleFilter?: AuditLogEntry["module"]
): AuditLogEntry[] {
  // Module-scoped audit trail visibility for operational roles and Super Admin
  const all = readPortalStorage<AuditLogEntry[]>(AUDIT_STORAGE_SUFFIX, [
    ...INITIAL_AUDIT_LOG,
  ]);
  const role = getEffectiveRole(session);
  if (role === "SUPER_ADMIN") {
    return moduleFilter ? all.filter((e) => e.module === moduleFilter) : all;
  }
  return moduleFilter ? all.filter((e) => e.module === moduleFilter) : [];
}

export function recordRoleSwitchAudit(
  session: PortalSessionLike,
  targetRole: Role
): AuditLogEntry {
  return appendAuditEntry(session, {
    module: "auth",
    action: targetRole === "SUPER_ADMIN" ? "RETURN_SUPER_ADMIN" : "SWITCH_ROLE",
    targetRef: targetRole,
    reasonCode: "EXPLICIT_PASSWORD_VERIFIED_SWITCH",
    note: `Session effective role changed to ${targetRole}`,
  });
}
