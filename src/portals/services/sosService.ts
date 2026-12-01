import { assertCan, type PortalSessionLike } from "@/portals/auth/permissions";
import { INITIAL_SOS_BOOKINGS, type SosBookingMarker } from "@/portals/mock/portalData";
import { appendAuditEntry } from "./auditService";
import { readPortalStorage, writePortalStorage } from "./portalStorage";

const SOS_STORAGE_SUFFIX = "sos:v1";

export interface MapProviderConfig {
  provider: "svg" | "mapbox" | "google";
  apiKeyConfigured: boolean;
}

export function getMapProviderConfig(): MapProviderConfig {
  // TODO(backend): wire NEXT_PUBLIC_MAP_PROVIDER=mapbox|google when key provisioned
  const raw = process.env.NEXT_PUBLIC_MAP_PROVIDER;
  const provider =
    raw === "mapbox" || raw === "google" ? raw : "svg";
  const key = process.env.NEXT_PUBLIC_MAP_KEY ?? "";
  return {
    provider,
    apiKeyConfigured: key.trim().length > 0,
  };
}

export function getSosBookings(session: PortalSessionLike): SosBookingMarker[] {
  // TODO(backend): GET /v1/sos/bookings/active
  assertCan(session, "sos:read");
  return readPortalStorage<SosBookingMarker[]>(SOS_STORAGE_SUFFIX, [
    ...INITIAL_SOS_BOOKINGS,
  ]);
}

export function triggerMockSosEvent(
  session: PortalSessionLike,
  bookingId: string
): SosBookingMarker[] {
  // TODO(backend): POST /v1/bookings/{id}/sos
  assertCan(session, "sos:respond");
  const current = getSosBookings(session);
  const next = current.map((item) => {
    if (item.bookingId !== bookingId) return item;
    return {
      ...item,
      checkInStatus: "sos_triggered" as const,
      sosPriority: "high" as const,
      updatedAt: new Date().toISOString(),
    };
  });
  writePortalStorage(SOS_STORAGE_SUFFIX, next);
  appendAuditEntry(session, {
    module: "sos",
    action: "SOS_DISPATCH_ESCALATED",
    targetRef: bookingId,
    reasonCode: "HIGH_PRIORITY_SOS_EVENT",
  });
  return next;
}

export function acknowledgeSosDispatch(
  session: PortalSessionLike,
  bookingId: string
): SosBookingMarker[] {
  // TODO(backend): POST /v1/bookings/{id}/sos/acknowledge
  assertCan(session, "sos:respond");
  const current = getSosBookings(session);
  const next = current.map((item) => {
    if (item.bookingId !== bookingId) return item;
    return {
      ...item,
      checkInStatus: "qr_checked_in" as const,
      sosPriority: "normal" as const,
      updatedAt: new Date().toISOString(),
    };
  });
  writePortalStorage(SOS_STORAGE_SUFFIX, next);
  appendAuditEntry(session, {
    module: "sos",
    action: "SOS_SAFETY_CHECK_CLEARED",
    targetRef: bookingId,
    reasonCode: "RESPONDER_VERIFIED_SAFE",
  });
  return next;
}

export function freezeBookingEscrow(
  session: PortalSessionLike,
  bookingId: string,
  reasonCode: string,
  note?: string
): SosBookingMarker[] {
  // TODO(backend): POST /v1/bookings/{id}/escrow/freeze
  assertCan(session, "escrow:freeze");
  if (!reasonCode.trim()) {
    throw new Error("A reason code is required to freeze escrow.");
  }
  const current = getSosBookings(session);
  const next = current.map((item) => {
    if (item.bookingId !== bookingId) return item;
    return {
      ...item,
      escrowFrozen: true,
      updatedAt: new Date().toISOString(),
    };
  });
  writePortalStorage(SOS_STORAGE_SUFFIX, next);
  appendAuditEntry(session, {
    module: "sos",
    action: "ESCROW_DISPUTE_FREEZE",
    targetRef: bookingId,
    reasonCode,
    note,
  });
  return next;
}
