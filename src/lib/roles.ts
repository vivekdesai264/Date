export type AdminRole =
  | "SUPER_ADMIN"
  | "PRODUCT_MANAGER"
  | "SENIOR_MODERATOR"
  | "MODERATOR"
  | "KYC_REVIEWER"
  | "FINANCE_ADMIN"
  | "DISPATCH_OPERATOR";

export type PartnerRole = "PARTNER_OWNER" | "PARTNER_STAFF";

export type PortalRole = AdminRole | PartnerRole;

export const DATE2_ADMIN_COOKIE = "date2_admin_session";
export const DATE2_ADMIN_ROLE_COOKIE = "date2_admin_role";
export const DATE2_PARTNER_COOKIE = "date2_partner_session";
export const DATE2_PARTNER_ROLE_COOKIE = "date2_partner_role";

export const ADMIN_ROLE_LABELS: Record<AdminRole, string> = {
  SUPER_ADMIN: "Super Admin",
  PRODUCT_MANAGER: "Product / Community Manager",
  SENIOR_MODERATOR: "Senior Moderator",
  MODERATOR: "Trust & Safety Operator",
  KYC_REVIEWER: "KYC Reviewer",
  FINANCE_ADMIN: "Finance Operations",
  DISPATCH_OPERATOR: "Responder / Dispatch Operator",
};

export const PARTNER_ROLE_LABELS: Record<PartnerRole, string> = {
  PARTNER_OWNER: "Venue Owner",
  PARTNER_STAFF: "Front-of-House Staff",
};

export function isAdminRole(value: string | undefined | null): value is AdminRole {
  return Boolean(value && value in ADMIN_ROLE_LABELS);
}

export function isPartnerRole(
  value: string | undefined | null
): value is PartnerRole {
  return Boolean(value && value in PARTNER_ROLE_LABELS);
}

export function canPublishTaxonomy(role: AdminRole): boolean {
  return role === "SUPER_ADMIN";
}

export function canReviewAppeals(role: AdminRole): boolean {
  return role === "SUPER_ADMIN" || role === "SENIOR_MODERATOR";
}

export function canTriggerRefund(role: AdminRole): boolean {
  return role === "SUPER_ADMIN" || role === "FINANCE_ADMIN";
}

export function canFreezeEscrow(role: AdminRole): boolean {
  return (
    role === "SUPER_ADMIN" ||
    role === "FINANCE_ADMIN" ||
    role === "DISPATCH_OPERATOR"
  );
}

export function canReviewKyc(role: AdminRole): boolean {
  return (
    role === "SUPER_ADMIN" ||
    role === "KYC_REVIEWER" ||
    role === "SENIOR_MODERATOR"
  );
}

export function canAccessAdminRoute(role: AdminRole, pathname: string): boolean {
  if (role === "SUPER_ADMIN") return true;
  if (pathname.startsWith("/admin/taxonomy")) {
    return role === "PRODUCT_MANAGER";
  }
  if (pathname.startsWith("/admin/moderation")) {
    return role === "SENIOR_MODERATOR" || role === "MODERATOR";
  }
  if (pathname.startsWith("/admin/finance")) {
    return role === "FINANCE_ADMIN";
  }
  if (pathname.startsWith("/admin/kyc")) {
    return role === "KYC_REVIEWER" || role === "SENIOR_MODERATOR";
  }
  if (pathname.startsWith("/admin/sos")) {
    return role === "DISPATCH_OPERATOR" || role === "SENIOR_MODERATOR";
  }
  return false;
}

export function getDefaultAdminRoute(role: AdminRole): string {
  switch (role) {
    case "SUPER_ADMIN":
    case "PRODUCT_MANAGER":
      return "/admin/taxonomy";
    case "SENIOR_MODERATOR":
    case "MODERATOR":
      return "/admin/moderation";
    case "KYC_REVIEWER":
      return "/admin/kyc";
    case "FINANCE_ADMIN":
      return "/admin/finance";
    case "DISPATCH_OPERATOR":
      return "/admin/sos";
  }
}

export function canAccessPartnerRoute(
  role: PartnerRole,
  pathname: string
): boolean {
  if (role === "PARTNER_OWNER") {
    return (
      pathname.startsWith("/partner/onboarding") ||
      pathname.startsWith("/partner/statements") ||
      pathname.startsWith("/partner/validator")
    );
  }
  // PARTNER_STAFF can ONLY access /partner/validator
  return pathname.startsWith("/partner/validator");
}

export function getDefaultPartnerRoute(role: PartnerRole): string {
  return role === "PARTNER_OWNER" ? "/partner/onboarding" : "/partner/validator";
}

export function setAdminSessionCookies(role: AdminRole, email: string): void {
  if (typeof document === "undefined") return;
  const maxAge = 60 * 60 * 12;
  document.cookie = `${DATE2_ADMIN_COOKIE}=${encodeURIComponent(email)}; path=/; max-age=${maxAge}; SameSite=Lax`;
  document.cookie = `${DATE2_ADMIN_ROLE_COOKIE}=${role}; path=/; max-age=${maxAge}; SameSite=Lax`;
}

export function clearAdminSessionCookies(): void {
  if (typeof document === "undefined") return;
  document.cookie = `${DATE2_ADMIN_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
  document.cookie = `${DATE2_ADMIN_ROLE_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
}

export function readAdminRoleFromCookie(): AdminRole {
  if (typeof document === "undefined") return "MODERATOR";
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${DATE2_ADMIN_ROLE_COOKIE}=`));
  const raw = match?.split("=")[1];
  return isAdminRole(raw) ? raw : "MODERATOR";
}

export function readAdminOperatorFromCookie(): string {
  if (typeof document === "undefined") return "operator@date2.app";
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${DATE2_ADMIN_COOKIE}=`));
  const raw = match?.split("=")[1];
  return raw ? decodeURIComponent(raw) : "operator@date2.app";
}

export function setPartnerSessionCookies(
  role: PartnerRole,
  venueId: string
): void {
  if (typeof document === "undefined") return;
  const maxAge = 60 * 60 * 24 * 7;
  document.cookie = `${DATE2_PARTNER_COOKIE}=${encodeURIComponent(venueId)}; path=/; max-age=${maxAge}; SameSite=Lax`;
  document.cookie = `${DATE2_PARTNER_ROLE_COOKIE}=${role}; path=/; max-age=${maxAge}; SameSite=Lax`;
}

export function clearPartnerSessionCookies(): void {
  if (typeof document === "undefined") return;
  document.cookie = `${DATE2_PARTNER_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
  document.cookie = `${DATE2_PARTNER_ROLE_COOKIE}=; path=/; max-age=0; SameSite=Lax`;
}

export function readPartnerRoleFromCookie(): PartnerRole {
  if (typeof document === "undefined") return "PARTNER_STAFF";
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${DATE2_PARTNER_ROLE_COOKIE}=`));
  const raw = match?.split("=")[1];
  return isPartnerRole(raw) ? raw : "PARTNER_STAFF";
}
