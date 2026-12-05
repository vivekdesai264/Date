"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Eye,
  Lock,
  Plus,
  Rocket,
} from "lucide-react";
import {
  canPublishTaxonomy,
  readAdminRoleFromCookie,
  type AdminRole,
} from "@/lib/roles";
import {
  fetchTaxonomyItems,
  publishTaxonomySnapshot,
  saveTaxonomyItemsLocal,
  type TaxonomyCategory,
  type TaxonomyItem,
} from "@/services/admin";

const CATEGORY_LABELS: Record<TaxonomyCategory, string> = {
  gender_identity: "Gender Identities",
  custom_pronoun: "Custom Pronouns",
  sexual_orientation: "Sexual Orientations",
  interest_tag: "Interest Tags",
};

export function TaxonomyManager() {
  const [items, setItems] = useState<TaxonomyItem[]>([]);
  const [activeCategory, setActiveCategory] =
    useState<TaxonomyCategory>("gender_identity");
  const [role, setRole] = useState<AdminRole>("MODERATOR");

  const [newLabel, setNewLabel] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [validationError, setValidationError] = useState("");
  const [showStagingPreview, setShowStagingPreview] = useState(false);
  const [publishStatus, setPublishStatus] = useState("");

  useEffect(() => {
    setRole(readAdminRoleFromCookie());
    void fetchTaxonomyItems().then(setItems);
  }, []);

  const filtered = useMemo(
    () =>
      items
        .filter((i) => i.category === activeCategory)
        .sort((a, b) => a.sortOrder - b.sortOrder),
    [items, activeCategory]
  );

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError("");
    const trimmed = newLabel.trim();
    if (trimmed.length < 2 || trimmed.length > 36) {
      setValidationError(
        "Schema error: Label must be between 2 and 36 characters."
      );
      return;
    }

    const slug = trimmed
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    if (!slug) {
      setValidationError(
        "Schema error: Label must contain alphanumeric characters."
      );
      return;
    }

    if (items.some((i) => i.category === activeCategory && i.slug === slug)) {
      setValidationError(
        `Schema error: Duplicate slug "${slug}" in ${CATEGORY_LABELS[activeCategory]}.`
      );
      return;
    }

    const nextOrder =
      filtered.length > 0 ? filtered[filtered.length - 1].sortOrder + 1 : 1;
    setItems((prev) => {
      const next = [
        ...prev,
        {
          id: `tax-${Date.now()}`,
          category: activeCategory,
          label: trimmed,
          slug,
          sortOrder: nextOrder,
          active: true,
          description: newDescription.trim() || undefined,
        },
      ];
      saveTaxonomyItemsLocal(next);
      return next;
    });
    setNewLabel("");
    setNewDescription("");
  };

  const handleToggleActive = (id: string) => {
    setItems((prev) => {
      const next = prev.map((item) =>
        item.id === id ? { ...item, active: !item.active } : item
      );
      saveTaxonomyItemsLocal(next);
      return next;
    });
  };

  const handleMove = (id: string, dir: -1 | 1) => {
    const idx = filtered.findIndex((i) => i.id === id);
    const swapIdx = idx + dir;
    if (idx < 0 || swapIdx < 0 || swapIdx >= filtered.length) return;

    const a = filtered[idx];
    const b = filtered[swapIdx];
    setItems((prev) => {
      const next = prev.map((item) => {
        if (item.id === a.id) return { ...item, sortOrder: b.sortOrder };
        if (item.id === b.id) return { ...item, sortOrder: a.sortOrder };
        return item;
      });
      saveTaxonomyItemsLocal(next);
      return next;
    });
  };

  const handlePublish = async () => {
    if (!canPublishTaxonomy(role)) return;
    const res = await publishTaxonomySnapshot(items, role);
    setPublishStatus(res.message);
  };

  const publishAllowed = canPublishTaxonomy(role);
  const activeCount = items.filter((i) => i.active).length;
  const archivedCount = items.length - activeCount;

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-medium tracking-tight text-slate-900">
            Taxonomy Manager
          </h1>
          <p className="mt-1 text-sm font-normal text-slate-500">
            Manage inclusive gender identities, pronouns, orientations, and interest tags.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowStagingPreview((v) => !v)}
            className="min-h-[44px] px-4 rounded-xl bg-white border border-slate-200/80 text-slate-700 text-sm font-medium inline-flex items-center gap-2 hover:bg-slate-50 cursor-pointer"
          >
            <Eye className="w-4 h-4 text-[#165CE0]" />
            {showStagingPreview ? "Hide preview" : "Staging preview"}
          </button>

          <button
            type="button"
            disabled={!publishAllowed}
            onClick={() => void handlePublish()}
            className={`min-h-[44px] px-4 rounded-xl text-sm font-medium inline-flex items-center gap-2 transition-colors ${
              publishAllowed
                ? "bg-[#165CE0] text-white hover:bg-[#124EC2] cursor-pointer"
                : "bg-slate-100 text-slate-400 cursor-not-allowed"
            }`}
          >
            {publishAllowed ? (
              <Rocket className="w-4 h-4" />
            ) : (
              <Lock className="w-4 h-4" />
            )}
            {publishAllowed ? "Publish to live" : "Super Admin only"}
          </button>
        </div>
      </header>

      {/* Compact KPI Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl bg-white border border-slate-200/80 p-4">
          <p className="text-xs font-medium text-slate-500">Total labels</p>
          <p className="mt-1 text-2xl font-medium text-slate-900">
            {items.length}
          </p>
        </div>
        <div className="rounded-xl bg-white border border-slate-200/80 p-4">
          <p className="text-xs font-medium text-slate-500">Active</p>
          <p className="mt-1 text-2xl font-medium text-emerald-600">
            {activeCount}
          </p>
        </div>
        <div className="rounded-xl bg-white border border-slate-200/80 p-4">
          <p className="text-xs font-medium text-slate-500">Archived</p>
          <p className="mt-1 text-2xl font-medium text-slate-600">
            {archivedCount}
          </p>
        </div>
        <div className="rounded-xl bg-white border border-slate-200/80 p-4">
          <p className="text-xs font-medium text-slate-500">Category</p>
          <p className="mt-1 text-base font-medium text-[#165CE0] truncate">
            {CATEGORY_LABELS[activeCategory]}
          </p>
        </div>
      </div>

      {publishStatus && (
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-medium text-emerald-700 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          {publishStatus}
        </div>
      )}

      {/* Category Tabs */}
      <div className="flex flex-wrap gap-2">
        {(Object.keys(CATEGORY_LABELS) as TaxonomyCategory[]).map((cat) => {
          const active = activeCategory === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => {
                setActiveCategory(cat);
                setValidationError("");
              }}
              className={`min-h-[40px] px-4 rounded-xl text-sm font-medium transition-colors cursor-pointer ${
                active
                  ? "bg-[#165CE0] text-white"
                  : "bg-white border border-slate-200/80 text-slate-600 hover:bg-slate-50"
              }`}
            >
              {CATEGORY_LABELS[cat]}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-5">
          <form
            onSubmit={handleAddItem}
            className="rounded-xl bg-white border border-slate-200/80 p-5 space-y-4"
          >
            <h2 className="text-sm font-medium text-slate-900">
              Add label to {CATEGORY_LABELS[activeCategory]}
            </h2>
            {validationError && (
              <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm font-medium text-rose-700">
                {validationError}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={newLabel}
                onChange={(e) => setNewLabel(e.target.value)}
                placeholder="Label (e.g. Agender)"
                className="min-h-[44px] px-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200/80 text-sm text-slate-900 focus:outline-none focus:border-[#165CE0]"
              />
              <input
                type="text"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Optional schema note"
                className="min-h-[44px] px-3.5 rounded-xl bg-[#F8FAFC] border border-slate-200/80 text-sm text-slate-900 focus:outline-none focus:border-[#165CE0]"
              />
            </div>
            <button
              type="submit"
              className="min-h-[44px] px-4 rounded-xl bg-[#165CE0] text-white text-sm font-medium inline-flex items-center gap-2 hover:bg-[#124EC2] cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Add label
            </button>
          </form>

          <div className="rounded-xl bg-white border border-slate-200/80 overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[540px]">
              <thead>
                <tr className="border-b border-slate-200/80 bg-[#F8FAFC] text-xs font-medium text-slate-500">
                  <th className="py-3 px-4">Order</th>
                  <th className="py-3 px-4">Label</th>
                  <th className="py-3 px-4">Slug</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Reorder</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/70 text-sm">
                {filtered.map((item, idx) => (
                  <tr key={item.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono text-xs text-slate-500">
                      #{item.sortOrder}
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-900">
                      <div>{item.label}</div>
                      {item.localeHi && (
                        <div className="text-xs font-normal text-slate-500">
                          HI: {item.localeHi}
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-500">
                      /{item.slug}
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => handleToggleActive(item.id)}
                        className={`min-h-[32px] px-3 rounded-full text-xs font-medium cursor-pointer ${
                          item.active
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {item.active ? "Active" : "Archived"}
                      </button>
                    </td>
                    <td className="py-3 px-4">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMove(item.id, -1)}
                          aria-label="Move up"
                          className="w-8 h-8 rounded-lg bg-[#F8FAFC] border border-slate-200/80 text-slate-600 flex items-center justify-center disabled:opacity-40 cursor-pointer"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === filtered.length - 1}
                          onClick={() => handleMove(item.id, 1)}
                          aria-label="Move down"
                          className="w-8 h-8 rounded-lg bg-[#F8FAFC] border border-slate-200/80 text-slate-600 flex items-center justify-center disabled:opacity-40 cursor-pointer"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-4">
          <div className="rounded-xl bg-white border border-slate-200/80 p-5 space-y-4">
            <h2 className="text-sm font-medium text-slate-900">
              {showStagingPreview ? "Staging chip preview" : "Active schema"}
            </h2>
            <div className="flex flex-wrap gap-2">
              {filtered
                .filter((i) => i.active)
                .map((i) => (
                  <span
                    key={i.id}
                    className="px-3 py-1 rounded-full bg-[#EFEBF5] text-[#165CE0] text-xs font-medium"
                  >
                    {i.label}
                  </span>
                ))}
            </div>
            <p className="text-xs text-slate-500 leading-relaxed">
              Archived labels remain valid for existing profiles and are hidden from new onboarding flows.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
