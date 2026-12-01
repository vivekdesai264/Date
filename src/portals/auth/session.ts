import type { PortalType, Role } from "./roles";

export const PORTAL_ADMIN_COOKIE = "portal_admin";
export const PORTAL_PARTNER_COOKIE = "portal_partner";

export interface PortalSession {
  role: Role;
  portal: PortalType;
  userId: string;
  displayName: string;
  exp: number;
  originRole?: "SUPER_ADMIN";
  actingAs?: Role;
}

export function getCookieNameForPortal(portal: PortalType): string {
  return portal === "admin" ? PORTAL_ADMIN_COOKIE : PORTAL_PARTNER_COOKIE;
}
