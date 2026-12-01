import { assertCan, type PortalSessionLike } from "@/portals/auth/permissions";
import {
  INITIAL_TAXONOMY_ITEMS,
  type TaxonomyGroup,
  type TaxonomyItem,
} from "@/portals/mock/portalData";
import { appendAuditEntry } from "./auditService";
import { readPortalStorage, writePortalStorage } from "./portalStorage";

const TAXONOMY_DRAFT_SUFFIX = "taxonomy:draft:v1";
const TAXONOMY_LIVE_SUFFIX = "taxonomy:live:v1";
const TAXONOMY_VERSION_SUFFIX = "taxonomy:version:v1";

export interface TaxonomyValidationIssue {
  group: TaxonomyGroup;
  message: string;
}

export function validateTaxonomySchema(
  items: readonly TaxonomyItem[]
): TaxonomyValidationIssue[] {
  const issues: TaxonomyValidationIssue[] = [];
  const groups: TaxonomyGroup[] = ["gender", "pronouns", "orientation", "interests"];

  for (const group of groups) {
    const groupItems = items.filter((item) => item.group === group);
    const seenLabels = new Set<string>();
    const seenOrders = new Set<number>();

    for (const item of groupItems) {
      const cleanEn = item.labelEn.trim();
      const cleanHi = item.labelHi.trim();
      if (!cleanEn || !cleanHi) {
        issues.push({
          group,
          message: `Empty label detected in "${group}" (code: ${item.code || "unset"}).`,
        });
      }
      const norm = cleanEn.toLowerCase();
      if (norm && seenLabels.has(norm)) {
        issues.push({
          group,
          message: `Duplicate English label "${cleanEn}" in "${group}".`,
        });
      }
      seenLabels.add(norm);

      if (seenOrders.has(item.sortOrder)) {
        issues.push({
          group,
          message: `Duplicate sort order #${item.sortOrder} in "${group}".`,
        });
      }
      seenOrders.add(item.sortOrder);
    }
  }
  return issues;
}

export function getTaxonomyState(session: PortalSessionLike): {
  draft: TaxonomyItem[];
  live: TaxonomyItem[];
  liveVersion: number;
} {
  // TODO(backend): GET /v1/admin/taxonomy
  assertCan(session, "taxonomy:read");
  const draft = readPortalStorage<TaxonomyItem[]>(TAXONOMY_DRAFT_SUFFIX, [
    ...INITIAL_TAXONOMY_ITEMS,
  ]);
  const live = readPortalStorage<TaxonomyItem[]>(TAXONOMY_LIVE_SUFFIX, [
    ...INITIAL_TAXONOMY_ITEMS,
  ]);
  const liveVersion = readPortalStorage<number>(TAXONOMY_VERSION_SUFFIX, 14);
  return { draft, live, liveVersion };
}

export function saveTaxonomyDraft(
  session: PortalSessionLike,
  draft: TaxonomyItem[]
): TaxonomyItem[] {
  // TODO(backend): PUT /v1/admin/taxonomy/draft
  assertCan(session, "taxonomy:write");
  writePortalStorage(TAXONOMY_DRAFT_SUFFIX, draft);
  return draft;
}

export function publishTaxonomySchema(
  session: PortalSessionLike,
  draft: TaxonomyItem[],
  reasonCode: string
): { live: TaxonomyItem[]; liveVersion: number } {
  // TODO(backend): POST /v1/admin/taxonomy/publish
  assertCan(session, "taxonomy:publish");
  const issues = validateTaxonomySchema(draft);
  if (issues.length > 0) {
    throw new Error(issues[0].message);
  }
  const currentVersion = readPortalStorage<number>(TAXONOMY_VERSION_SUFFIX, 14);
  const nextVersion = currentVersion + 1;
  writePortalStorage(TAXONOMY_DRAFT_SUFFIX, draft);
  writePortalStorage(TAXONOMY_LIVE_SUFFIX, draft);
  writePortalStorage(TAXONOMY_VERSION_SUFFIX, nextVersion);
  appendAuditEntry(session, {
    module: "taxonomy",
    action: `PUBLISH_SNAPSHOT_v${nextVersion}`,
    targetRef: `schema:v${nextVersion}`,
    reasonCode,
  });
  return { live: draft, liveVersion: nextVersion };
}
