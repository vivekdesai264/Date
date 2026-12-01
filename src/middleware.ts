import { NextResponse, type NextRequest } from "next/server";
import {
  DATE2_ADMIN_COOKIE,
  DATE2_ADMIN_ROLE_COOKIE,
  DATE2_PARTNER_COOKIE,
  DATE2_PARTNER_ROLE_COOKIE,
  canAccessAdminRoute,
  canAccessPartnerRoute,
  getDefaultAdminRoute,
  getDefaultPartnerRoute,
  isAdminRole,
  isPartnerRole,
} from "@/lib/roles";

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Guard /admin/* routes (excluding /admin/login)
  if (pathname.startsWith("/admin")) {
    if (pathname === "/admin/login") {
      return NextResponse.next();
    }

    const adminSession = request.cookies.get(DATE2_ADMIN_COOKIE)?.value;
    const roleCookie = request.cookies.get(DATE2_ADMIN_ROLE_COOKIE)?.value;

    if (!adminSession || !isAdminRole(roleCookie)) {
      const loginUrl = new URL("/admin/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (!canAccessAdminRoute(roleCookie, pathname)) {
      const fallbackUrl = new URL(
        getDefaultAdminRoute(roleCookie),
        request.url
      );
      fallbackUrl.searchParams.set("denied", "1");
      return NextResponse.redirect(fallbackUrl);
    }

    return NextResponse.next();
  }

  // Guard /partner/* routes (excluding /partner/login)
  if (pathname.startsWith("/partner")) {
    if (pathname === "/partner/login") {
      return NextResponse.next();
    }

    const partnerSession = request.cookies.get(DATE2_PARTNER_COOKIE)?.value;
    const partnerRoleCookie = request.cookies.get(
      DATE2_PARTNER_ROLE_COOKIE
    )?.value;

    if (!partnerSession || !isPartnerRole(partnerRoleCookie)) {
      const loginUrl = new URL("/partner/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }

    if (
      pathname === "/partner" ||
      !canAccessPartnerRoute(partnerRoleCookie, pathname)
    ) {
      const fallbackUrl = new URL(
        getDefaultPartnerRoute(partnerRoleCookie),
        request.url
      );
      if (pathname !== "/partner") {
        fallbackUrl.searchParams.set("denied", "1");
      }
      return NextResponse.redirect(fallbackUrl);
    }

    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/partner/:path*"],
};
