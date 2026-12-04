"use client";

import React, { useEffect, useMemo, useState } from "react";
import { History, Plus, Save, UploadCloud } from "lucide-react";
import { can } from "@/portals/auth/permissions";
import { usePortalSession } from "@/portals/guards/PortalSessionContext";
import type { TaxonomyGroup, TaxonomyItem } from "@/portals/mock/portalData";
import {
  getTaxonomyState,
  publishTaxonomySchema,
  saveTaxonomyDraft,
  validateTaxonomySchema,
} from "@/portals/services/taxonomyService";
import { Can } from "@/portals/ui/Can";
import { ReasonCodeModal } from "@/portals/ui/ReasonCodeModal";
import {
  AdminDrawer,
  AdminEmptyState,
  AdminKpiStrip,
  AdminPageHeader,
  AdminSkeleton,
  AdminTable,
  AdminToastStack,
  formatIstTimestamp,
  type AdminToast,
} from "@/components/admin/AdminPrimitives";
import {
  appendAdminNotification,
  readAdminDensity,
  readTaxonomyHistory,
  recordTaxonomyHistorySnapshot,
  writeAdminDensity,
  type AdminDensity,
  type TaxonomyVersionSnapshot,
} from "@/components/admin/adminStorage";

const GROUPS: readonly { id: TaxonomyGroup; label: string }[] = [
  { id: "gender", label: "Gender Identities" },
  { id: "pronouns", label: "Pronouns" },
  { id: "orientation", label: "Orientations" },
  { id: "interests", label: "Interests & Vibes" },
];

export function TaxonomyPortalView() {
  const { session } = usePortalSession();
  const [draft, setDraft] = useState<TaxonomyItem[]>([]);
  const [live, setLive] = useState<TaxonomyItem[]>([]);
  const [liveVersion, setLiveVersion] = useState(14);
  const [activeGroup, setActiveGroup] = useState<TaxonomyGroup>("gender");
  const [history, setHistory] = useState<TaxonomyVersionSnapshot[]>([]);
  const [inspectVersion, setInspectVersion] =
    useState<TaxonomyVersionSnapshot | null>(null);
  const [publishOpen, setPublishOpen] = useState(false);
  const [density, setDensity] = useState<AdminDensity>("comfortable");
  const [toasts, setToasts] = useState<AdminToast[]>([]);

  const [newCode, setNewCode] = useState("");
  const [newEn, setNewEn] = useState("");
  const [newHi, setNewHi] = useState("");

  function pushToast(toast: Omit<AdminToast, "id">) {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [{ ...toast, id }, ...prev].slice(0, 3));
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5500);
  }

  useEffect(() => {
    setDensity(readAdminDensity());
    setHistory(readTaxonomyHistory());
  }, []);

  useEffect(() => {
    if (!session) return;
    const state = getTaxonomyState(session);
    setDraft(state.draft);
    setLive(state.live);
    setLiveVersion(state.liveVersion);
  }, [session]);

  const issues = useMemo(() => validateTaxonomySchema(draft), [draft]);

  const diffList = useMemo(() => {
    const liveMap = new Map(live.map((i) => [i.id, i]));
    const changes: {
      id: string;
      code: string;
      group: TaxonomyGroup;
      kind: "Added" | "Modified";
      summary: string;
    }[] = [];

    for (const item of draft) {
      const prev = liveMap.get(item.id);
      if (!prev) {
        changes.push({
          id: item.id,
          code: item.code,
          group: item.group,
          kind: "Added",
          summary: `${item.labelEn} / ${item.labelHi}`,
        });
      } else {
        const diffs: string[] = [];
        if (prev.labelEn !== item.labelEn)
          diffs.push(`EN: "${prev.labelEn}" -> "${item.labelEn}"`);
        if (prev.labelHi !== item.labelHi)
          diffs.push(`HI: "${prev.labelHi}" -> "${item.labelHi}"`);
        if (prev.active !== item.active)
          diffs.push(item.active ? "Reactivated" : "Paused");
        if (prev.sortOrder !== item.sortOrder)
          diffs.push(`Order #${prev.sortOrder} -> #${item.sortOrder}`);
        if (diffs.length > 0) {
          changes.push({
            id: item.id,
            code: item.code,
            group: item.group,
            kind: "Modified",
            summary: diffs.join(" · "),
          });
        }
      }
    }
    return changes;
  }, [draft, live]);

  const visibleGroupItems = useMemo(
    () =>
      draft
        .filter((i) => i.group === activeGroup)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [draft, activeGroup]
  );

  if (!session) return <AdminSkeleton rows={4} />;

  function updateItem(id: string, patch: Partial<TaxonomyItem>) {
    setDraft((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  }

  function handleToggleActive(item: TaxonomyItem) {
    const previousState = item.active;
    updateItem(item.id, { active: !previousState });
    pushToast({
      message: `${item.labelEn} marked ${!previousState ? "active" : "paused"} in draft.`,
      undoLabel: "Undo",
      onUndo: () => updateItem(item.id, { active: previousState }),
    });
  }

  function handleAddTerm(e: React.FormEvent) {
    e.preventDefault();
    const cleanCode = newCode.trim().toLowerCase().replace(/\s+/g, "_");
    if (!cleanCode || !newEn.trim() || !newHi.trim()) {
      pushToast({
        message: "Slug code, English label, and Hindi label are all required.",
      });
      return;
    }
    const maxOrder = visibleGroupItems.reduce(
      (max, i) => Math.max(max, i.sortOrder),
      0
    );
    const created: TaxonomyItem = {
      id: `tax-${Date.now().toString(36)}`,
      group: activeGroup,
      code: cleanCode,
      labelEn: newEn.trim(),
      labelHi: newHi.trim(),
      active: true,
      sortOrder: maxOrder + 1,
    };
    setDraft((prev) => [...prev, created]);
    setNewCode("");
    setNewEn("");
    setNewHi("");
    pushToast({
      message: `Added "${created.labelEn}" to staging draft.`,
    });
  }

  function handleSaveDraft() {
    if (!session) return;
    saveTaxonomyDraft(session, draft);
    pushToast({ message: "Staging draft saved to local schema store." });
  }

  function handlePublish(reasonCode: string, note: string) {
    if (!session) return;
    const res = publishTaxonomySchema(session, draft, reasonCode);
    setLive(res.live);
    setLiveVersion(res.liveVersion);
    const nextHist = recordTaxonomyHistorySnapshot({
      version: res.liveVersion,
      publishedAt: new Date().toISOString(),
      publishedBy: `${session.userId} (${session.actingAs ?? session.role})`,
      reasonCode: note ? `${reasonCode}: ${note}` : reasonCode,
      itemCount: res.live.length,
      items: res.live,
    });
    setHistory(nextHist);
    appendAdminNotification({
      title: `Taxonomy v${res.liveVersion} published`,
      detail: `${diffList.length} staging changes shipped (${reasonCode}).`,
      timeLabel: "Just now",
      href: "/admin/taxonomy",
    });
    setPublishOpen(false);
    pushToast({
      message: `Published live taxonomy snapshot v${res.liveVersion}.`,
    });
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        eyebrow="Bilingual EN + HI Schema"
        title="Dynamic Taxonomy Manager"
        purpose="Maintain localized identity labels, pronouns, orientations, and interests across English & Devanagari Hindi with immutable version history."
        actions={
          <>
            <Can permission="taxonomy:write" mode="disable">
              <button
                type="button"
                onClick={handleSaveDraft}
                className="inline-flex items-center gap-1.5 rounded-[8px] border border-[var(--a-line)] bg-[var(--a-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--a-ink)] hover:bg-[var(--a-tint-2)] disabled:opacity-50"
              >
                <Save className="h-3.5 w-3.5" />
                Save Draft
              </button>
            </Can>
            <Can permission="taxonomy:publish" mode="disable">
              <button
                type="button"
                disabled={issues.length > 0 || diffList.length === 0}
                onClick={() => setPublishOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-[8px] bg-[var(--a-ink)] px-4 py-2 text-xs font-semibold text-[var(--a-on-ink)] hover:bg-[var(--a-ink-hover)] disabled:opacity-50"
              >
                <UploadCloud className="h-3.5 w-3.5" />
                Publish v{liveVersion + 1} ({diffList.length} changes)
              </button>
            </Can>
          </>
        }
      />

      <AdminKpiStrip
        items={[
          {
            label: "Live Snapshot",
            value: `v${liveVersion}`,
            meta: `${live.filter((i) => i.active).length} active consumer terms`,
            highlight: true,
          },
          {
            label: "Staged Changes",
            value: diffList.length,
            meta: diffList.length === 0 ? "Draft synced with live" : "Unpublished delta",
            tone: diffList.length > 0 ? "warning" : "default",
          },
          {
            label: "Schema Integrity",
            value: issues.length === 0 ? "Valid" : `${issues.length} errors`,
            meta:
              issues.length === 0
                ? "Unique order & EN/HI complete"
                : issues[0].message,
            tone: issues.length === 0 ? "positive" : "negative",
          },
          {
            label: "Published History",
            value: history.length,
            meta: "Immutable snapshots stored",
          },
        ]}
      />

      {issues.length > 0 ? (
        <div
          role="alert"
          className="rounded-[12px] border border-[var(--a-neg)] bg-[var(--a-neg-bg)] p-4 text-xs text-[var(--a-neg)]"
        >
          <p className="font-semibold">
            Schema validation blocks publishing until fixed:
          </p>
          <ul className="mt-1 list-disc pl-5">
            {issues.map((iss, idx) => (
              <li key={idx}>
                [{iss.group}] {iss.message}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left 8 cols: Group Editor */}
        <div className="space-y-4 lg:col-span-8">
          <div className="flex flex-wrap gap-2">
            {GROUPS.map((g) => {
              const active = g.id === activeGroup;
              const count = draft.filter((i) => i.group === g.id).length;
              return (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setActiveGroup(g.id)}
                  className={`rounded-[8px] border px-3 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? "border-[var(--a-aqua)] bg-[var(--a-ink)] text-[var(--a-on-ink)]"
                      : "border-[var(--a-line)] bg-[var(--a-surface)] text-[var(--a-text-2)] hover:bg-[var(--a-tint-2)]"
                  }`}
                >
                  {g.label} ({count})
                </button>
              );
            })}
          </div>

          <AdminTable
            rows={visibleGroupItems}
            rowKey={(r) => r.id}
            density={density}
            onToggleDensity={() => {
              const next = density === "compact" ? "comfortable" : "compact";
              setDensity(next);
              writeAdminDensity(next);
            }}
            columns={[
              {
                key: "order",
                header: "Order",
                sortValue: (r) => r.sortOrder,
                render: (r) =>
                  can(session, "taxonomy:write") ? (
                    <input
                      type="number"
                      aria-label={`Sort order for ${r.code}`}
                      value={r.sortOrder}
                      onChange={(e) =>
                        updateItem(r.id, {
                          sortOrder: Math.max(1, Number(e.target.value) || 1),
                        })
                      }
                      className="w-16 rounded-[6px] border border-[var(--a-line)] bg-[var(--a-canvas)] px-2 py-1 text-xs tabular-nums"
                    />
                  ) : (
                    <span className="tabular-nums font-mono text-xs">
                      #{r.sortOrder}
                    </span>
                  ),
              },
              {
                key: "code",
                header: "Slug",
                sortValue: (r) => r.code,
                render: (r) => (
                  <code className="text-xs font-semibold text-[var(--a-ink)]">
                    {r.code}
                  </code>
                ),
              },
              {
                key: "en",
                header: "English Label",
                sortValue: (r) => r.labelEn,
                render: (r) =>
                  can(session, "taxonomy:write") ? (
                    <input
                      type="text"
                      value={r.labelEn}
                      onChange={(e) =>
                        updateItem(r.id, { labelEn: e.target.value })
                      }
                      className="w-full min-w-[120px] rounded-[6px] border border-[var(--a-line)] bg-[var(--a-canvas)] px-2.5 py-1 text-xs"
                    />
                  ) : (
                    <span className="text-xs">{r.labelEn}</span>
                  ),
              },
              {
                key: "hi",
                header: "Hindi (Devanagari)",
                render: (r) =>
                  can(session, "taxonomy:write") ? (
                    <input
                      type="text"
                      value={r.labelHi}
                      onChange={(e) =>
                        updateItem(r.id, { labelHi: e.target.value })
                      }
                      className="w-full min-w-[120px] rounded-[6px] border border-[var(--a-line)] bg-[var(--a-canvas)] px-2.5 py-1 text-xs"
                    />
                  ) : (
                    <span className="text-xs">{r.labelHi}</span>
                  ),
              },
              {
                key: "status",
                header: "Status",
                render: (r) =>
                  can(session, "taxonomy:write") ? (
                    <button
                      type="button"
                      onClick={() => handleToggleActive(r)}
                      className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                        r.active
                          ? "bg-[var(--a-pos-bg)] text-[var(--a-pos)]"
                          : "bg-[var(--a-warn-bg)] text-[var(--a-warn)]"
                      }`}
                    >
                      {r.active ? "Active" : "Paused"}
                    </button>
                  ) : (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                        r.active
                          ? "bg-[var(--a-pos-bg)] text-[var(--a-pos)]"
                          : "bg-[var(--a-tint)] text-[var(--a-text-2)]"
                      }`}
                    >
                      {r.active ? "Active" : "Paused"}
                    </span>
                  ),
              },
            ]}
          />

          <Can permission="taxonomy:write" mode="hide">
            <form
              onSubmit={handleAddTerm}
              className="grid grid-cols-1 gap-3 rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] p-4 sm:grid-cols-4"
            >
              <input
                type="text"
                value={newCode}
                onChange={(e) => setNewCode(e.target.value)}
                placeholder="slug_code"
                className="rounded-[8px] border border-[var(--a-line)] bg-[var(--a-canvas)] px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={newEn}
                onChange={(e) => setNewEn(e.target.value)}
                placeholder="English term"
                className="rounded-[8px] border border-[var(--a-line)] bg-[var(--a-canvas)] px-3 py-2 text-xs"
              />
              <input
                type="text"
                value={newHi}
                onChange={(e) => setNewHi(e.target.value)}
                placeholder="हिन्दी लेबल"
                className="rounded-[8px] border border-[var(--a-line)] bg-[var(--a-canvas)] px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="inline-flex items-center justify-center gap-1.5 rounded-[8px] bg-[var(--a-ink)] px-3 py-2 text-xs font-semibold text-[var(--a-on-ink)] hover:bg-[var(--a-ink-hover)]"
              >
                <Plus className="h-3.5 w-3.5" />
                Add to {activeGroup}
              </button>
            </form>
          </Can>
        </div>

        {/* Right 4 cols: Staging Diff & Version History */}
        <div className="space-y-5 lg:col-span-4">
          <div className="rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] p-4 shadow-[var(--a-shadow)]">
            <h3 className="text-sm font-semibold text-[var(--a-ink)]">
              Staging Diff vs Live v{liveVersion}
            </h3>
            <p className="mt-0.5 text-xs text-[var(--a-text-2)]">
              Review field-level edits before publishing to client apps.
            </p>
            {diffList.length === 0 ? (
              <div className="mt-3">
                <AdminEmptyState
                  title="No pending schema deltas"
                  description="Modify labels, order, or add a new bilingual term to preview a release diff."
                />
              </div>
            ) : (
              <div className="mt-3 max-h-64 space-y-2 overflow-y-auto">
                {diffList.map((d) => (
                  <div
                    key={d.id}
                    className="rounded-[8px] border border-[var(--a-line)] bg-[var(--a-canvas)] p-2.5 text-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <code className="font-semibold text-[var(--a-ink)]">
                        {d.group}.{d.code}
                      </code>
                      <span
                        className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                          d.kind === "Added"
                            ? "bg-[var(--a-pos-bg)] text-[var(--a-pos)]"
                            : "bg-[var(--a-warn-bg)] text-[var(--a-warn)]"
                        }`}
                      >
                        {d.kind}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[var(--a-text-2)]">
                      {d.summary}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="rounded-[12px] border border-[var(--a-line)] bg-[var(--a-surface)] p-4 shadow-[var(--a-shadow)]">
            <div className="flex items-center gap-2">
              <History className="h-4 w-4 text-[var(--a-pos)]" />
              <h3 className="text-sm font-semibold text-[var(--a-ink)]">
                Versioned Publish History
              </h3>
            </div>
            <p className="mt-0.5 text-xs text-[var(--a-text-2)]">
              Read-only snapshots archived on every schema promotion.
            </p>
            <div className="mt-3 space-y-2">
              {history.map((snap) => (
                <button
                  key={snap.version}
                  type="button"
                  onClick={() => setInspectVersion(snap)}
                  className="w-full rounded-[8px] border border-[var(--a-line)] bg-[var(--a-canvas)] p-3 text-left transition-colors hover:bg-[var(--a-tint-2)]"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[var(--a-ink)]">
                      Snapshot v{snap.version}
                    </span>
                    <span className="tabular-nums text-[11px] text-[var(--a-text-2)]">
                      {snap.itemCount} terms
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-[var(--a-text-2)]">
                    {snap.reasonCode}
                  </p>
                  <p className="mt-0.5 tabular-nums text-[10px] text-[var(--a-text-2)]">
                    {formatIstTimestamp(snap.publishedAt)} · {snap.publishedBy}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      <ReasonCodeModal
        open={publishOpen}
        title={`Publish Taxonomy v${liveVersion + 1}`}
        description={`Promote ${diffList.length} staging updates to live discovery & onboarding taxonomy.`}
        confirmLabel="Publish Live Snapshot"
        reasonOptions={[
          { code: "INCLUSIVITY_EXPANSION", label: "Inclusivity & Localization Expansion" },
          { code: "INTEREST_SEASONAL_REFRESH", label: "Seasonal Interest Chips Update" },
          { code: "TRANSLATION_QA_FIX", label: "Hindi Devanagari Copy Correction" },
        ]}
        onCancel={() => setPublishOpen(false)}
        onConfirm={handlePublish}
      />

      <AdminDrawer
        open={Boolean(inspectVersion)}
        title={`Taxonomy Snapshot v${inspectVersion?.version ?? ""}`}
        idLabel={inspectVersion?.publishedBy ?? ""}
        statusLabel="Read-Only Archive"
        timestampLabel={
          inspectVersion ? formatIstTimestamp(inspectVersion.publishedAt) : ""
        }
        onClose={() => setInspectVersion(null)}
      >
        {inspectVersion ? (
          <div className="space-y-3 text-xs">
            <p className="rounded-[8px] border border-[var(--a-line)] bg-[var(--a-tint)] p-3 text-[var(--a-ink)]">
              Reason: <strong>{inspectVersion.reasonCode}</strong>
            </p>
            <div className="divide-y divide-[var(--a-line)] rounded-[10px] border border-[var(--a-line)]">
              {inspectVersion.items.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center justify-between gap-2 px-3 py-2"
                >
                  <div>
                    <p className="font-semibold text-[var(--a-ink)]">
                      {item.labelEn} / {item.labelHi}
                    </p>
                    <p className="font-mono text-[10px] text-[var(--a-text-2)]">
                      {item.group}.{item.code}
                    </p>
                  </div>
                  <span className="text-[11px] font-medium text-[var(--a-text-2)]">
                    {item.active ? "Active" : "Paused"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </AdminDrawer>

      <AdminToastStack
        toasts={toasts}
        onDismiss={(id) => setToasts((p) => p.filter((t) => t.id !== id))}
      />
    </div>
  );
}
