import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { TaxonomyPortalView } from "@/portals/modules/TaxonomyPortalView";
import { AdminShell } from "@/components/admin/AdminShell";

export default async function AdminTaxonomyPage() {
  await requireServerPortalSession("admin", "/admin/taxonomy", [
    "TAXONOMY_MANAGER",
    "SUPER_ADMIN",
  ]);
  return (
    <AdminShell
      title="Dynamic Taxonomy Manager"
      subtitle="Gender, pronouns, orientations & bilingual interests with staging diff."
    >
      <TaxonomyPortalView />
    </AdminShell>
  );
}
