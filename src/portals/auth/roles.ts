export const ROLES = [
  "SUPER_ADMIN",
  "MODERATOR",
  "TAXONOMY_MANAGER",
  "FINANCE_OPS",
  "PARTNER_OWNER",
  "PARTNER_STAFF",
] as const;

export type Role = (typeof ROLES)[number];
export type AdminRole =
  | "SUPER_ADMIN"
  | "MODERATOR"
  | "TAXONOMY_MANAGER"
  | "FINANCE_OPS";
export type PartnerRole = "PARTNER_OWNER" | "PARTNER_STAFF";

export type PortalType = "admin" | "partner";

export interface RoleMetadata {
  role: Role;
  portal: PortalType;
  label: string;
  shortLabel: string;
  tagline: string;
  homePath: string;
  loginPath: string;
  demoEmail: string;
  demoPassword: string;
  userId: string;
  accentHex: string;
}

export const ROLE_META: Record<Role, RoleMetadata> = {
  SUPER_ADMIN: {
    role: "SUPER_ADMIN",
    portal: "admin",
    label: "Super Admin",
    shortLabel: "Super Admin",
    tagline: "Global read-only governance, RBAC visibility & audit oversight",
    homePath: "/admin/super",
    loginPath: "/admin/login/super-admin",
    demoEmail: "superadmin@date2.internal",
    demoPassword: "date2-super-demo",
    userId: "adm_super_01",
    accentHex: "#C6A0FF",
  },
  MODERATOR: {
    role: "MODERATOR",
    portal: "admin",
    label: "Trust & Safety Moderator",
    shortLabel: "Moderator",
    tagline: "KYC verification, NLP/NSFW incident review & live SOS dispatch",
    homePath: "/admin/moderation",
    loginPath: "/admin/login/moderator",
    demoEmail: "moderator@date2.internal",
    demoPassword: "date2-mod-demo",
    userId: "adm_mod_04",
    accentHex: "#EE78A4",
  },
  TAXONOMY_MANAGER: {
    role: "TAXONOMY_MANAGER",
    portal: "admin",
    label: "Taxonomy & Community Manager",
    shortLabel: "Taxonomy Mgr",
    tagline: "Dynamic identity, pronoun, orientation & interest schemas",
    homePath: "/admin/taxonomy",
    loginPath: "/admin/login/taxonomy-manager",
    demoEmail: "taxonomy@date2.internal",
    demoPassword: "date2-tax-demo",
    userId: "adm_tax_02",
    accentHex: "#7DE8E8",
  },
  FINANCE_OPS: {
    role: "FINANCE_OPS",
    portal: "admin",
    label: "Finance Operations",
    shortLabel: "Finance Ops",
    tagline: "Double-entry ledger, UPI AutoPay, 80/20 escrow & refunds",
    homePath: "/admin/finance",
    loginPath: "/admin/login/finance",
    demoEmail: "finance@date2.internal",
    demoPassword: "date2-fin-demo",
    userId: "adm_fin_03",
    accentHex: "#2ED8C8",
  },
  PARTNER_OWNER: {
    role: "PARTNER_OWNER",
    portal: "partner",
    label: "Partner Venue Owner",
    shortLabel: "Venue Owner",
    tagline: "Venue onboarding, date-safe badges, 10–15% statements & ROI",
    homePath: "/partner/dashboard",
    loginPath: "/partner/login/owner",
    demoEmail: "owner@thirdwave-partner.in",
    demoPassword: "date2-owner-demo",
    userId: "prt_own_11",
    accentHex: "#F8A46A",
  },
  PARTNER_STAFF: {
    role: "PARTNER_STAFF",
    portal: "partner",
    label: "Partner Front-of-House Staff",
    shortLabel: "FOH Staff",
    tagline: "Fast mobile-first 10% instant voucher check-in & validation",
    homePath: "/partner/validator",
    loginPath: "/partner/login/staff",
    demoEmail: "host@thirdwave-partner.in",
    demoPassword: "date2-staff-demo",
    userId: "prt_stf_29",
    accentHex: "#7DE8E8",
  },
};

export const ADMIN_ROLES: readonly AdminRole[] = [
  "SUPER_ADMIN",
  "MODERATOR",
  "TAXONOMY_MANAGER",
  "FINANCE_OPS",
];

export const PARTNER_ROLES: readonly PartnerRole[] = [
  "PARTNER_OWNER",
  "PARTNER_STAFF",
];

export function isRole(value: unknown): value is Role {
  return typeof value === "string" && (ROLES as readonly string[]).includes(value);
}

export function getPortalForRole(role: Role): PortalType {
  return ROLE_META[role].portal;
}

export function getDefaultLoginForPath(pathname: string): string {
  if (pathname.startsWith("/partner/validator")) return "/partner/login/staff";
  if (pathname.startsWith("/partner")) return "/partner/login";
  if (pathname.startsWith("/admin/super")) return "/admin/login/super-admin";
  if (
    pathname.startsWith("/admin/kyc") ||
    pathname.startsWith("/admin/moderation") ||
    pathname.startsWith("/admin/sos")
  ) {
    return "/admin/login/moderator";
  }
  if (pathname.startsWith("/admin/taxonomy")) return "/admin/login/taxonomy-manager";
  if (pathname.startsWith("/admin/finance")) return "/admin/login/finance";
  return "/admin/login";
}
