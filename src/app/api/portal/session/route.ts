import { NextResponse } from "next/server";
import { getServerPortalSession } from "@/portals/auth/sessionServer";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const portal = searchParams.get("portal") === "partner" ? "partner" : "admin";
  const session = await getServerPortalSession(portal);
  return NextResponse.json({ session });
}
