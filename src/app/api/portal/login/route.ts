import { NextResponse } from "next/server";
import { isRole, ROLE_META, type Role } from "@/portals/auth/roles";
import { getCookieNameForPortal, type PortalSession } from "@/portals/auth/session";
import { signPortalSession } from "@/portals/auth/sessionServer";

interface LoginBody {
  role?: unknown;
  email?: unknown;
  password?: unknown;
}

export async function POST(request: Request) {
  // TODO(backend): replace with real auth (POST /v1/portal/auth/login)
  try {
    const body = (await request.json()) as LoginBody;
    if (!isRole(body.role)) {
      return NextResponse.json(
        { error: "Unsupported portal role." },
        { status: 400 }
      );
    }

    const role: Role = body.role;
    const meta = ROLE_META[role];
    const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (email !== meta.demoEmail.toLowerCase() || password !== meta.demoPassword) {
      return NextResponse.json(
        { error: "Invalid demo credentials for this role." },
        { status: 401 }
      );
    }

    const session: PortalSession = {
      role,
      portal: meta.portal,
      userId: meta.userId,
      displayName: meta.label,
      exp: Date.now() + 1000 * 60 * 60 * 8,
    };

    const token = signPortalSession(session);
    const cookieName = getCookieNameForPortal(meta.portal);

    const response = NextResponse.json({
      ok: true,
      session,
      redirectTo: meta.homePath,
    });

    response.cookies.set(cookieName, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 8,
    });

    return response;
  } catch {
    return NextResponse.json(
      { error: "Malformed login request." },
      { status: 400 }
    );
  }
}
