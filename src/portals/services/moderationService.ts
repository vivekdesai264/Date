import { assertCan, type PortalSessionLike } from "@/portals/auth/permissions";
import {
  INITIAL_MODERATION_INCIDENTS,
  type CityName,
  type ModerationIncident,
} from "@/portals/mock/portalData";
import { appendAuditEntry } from "./auditService";
import { readPortalStorage, writePortalStorage } from "./portalStorage";

const MODERATION_STORAGE_SUFFIX = "moderation:v1";

export function getModerationIncidents(
  session: PortalSessionLike
): ModerationIncident[] {
  // TODO(backend): GET /v1/moderation/incidents
  assertCan(session, "moderation:read");
  return readPortalStorage<ModerationIncident[]>(MODERATION_STORAGE_SUFFIX, [
    ...INITIAL_MODERATION_INCIDENTS,
  ]);
}

export function ingestMockModerationIncident(
  session: PortalSessionLike,
  input: {
    city: CityName;
    triggerSource: ModerationIncident["triggerSource"];
    confidence: number;
    categoryCode: string;
  }
): ModerationIncident[] {
  // TODO(backend): POST /v1/moderation/incident
  assertCan(session, "appeals:decide");
  const current = getModerationIncidents(session);
  const rand = Math.random().toString(16).slice(2, 7);
  const newIncident: ModerationIncident = {
    id: `inc-${Date.now()}`,
    violationRef: `vio_${rand}`,
    userRef: `u_${rand}a12`,
    city: input.city,
    triggerSource: input.triggerSource,
    confidence: Math.min(99, Math.max(50, input.confidence)),
    severity: input.confidence >= 85 ? "high" : "medium",
    categoryCode: input.categoryCode,
    autoBanAt: new Date().toISOString(),
    appealStatus: "pending_appeal",
    appealSummary: "Newly ingested automated classifier flag awaiting appeal review.",
    biometricHashPrefix: `bioh_${rand}9`,
  };
  const next = [newIncident, ...current];
  writePortalStorage(MODERATION_STORAGE_SUFFIX, next);
  appendAuditEntry(session, {
    module: "moderation",
    action: "INGEST_MODERATION_INCIDENT",
    targetRef: newIncident.violationRef,
    reasonCode: input.categoryCode,
  });
  return next;
}

export function decideModerationAppeal(
  session: PortalSessionLike,
  incidentId: string,
  decision: "upheld" | "reinstated",
  reasonCode: string,
  note?: string
): ModerationIncident[] {
  // TODO(backend): POST /v1/moderation/appeals/{id}/decide
  assertCan(session, "appeals:decide");
  if (!reasonCode.trim()) {
    throw new Error("A reason code is required for appeal resolution.");
  }
  const current = getModerationIncidents(session);
  let targetRef = incidentId;
  const next = current.map((inc) => {
    if (inc.id !== incidentId) return inc;
    targetRef = inc.violationRef;
    return {
      ...inc,
      appealStatus: decision,
    };
  });
  writePortalStorage(MODERATION_STORAGE_SUFFIX, next);
  appendAuditEntry(session, {
    module: "moderation",
    action:
      decision === "upheld"
        ? "UPHOLD_BIOMETRIC_BLACKLIST"
        : "REINSTATE_FALSE_POSITIVE",
    targetRef,
    reasonCode,
    note,
  });
  return next;
}
