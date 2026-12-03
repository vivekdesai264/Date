"use client";

import React, { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Plus } from "lucide-react";
import { usePortalSession } from "@/portals/guards/PortalSessionContext";
import type { TaxonomyGroup, TaxonomyItem } from "@/portals/mock/portalData";
import {
  getTaxonomyState,
  publishTaxonomySchema,
  saveTaxonomyDraft,
  validateTaxonomySchema,
} from "@/portals/services/taxonomyService";
import { Can } from "@/portals/ui/Can";
import { KpiCard } from "@/portals/ui/KpiCard";
import { ReasonCodeModal } from "@/portals/ui/ReasonCodeModal";

const GROUPS: { key: TaxonomyGroup; label: string }[] = [
  { key: "gender", label: "Gender Identities" },
  { key: "pronouns", label: "Pronouns" },
  { key: "orientation", label: "Orientations" },
  { key: "interests", label: "Interest Tags" },
];

const PUBLISH_REASONS = [
  { code: "QUARTERLY_INCLUSIVITY_UPDATE", label: "Scheduled inclusivity update" },
  { code: "LOCALIZATION_CORRECTION", label: "Bilingual label correction" },
  { code: "COMMUNITY_TAG_EXPANSION", label: "Added community interest tags" },
] as const;

export function TaxonomyPortalView() {
  const { session } = usePortalSession();
  const [group, setGroup] = useState<TaxonomyGroup>("gender");
  const [draft, setDraft] = useState<TaxonomyItem[]>([]);
  const [live, setLive] = useState<TaxonomyItem[]>([]);
  const [liveVersion, setLiveVersion] = useState(14);
  const [newCode, setNewCode] = useState("");
  const [newEn, setNewEn] = useState("");
  const [newHi, setNewHi] = useState("");
  const [dragId, setDragId] = useState<string | null>(null);
  const [publishOpen, setPublishOpen] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const state = getTaxonomyState(session);
    setDraft(state.draft);
    setLive(state.live);
    setLiveVersion(state.liveVersion);
  }, [session]);

  const issues = validateTaxonomySchema(draft);
  const groupItems = [...draft.filter((i) => i.group === group)].sort(
    (a, b) => a.sortOrder - b.sortOrder
  );

  const persistDraft = (next: TaxonomyItem[]) => {
    const saved = saveTaxonomyDraft(session, next);
    setDraft(saved);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const maxOrder = Math.max(0, ...groupItems.map((i) => i.sortOrder));
    const item: TaxonomyItem = {
      id: `tax-${Date.now()}`,
      group,
      code: newCode.trim() || newEn.trim().toLowerCase().replace(/\s+/g, "_"),
      labelEn: newEn.trim(),
      labelHi: newHi.trim(),
      active: true,
      sortOrder: maxOrder + 1,
    };
    persistDraft([...draft, item]);
    setNewCode("");
    setNewEn("");
    setNewHi("");
  };

  const swapSortOrder = (idA: string, idB: string) => {
    const a = draft.find((i) => i.id === idA);
    const b = draft.find((i) => i.id === idB);
    if (!a || !b) return;
    const next = draft.map((item) => {
      if (item.id === idA) return { ...item, sortOrder: b.sortOrder };
      if (item.id === idB) return { ...item, sortOrder: a.sortOrder };
      return item;
    });
    persistDraft(next);
  };

  const moveByIndex = (idx: number, delta: -1 | 1) => {
    const target = idx + delta;
    if (target < 0 || target >= groupItems.length) return;
    swapSortOrder(groupItems[idx].id, groupItems[target].id);
  };

  const diffCount =
    draft.filter(
      (d) =>
        !live.some(
          (l) =>
            l.id === d.id &&
            l.labelEn === d.labelEn &&
            l.labelHi === d.labelHi &&
            l.active === d.active &&
            l.sortOrder === d.sortOrder
        )
    ).length +
    live.filter((l) => !draft.some((d) => d.id === l.id)).length;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard
          label="Live Schema Version"
          value={`v${liveVersion}`}
          sublabel={`${live.filter((i) => i.active).length} active entries`}
          accent="aqua"
        />
        <KpiCard
          label="Draft Changes Pending"
          value={diffCount}
          sublabel="Draft vs. Live diff count"
          accent="lilac"
        />
        <KpiCard
          label="Validation Integrity"
          value={issues.length === 0 ? "Passing ✓" : `${issues.length} Issue(s)`}
          sublabel="Checks empty labels & sort order"
          accent={issues.length === 0 ? "teal" : "pink"}
        />
        <KpiCard
          label="Active Languages"
          value="EN + HI"
          sublabel="Localized schema labels"
          accent="peach"
        />
      </div>

      {notice && (
        <div className="rounded-[16px] border border-[var(--a-line)] bg-[var(--a-tint)] px-4 py-3 text-sm font-semibold text-[var(--a-ink)]">
          {notice}
        </div>
      )}

      {issues.length > 0 && (
        <div
          role="alert"
          className="rounded-[16px] border border-[var(--a-neg)] bg-[var(--a-neg-bg)] p-4 text-sm text-[var(--a-neg)]"
        >
          <p className="font-bold">Publish blocked by schema integrity checks:</p>
          <ul className="mt-1 list-disc pl-5">
            {issues.map((issue, idx) => (
              <li key={idx}>{issue.message}</li>
            ))}
          </ul>
        </div>
      )}

      {/* Group Tabs + Publish */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-[var(--a-line)] bg-[var(--a-surface)] p-4 shadow-[var(--a-shadow)]">
        <div className="flex flex-wrap gap-2">
          {GROUPS.map((g) => (
            <button
              key={g.key}
              type="button"
              onClick={() => setGroup(g.key)}
              className={`min-h-[48px] rounded-[8px] px-4 text-sm font-semibold transition-colors ${
                group === g.key
                  ? "bg-[var(--a-ink)] text-[var(--a-on-ink)]"
                  : "border border-[var(--a-line)] bg-[var(--a-surface)] text-[var(--a-text-2)] hover:bg-[var(--a-tint-2)] hover:text-[var(--a-ink)]"
              }`}
            >
              {g.label}
            </button>
          ))}
        </div>

        <Can permission="taxonomy:publish">
          <button
            type="button"
            disabled={issues.length > 0}
            onClick={() => setPublishOpen(true)}
            className="min-h-[48px] rounded-[8px] bg-[var(--a-ink)] px-5 text-sm font-bold text-[var(--a-on-ink)] hover:bg-[var(--a-ink-hover)] disabled:cursor-not-allowed disabled:bg-[var(--a-tint)] disabled:text-[var(--a-text-2)]"
          >
            Publish Snapshot (v{liveVersion + 1})
          </button>
        </Can>
      </div>

      {/* Add Form */}
      <Can permission="taxonomy:write" mode="hide">
        <form
          onSubmit={handleAdd}
          className="grid grid-cols-1 gap-3 rounded-[16px] border border-[var(--a-line)] bg-[var(--a-surface)] p-4 shadow-[var(--a-shadow)] sm:grid-cols-4"
        >
          <input
            type="text"
            value={newCode}
            onChange={(e) => setNewCode(e.target.value)}
            placeholder="Code (e.g. non_binary)"
            className="min-h-[48px] rounded-[8px] border border-[var(--a-line)] bg-[var(--a-tint-2)] px-3 text-sm text-[var(--a-text)] placeholder:text-[var(--a-text-2)]"
          />
          <input
            type="text"
            value={newEn}
            onChange={(e) => setNewEn(e.target.value)}
            placeholder="English label"
            className="min-h-[48px] rounded-[8px] border border-[var(--a-line)] bg-[var(--a-tint-2)] px-3 text-sm text-[var(--a-text)] placeholder:text-[var(--a-text-2)]"
          />
          <input
            type="text"
            value={newHi}
            onChange={(e) => setNewHi(e.target.value)}
            placeholder="Hindi label"
            className="min-h-[48px] rounded-[8px] border border-[var(--a-line)] bg-[var(--a-tint-2)] px-3 text-sm text-[var(--a-text)] placeholder:text-[var(--a-text-2)]"
          />
          <button
            type="submit"
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[8px] bg-[var(--a-ink)] px-4 text-sm font-bold text-[var(--a-on-ink)] hover:bg-[var(--a-ink-hover)]"
          >
            <Plus className="h-4 w-4 text-[var(--a-aqua)]" />
            <span>Add Entry</span>
          </button>
        </form>
      </Can>

      {/* Reorderable Taxonomy Table */}
      <div className="space-y-2 rounded-[16px] border border-[var(--a-line)] bg-[var(--a-surface)] p-4 shadow-[var(--a-shadow)]">
        <p className="text-sm font-bold text-[var(--a-ink)]">
          Draft Entries (Drag row, edit sort number, or use Up/Down keys)
        </p>
        {groupItems.map((item, idx) => (
          <div
            key={item.id}
            draggable
            onDragStart={() => setDragId(item.id)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (dragId && dragId !== item.id) {
                swapSortOrder(dragId, item.id);
              }
              setDragId(null);
            }}
            className="grid grid-cols-1 gap-3 rounded-[12px] border border-[var(--a-line)] bg-[var(--a-tint-2)] p-3 sm:grid-cols-12 sm:items-center"
          >
            <div className="sm:col-span-2">
              <span className="font-mono text-xs font-bold text-[var(--a-text-2)]">
                {item.code}
              </span>
            </div>
            <div className="sm:col-span-3">
              <Can permission="taxonomy:write">
                <input
                  type="text"
                  aria-label={`English label for ${item.code}`}
                  value={item.labelEn}
                  onChange={(e) =>
                    persistDraft(
                      draft.map((d) =>
                        d.id === item.id ? { ...d, labelEn: e.target.value } : d
                      )
                    )
                  }
                  className="min-h-[48px] w-full rounded-[8px] border border-[var(--a-line)] bg-[var(--a-surface)] px-2.5 text-sm text-[var(--a-text)]"
                />
              </Can>
            </div>
            <div className="sm:col-span-3">
              <Can permission="taxonomy:write">
                <input
                  type="text"
                  aria-label={`Hindi label for ${item.code}`}
                  value={item.labelHi}
                  onChange={(e) =>
                    persistDraft(
                      draft.map((d) =>
                        d.id === item.id ? { ...d, labelHi: e.target.value } : d
                      )
                    )
                  }
                  className="min-h-[48px] w-full rounded-[8px] border border-[var(--a-line)] bg-[var(--a-surface)] px-2.5 text-sm text-[var(--a-text)]"
                />
              </Can>
            </div>
            <div className="flex items-center gap-1.5 sm:col-span-2">
              <Can permission="taxonomy:write">
                <input
                  type="number"
                  aria-label={`Sort order for ${item.code}`}
                  value={item.sortOrder}
                  onChange={(e) =>
                    persistDraft(
                      draft.map((d) =>
                        d.id === item.id
                          ? { ...d, sortOrder: Number(e.target.value) || 0 }
                          : d
                      )
                    )
                  }
                  className="min-h-[48px] w-16 rounded-[8px] border border-[var(--a-line)] bg-[var(--a-surface)] px-2 text-center text-sm text-[var(--a-text)]"
                />
              </Can>
              <Can permission="taxonomy:write">
                <button
                  type="button"
                  aria-label={`Move ${item.labelEn} up`}
                  onClick={() => moveByIndex(idx, -1)}
                  className="inline-flex h-12 w-10 items-center justify-center rounded-[8px] border border-[var(--a-line)] bg-[var(--a-surface)] text-[var(--a-ink)] hover:bg-[var(--a-tint)]"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
              </Can>
              <Can permission="taxonomy:write">
                <button
                  type="button"
                  aria-label={`Move ${item.labelEn} down`}
                  onClick={() => moveByIndex(idx, 1)}
                  className="inline-flex h-12 w-10 items-center justify-center rounded-[8px] border border-[var(--a-line)] bg-[var(--a-surface)] text-[var(--a-ink)] hover:bg-[var(--a-tint)]"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
              </Can>
            </div>
            <div className="sm:col-span-2 flex justify-end">
              <Can permission="taxonomy:write">
                <button
                  type="button"
                  onClick={() =>
                    persistDraft(
                      draft.map((d) =>
                        d.id === item.id ? { ...d, active: !d.active } : d
                      )
                    )
                  }
                  className={`min-h-[48px] rounded-full px-3.5 text-xs font-bold ${
                    item.active
                      ? "bg-[var(--a-pos-bg)] text-[var(--a-pos)]"
                      : "border border-[var(--a-line)] bg-[var(--a-surface)] text-[var(--a-text-2)]"
                  }`}
                >
                  {item.active ? "Active" : "Archived"}
                </button>
              </Can>
            </div>
          </div>
        ))}
      </div>

      {/* Staging Diff Preview */}
      <div className="rounded-[16px] border border-[var(--a-line)] bg-[var(--a-surface)] p-5 shadow-[var(--a-shadow)]">
        <h2 className="text-base font-semibold text-[var(--a-ink)]">
          Staging Preview (Draft vs. Live v{liveVersion})
        </h2>
        <p className="mt-1 text-sm text-[var(--a-text-2)]">
          {diffCount === 0
            ? "Draft matches live published schema."
            : `${diffCount} modified or pending item(s) staged for v${liveVersion + 1}.`}
        </p>
      </div>

      <ReasonCodeModal
        open={publishOpen}
        title={`Publish Taxonomy Snapshot v${liveVersion + 1}`}
        description="Publishes validated labels across onboarding and profile editors and logs a versioned audit record."
        confirmLabel="Publish Now"
        reasonOptions={PUBLISH_REASONS}
        onCancel={() => setPublishOpen(false)}
        onConfirm={(reasonCode) => {
          const res = publishTaxonomySchema(session, draft, reasonCode);
          setLive(res.live);
          setLiveVersion(res.liveVersion);
          setPublishOpen(false);
          setNotice(`Published taxonomy schema v${res.liveVersion}.`);
        }}
      />
    </div>
  );
}
