import crypto from "crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { canAccessRoute, getEffectiveRole, getHomeForRole } from "./permissions";
import { getDefaultLoginForPath, isRole, type PortalType, type Role } from "./roles";
import { getCookieNameForPortal, type PortalSession } from "./session";

const DEV_FALLBACK_SECRET = "dev-only-date2-portal-hmac-secret-do-not-use-in-prod";

function getHmacSecret(): string {
  const configured =
    process.env.PORTAL_SESSION_SECRET || process.env.PORTAL_AUTH_SECRET;
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (process.env.NODE_ENV !== "production") {
    return DEV_FALLBACK_SECRET;
  }
  throw new Error(
    "PORTAL_SESSION_SECRET must be set in production for portal session signing."
  );
}

export function signPortalSession(session: PortalSession): string {
  const payload = Buffer.from(JSON.stringify(session), "utf8").toString("base64url");
  const sig = crypto
    .createHmac("sha256", getHmacSecret())
    .update(payload)
    .digest("base64url");
  return `${payload}.${sig}`;
}

export function verifyPortalToken(
  token: string | undefined,
  expectedPortal?: PortalType
): PortalSession | null {
  if (!token || !token.includes(".")) return null;
  const [payload, providedSig] = token.split(".");
  if (!payload || !providedSig) return null;

  const expectedSig = crypto
    .createHmac("sha256", getHmacSecret())
    .update(payload)
    .digest("base64url");

  const a = Buffer.from(providedSig, "utf8");
  const b = Buffer.from(expectedSig, "utf8");
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8")
    ) as Partial<PortalSession>;
    if (!parsed || !isRole(parsed.role)) return null;
    if (parsed.portal !== "admin" && parsed.portal !== "partner") return null;
    if (expectedPortal && parsed.portal !== expectedPortal) return null;
    if (typeof parsed.exp !== "number" || parsed.exp < Date.now()) return null;
    if (parsed.actingAs && !isRole(parsed.actingAs)) return null;

    return {
      role: parsed.role,
      portal: parsed.portal,
      userId: String(parsed.userId ?? ""),
      displayName: String(parsed.displayName ?? parsed.role),
      exp: parsed.exp,
      originRole:
        parsed.originRole === "SUPER_ADMIN" ? "SUPER_ADMIN" : undefined,
      actingAs: parsed.actingAs,
    };
  } catch {
    return null;
  }
}

export async function getServerPortalSession(
  portal: PortalType
): Promise<PortalSession | null> {
  const cookieStore = await cookies();
  const cookieName = getCookieNameForPortal(portal);
  const raw = cookieStore.get(cookieName)?.value;
  return verifyPortalToken(raw, portal);
}

/**
 * Server-side route guard used in portal layouts and page components.
 * - Missing/expired/invalid cookie -> matching portal role login
 * - Wrong portal or disallowed role -> /access-denied with role's own home
 */
export async function requireServerPortalSession(
  portal: PortalType,
  pathname?: string,
  explicitAllowedRoles?: readonly Role[]
): Promise<PortalSession> {
  const session = await getServerPortalSession(portal);
  if (!session) {
    const loginPath = pathname
      ? getDefaultLoginForPath(pathname)
      : portal === "admin"
        ? "/admin/login"
        : "/partner/login";
    redirect(loginPath);
  }

  const effectiveRole = getEffectiveRole(session);
  const allowed = explicitAllowedRoles
    ? explicitAllowedRoles.includes(effectiveRole)
    : pathname
      ? canAccessRoute(effectiveRole, pathname)
      : session.portal === portal;

  if (!allowed) {
    const home = getHomeForRole(effectiveRole);
    const params = new URLSearchParams({
      role: effectiveRole,
      home,
      from: pathname ?? `/${portal}`,
    });
    redirect(`/access-denied?${params.toString()}`);
  }

  return session;
}
