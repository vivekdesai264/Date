import { ROLE_META, type Role } from "./roles";

export const PERMISSIONS = [
  "kyc:read",
  "kyc:decide",
  "moderation:read",
  "appeals:read",
  "appeals:decide",
  "sos:read",
  "sos:respond",
  "escrow:freeze",
  "taxonomy:read",
  "taxonomy:write",
  "taxonomy:publish",
  "finance:read",
  "finance:export",
  "refund:initiate",
  "venue:read",
  "venue:write",
  "voucher:redeem",
  "statements:read",
  "roi:read",
  "rbac:manage",
  "audit:read",
  "partners:read",
  "client_data:read",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

/**
 * Single source of truth for Role-Based Access Control across all portals.
 */
export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  SUPER_ADMIN: [
    "kyc:read",
    "moderation:read",
    "appeals:read",
    "sos:read",
    "taxonomy:read",
    "finance:read",
    "venue:read",
    "statements:read",
    "roi:read",
    "rbac:manage",
    "audit:read",
    "partners:read",
    "client_data:read",
  ],
  MODERATOR: [
    "kyc:read",
    "kyc:decide",
    "moderation:read",
    "appeals:read",
    "appeals:decide",
    "sos:read",
    "sos:respond",
    "escrow:freeze",
  ],
  TAXONOMY_MANAGER: ["taxonomy:read", "taxonomy:write", "taxonomy:publish"],
  FINANCE_OPS: ["finance:read", "finance:export", "refund:initiate"],
  PARTNER_OWNER: [
    "venue:read",
    "venue:write",
    "voucher:redeem",
    "statements:read",
    "roi:read",
  ],
  PARTNER_STAFF: ["voucher:redeem"],
};

export interface PortalSessionLike {
  role: Role;
  actingAs?: Role;
  originRole?: "SUPER_ADMIN";
  portal: "admin" | "partner";
  userId: string;
  displayName: string;
}

export class PermissionError extends Error {
  readonly code = "FORBIDDEN";
  readonly permission: Permission;
  readonly role: Role;

  constructor(role: Role, permission: Permission) {
    super(`Role "${role}" lacks required permission "${permission}".`);
    this.name = "PermissionError";
    this.role = role;
    this.permission = permission;
  }
}

export function getEffectiveRole(session: PortalSessionLike): Role {
  return session.actingAs ?? session.role;
}

export function hasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function can(
  session: PortalSessionLike | null | undefined,
  permission: Permission
): boolean {
  if (!session) return false;
  return hasPermission(getEffectiveRole(session), permission);
}

export function isReadOnlySession(
  session: PortalSessionLike | null | undefined
): boolean {
  if (!session) return true;
  return getEffectiveRole(session) === "SUPER_ADMIN";
}

export function assertCan(
  session: PortalSessionLike | null | undefined,
  permission: Permission
): void {
  if (!session) {
    throw new PermissionError("PARTNER_STAFF", permission);
  }
  const effective = getEffectiveRole(session);
  if (!hasPermission(effective, permission)) {
    throw new PermissionError(effective, permission);
  }
}

export interface RoutePolicy {
  path: string;
  label: string;
  module: string;
  allowedRoles: readonly Role[];
  navGroup: "admin" | "super" | "partner" | "admin_account" | "partner_account";
  iconKey:
    | "shield"
    | "userCheck"
    | "siren"
    | "tags"
    | "wallet"
    | "crown"
    | "keyRound"
    | "scrollText"
    | "store"
    | "database"
    | "qr"
    | "receipt"
    | "barChart";
}

export const PORTAL_ROUTE_POLICIES: readonly RoutePolicy[] = [
  {
    path: "/admin/super",
    label: "System Overview",
    module: "Super Admin Hub",
    allowedRoles: ["SUPER_ADMIN"],
    navGroup: "super",
    iconKey: "crown",
  },
  {
    path: "/admin/moderation",
    label: "Moderation & Appeals",
    module: "Moderation",
    allowedRoles: ["MODERATOR", "SUPER_ADMIN"],
    navGroup: "admin",
    iconKey: "shield",
  },
  {
    path: "/admin/kyc",
    label: "KYC Review Queue",
    module: "KYC Verification",
    allowedRoles: ["MODERATOR", "SUPER_ADMIN"],
    navGroup: "admin",
    iconKey: "userCheck",
  },
  {
    path: "/admin/sos",
    label: "SOS Dispatch Map",
    module: "SOS Dispatch",
    allowedRoles: ["MODERATOR", "SUPER_ADMIN"],
    navGroup: "admin",
    iconKey: "siren",
  },
  {
    path: "/admin/taxonomy",
    label: "Taxonomy Manager",
    module: "Taxonomy",
    allowedRoles: ["TAXONOMY_MANAGER", "SUPER_ADMIN"],
    navGroup: "admin",
    iconKey: "tags",
  },
  {
    path: "/admin/finance",
    label: "Finance & Escrow",
    module: "Finance",
    allowedRoles: ["FINANCE_OPS", "SUPER_ADMIN"],
    navGroup: "admin",
    iconKey: "wallet",
  },
  {
    path: "/admin/super/rbac",
    label: "RBAC Matrix",
    module: "Super Admin RBAC",
    allowedRoles: ["SUPER_ADMIN"],
    navGroup: "super",
    iconKey: "keyRound",
  },
  {
    path: "/admin/super/audit",
    label: "Global Audit Log",
    module: "Super Admin Audit",
    allowedRoles: ["SUPER_ADMIN"],
    navGroup: "super",
    iconKey: "scrollText",
  },
  {
    path: "/admin/super/partners",
    label: "Partner Snapshots",
    module: "Super Admin Partners",
    allowedRoles: ["SUPER_ADMIN"],
    navGroup: "super",
    iconKey: "store",
  },
  {
    path: "/admin/super/client-data",
    label: "Client Data Adapter",
    module: "Super Admin Client Data",
    allowedRoles: ["SUPER_ADMIN"],
    navGroup: "super",
    iconKey: "database",
  },
  {
    path: "/partner/dashboard",
    label: "Partner Overview",
    module: "Partner Dashboard",
    allowedRoles: ["PARTNER_OWNER"],
    navGroup: "partner",
    iconKey: "store",
  },
  {
    path: "/partner/venue",
    label: "Venue Studio",
    module: "Venue Onboarding & Badges",
    allowedRoles: ["PARTNER_OWNER"],
    navGroup: "partner",
    iconKey: "store",
  },
  {
    path: "/partner/validator",
    label: "Voucher Validator",
    module: "10% Discount Check-in",
    allowedRoles: ["PARTNER_OWNER", "PARTNER_STAFF"],
    navGroup: "partner",
    iconKey: "qr",
  },
  {
    path: "/partner/statements",
    label: "Monthly Statements",
    module: "Statements & Commission",
    allowedRoles: ["PARTNER_OWNER"],
    navGroup: "partner",
    iconKey: "receipt",
  },
  {
    path: "/partner/analytics",
    label: "ROI Analytics",
    module: "Partner Analytics",
    allowedRoles: ["PARTNER_OWNER"],
    navGroup: "partner",
    iconKey: "barChart",
  },
  {
    path: "/partner/more",
    label: "More & Profile",
    module: "Partner Hub",
    allowedRoles: ["PARTNER_OWNER"],
    navGroup: "partner_account",
    iconKey: "store",
  },
  {
    path: "/partner/settings",
    label: "Account Settings",
    module: "Partner Account",
    allowedRoles: ["PARTNER_OWNER"],
    navGroup: "partner_account",
    iconKey: "keyRound",
  },
  {
    path: "/partner/privacy",
    label: "Privacy & Security",
    module: "Partner Security",
    allowedRoles: ["PARTNER_OWNER"],
    navGroup: "partner_account",
    iconKey: "shield",
  },
  {
    path: "/partner/help",
    label: "Help & Support",
    module: "Partner Support",
    allowedRoles: ["PARTNER_OWNER"],
    navGroup: "partner_account",
    iconKey: "scrollText",
  },
  {
    path: "/admin/settings",
    label: "Account Settings",
    module: "Admin Account",
    allowedRoles: ["SUPER_ADMIN", "MODERATOR", "TAXONOMY_MANAGER", "FINANCE_OPS"],
    navGroup: "admin_account",
    iconKey: "keyRound",
  },
  {
    path: "/admin/privacy",
    label: "Privacy & Security",
    module: "Admin Security",
    allowedRoles: ["SUPER_ADMIN", "MODERATOR", "TAXONOMY_MANAGER", "FINANCE_OPS"],
    navGroup: "admin_account",
    iconKey: "shield",
  },
  {
    path: "/admin/help",
    label: "Help & Support",
    module: "Admin Support",
    allowedRoles: ["SUPER_ADMIN", "MODERATOR", "TAXONOMY_MANAGER", "FINANCE_OPS"],
    navGroup: "admin_account",
    iconKey: "scrollText",
  },
];

export function canAccessRoute(role: Role, pathname: string): boolean {
  const match = PORTAL_ROUTE_POLICIES.find(
    (policy) =>
      pathname === policy.path || pathname.startsWith(`${policy.path}/`)
  );
  if (!match) return false;
  return match.allowedRoles.includes(role);
}

export function getNavItemsForRole(role: Role): readonly RoutePolicy[] {
  return PORTAL_ROUTE_POLICIES.filter((p) => p.allowedRoles.includes(role));
}

export function getHomeForRole(role: Role): string {
  return ROLE_META[role].homePath;
}
