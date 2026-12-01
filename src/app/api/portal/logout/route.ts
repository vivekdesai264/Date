import { NextResponse } from "next/server";
import { PORTAL_ADMIN_COOKIE, PORTAL_PARTNER_COOKIE } from "@/portals/auth/session";

interface LogoutBody {
  portal?: "admin" | "partner" | "all";
}

export async function POST(request: Request) {
  // TODO(backend): replace with real auth (POST /v1/portal/auth/logout)
  let portal: "admin" | "partner" | "all" = "all";
  try {
    const body = (await request.json()) as LogoutBody;
    if (body?.portal === "admin" || body?.portal === "partner") {
      portal = body.portal;
    }
  } catch {
    // Allow empty POST body
  }

  const response = NextResponse.json({ ok: true });
  if (portal === "admin" || portal === "all") {
    response.cookies.delete(PORTAL_ADMIN_COOKIE);
  }
  if (portal === "partner" || portal === "all") {
    response.cookies.delete(PORTAL_PARTNER_COOKIE);
  }
  return response;
}
