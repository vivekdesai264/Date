import React from "react";
import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminHelpView } from "@/components/admin/AdminAccountViews";

export default async function AdminHelpPage() {
  await requireServerPortalSession("admin", "/admin/help");
  return (
    <AdminShell
      title="Help & Support"
      subtitle="Operations runbooks, internal policies & support escalation"
    >
      <AdminHelpView />
    </AdminShell>
  );
}
