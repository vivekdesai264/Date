import { NextResponse } from "next/server";
import { getHomeForRole } from "@/portals/auth/permissions";
import { ADMIN_ROLES, ROLE_META, isRole, type AdminRole } from "@/portals/auth/roles";
import { PORTAL_ADMIN_COOKIE, type PortalSession } from "@/portals/auth/session";
import { getServerPortalSession, signPortalSession } from "@/portals/auth/sessionServer";

interface SwitchBody {
  targetRole?: unknown;
  password?: unknown;
}

export async function POST(request: Request) {
  // TODO(backend): replace with real auth (POST /v1/portal/auth/switch-role)
  const current = await getServerPortalSession("admin");
  if (!current || (current.role !== "SUPER_ADMIN" && current.originRole !== "SUPER_ADMIN")) {
    return NextResponse.json(
      { error: "Only an authenticated Super Admin session can switch roles." },
      { status: 403 }
    );
  }

  try {
    const body = (await request.json()) as SwitchBody;
    if (!isRole(body.targetRole) || !(ADMIN_ROLES as readonly string[]).includes(body.targetRole)) {
      return NextResponse.json(
        { error: "Target role must be an admin-portal role." },
        { status: 400 }
      );
    }

    const password = typeof body.password === "string" ? body.password : "";
    if (password !== ROLE_META.SUPER_ADMIN.demoPassword) {
      return NextResponse.json(
        { error: "Super Admin password verification failed." },
        { status: 401 }
      );
    }

    const targetRole = body.targetRole as AdminRole;
    const nextSession: PortalSession =
      targetRole === "SUPER_ADMIN"
        ? {
            role: "SUPER_ADMIN",
            portal: "admin",
            userId: ROLE_META.SUPER_ADMIN.userId,
            displayName: ROLE_META.SUPER_ADMIN.label,
            exp: Date.now() + 1000 * 60 * 60 * 8,
          }
        : {
            role: "SUPER_ADMIN",
            originRole: "SUPER_ADMIN",
            actingAs: targetRole,
            portal: "admin",
            userId: ROLE_META.SUPER_ADMIN.userId,
            displayName: ROLE_META.SUPER_ADMIN.label,
            exp: Date.now() + 1000 * 60 * 60 * 8,
          };

    const token = signPortalSession(nextSession);
    const response = NextResponse.json({
      ok: true,
      session: nextSession,
      redirectTo: getHomeForRole(targetRole),
    });

    response.cookies.set(PORTAL_ADMIN_COOKIE, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 8,
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Invalid switch-role payload." },
      { status: 400 }
    );
  }
}
