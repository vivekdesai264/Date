import React from "react";
import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { AdminShell } from "@/components/admin/AdminShell";
import { AdminPrivacyView } from "@/components/admin/AdminAccountViews";

export default async function AdminPrivacyPage() {
  await requireServerPortalSession("admin", "/admin/privacy");
  return (
    <AdminShell
      title="Privacy & Security"
      subtitle="Active operator sessions & immutable audit activity"
    >
      <AdminPrivacyView />
    </AdminShell>
  );
}
