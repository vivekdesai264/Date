import React from "react";
import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminSettingsView } from "@/components/admin/AdminAccountViews";

export default async function AdminSettingsPage() {
  await requireServerPortalSession("admin", "/admin/settings");
  return (
    <AdminShell
      title="Account Settings"
      subtitle="Operator profile, notification routing & role switch verification"
    >
      <AdminSettingsView />
    </AdminShell>
  );
}
