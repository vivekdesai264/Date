import { requireServerPortalSession } from "@/portals/auth/sessionServer";
import { TaxonomyPortalView } from "@/portals/modules/TaxonomyPortalView";
import { PortalShell } from "@/portals/shell/PortalShell";

export default async function AdminTaxonomyPage() {
  await requireServerPortalSession("admin", "/admin/taxonomy", [
    "TAXONOMY_MANAGER",
    "SUPER_ADMIN",
  ]);
  return (
    <PortalShell
      title="Dynamic Taxonomy Manager"
      subtitle="Gender, pronouns, orientations & bilingual interests with staging diff."
    >
      <TaxonomyPortalView />
    </PortalShell>
  );
}
