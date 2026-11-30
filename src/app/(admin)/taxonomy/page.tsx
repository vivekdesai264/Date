"use client";

import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import api, { ApiError } from "@/lib/api";
import { useAuth } from "@/lib/auth/AuthContext";
import { hasPermission } from "@/lib/permissions";
import { formatToIST } from "@/lib/utils";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { Skeleton } from "@/components/ui/Skeleton";
import { ErrorState } from "@/components/ui/ErrorState";
import { EmptyState } from "@/components/ui/EmptyState";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { useToast } from "@/components/ui/Toast";
import { TaxonomyDrawer } from "./TaxonomyDrawer";
import { TaxonomyValidationModal } from "./TaxonomyValidationModal";
import { TaxonomyPreviewModal } from "./TaxonomyPreviewModal";
import { TaxonomyPublishModal } from "./TaxonomyPublishModal";
import type {
  TaxonomyCategoryKey,
  TaxonomyItem,
  TaxonomyResponse,
  TaxonomyDraftResponse,
  TaxonomyLanguage,
  TaxonomyValidateResponse,
  TaxonomyPreviewResponse,
} from "@/lib/types";
import {
  Tag,
  Search,
  Filter,
  Plus,
  ArrowUp,
  ArrowDown,
  GripVertical,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Eye,
  Send,
  Languages,
  Archive,
  RefreshCw,
  Shield,
} from "lucide-react";

interface TabConfig {
  key: TaxonomyCategoryKey;
  label: string;
  description: string;
  singular: string;
}

const TABS: TabConfig[] = [
  {
    key: "gender_identities",
    label: "Gender Identities",
    description: "Inclusive self-identification options declared during profile onboarding.",
    singular: "Gender Identity",
  },
  {
    key: "pronouns",
    label: "Pronouns",
    description: "Third-person pronouns displayed on diner & companion profiles.",
    singular: "Pronoun",
  },
  {
    key: "sexual_orientations",
    label: "Sexual Orientations",
    description: "Queer and inclusive relationship orientation tags.",
    singular: "Sexual Orientation",
  },
  {
    key: "interest_tags",
    label: "Interest Tags",
    description: "Date activities, hobbies, and safe companionship lifestyle badges.",
    singular: "Interest Tag",
  },
];

export default function TaxonomyPage() {
  const { permissions } = useAuth();
  const queryClient = useQueryClient();
  const { showToast } = useToast();

  const [activeTab, setActiveTab] = useState<TaxonomyCategoryKey>("gender_identities");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "ARCHIVED">("ALL");

  // Drawer & Modals state
  const [drawerOpen, setDrawerOpen] = useState<boolean>(false);
  const [editingItem, setEditingItem] = useState<TaxonomyItem | null>(null);

  const [validationModalOpen, setValidationModalOpen] = useState<boolean>(false);
  const [validationData, setValidationData] = useState<TaxonomyValidateResponse | null>(null);
  const [isValidating, setIsValidating] = useState<boolean>(false);

  const [previewModalOpen, setPreviewModalOpen] = useState<boolean>(false);
  const [previewData, setPreviewData] = useState<TaxonomyPreviewResponse | null>(null);
  const [isPreviewLoading, setIsPreviewLoading] = useState<boolean>(false);

  const [publishModalOpen, setPublishModalOpen] = useState<boolean>(false);
  const [concurrencyConflict, setConcurrencyConflict] = useState<string | null>(null);

  // Archive confirmation
  const [archiveTargetItem, setArchiveTargetItem] = useState<TaxonomyItem | null>(null);
  const [discardConfirmOpen, setDiscardConfirmOpen] = useState<boolean>(false);

  // Drag and drop state
  const [draggedItemIndex, setDraggedItemIndex] = useState<number | null>(null);

  // Role permissions
  const canEdit = hasPermission(permissions, "taxonomy:edit");
  const canPublish = hasPermission(permissions, "taxonomy:publish");
  const isViewOnly = !canEdit;

  // 1. Fetch published taxonomy
  const {
    data: publishedTaxonomy,
    isLoading: isTaxonomyLoading,
    isError: isTaxonomyError,
    error: taxonomyError,
    refetch: refetchTaxonomy,
  } = useQuery<TaxonomyResponse>({
    queryKey: ["taxonomy", "published"],
    queryFn: () => api.getTaxonomy(),
  });

  // 2. Fetch active draft
  const { data: draftResponse, refetch: refetchDraft } = useQuery<TaxonomyDraftResponse>({
    queryKey: ["taxonomy", "draft"],
    queryFn: () => api.getTaxonomyDraft(),
  });

  // 3. Fetch supported languages
  const { data: languagesResponse } = useQuery<{ languages: TaxonomyLanguage[] }>({
    queryKey: ["taxonomy", "languages"],
    queryFn: () => api.getTaxonomyLanguages(),
  });

  const languages = languagesResponse?.languages || [
    { code: "en", name: "English", is_default: true },
  ];

  const activeDraft = draftResponse?.draft;
  const currentCategoryData: TaxonomyItem[] =
    activeDraft?.categories[activeTab] ||
    publishedTaxonomy?.categories[activeTab] ||
    [];

  const currentEtag = publishedTaxonomy?.etag || '"tx_etag_default"';
  const currentVersion = publishedTaxonomy?.version || "v1.0";

  // Mutations
  const saveCategoryMutation = useMutation({
    mutationFn: async (updatedItems: TaxonomyItem[]) => {
      setConcurrencyConflict(null);
      return api.saveTaxonomyDraft(currentEtag, activeTab, updatedItems);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxonomy", "draft"] });
      showToast({ title: "Draft Updated", message: "Changes saved to dynamic taxonomy draft.", type: "success" });
    },
    onError: (err: ApiError) => {
      if (err.status === 409) {
        setConcurrencyConflict(
          err.message || "Someone else modified taxonomy in another session. Please reload.",
        );
      } else {
        showToast({ title: "Save Failed", message: err.message, type: "error" });
      }
    },
  });

  const discardDraftMutation = useMutation({
    mutationFn: () => api.discardTaxonomyDraft(),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["taxonomy", "draft"] });
      queryClient.invalidateQueries({ queryKey: ["taxonomy", "published"] });
      showToast({ title: "Draft Discarded", message: "Reverted all changes back to published version.", type: "info" });
    },
    onError: (err: ApiError) => {
      showToast({ title: "Discard Failed", message: err.message, type: "error" });
    },
  });

  // Filtered Items for display
  const filteredItems = currentCategoryData
    .filter((item) => {
      if (statusFilter === "ACTIVE") return item.is_active;
      if (statusFilter === "ARCHIVED") return !item.is_active;
      return true;
    })
    .filter((item) => {
      if (!searchQuery.trim()) return true;
      const query = searchQuery.toLowerCase();
      const inLabel = item.default_label.toLowerCase().includes(query);
      const inKey = item.key.toLowerCase().includes(query);
      const inTranslations = Object.values(item.localized_labels || {}).some((l) =>
        l.toLowerCase().includes(query),
      );
      return inLabel || inKey || inTranslations;
    })
    .sort((a, b) => a.sort_order - b.sort_order);

  // Handlers for Drawer & Actions
  const handleOpenAdd = () => {
    setEditingItem(null);
    setDrawerOpen(true);
  };

  const handleOpenEdit = (item: TaxonomyItem) => {
    setEditingItem(item);
    setDrawerOpen(true);
  };

  const handleSaveItem = async (savedItem: TaxonomyItem) => {
    const existingIndex = currentCategoryData.findIndex((i) => i.key === savedItem.key);
    let nextItems: TaxonomyItem[];

    if (existingIndex >= 0) {
      nextItems = [...currentCategoryData];
      nextItems[existingIndex] = {
        ...savedItem,
        sort_order: currentCategoryData[existingIndex].sort_order,
      };
    } else {
      const maxSortOrder = currentCategoryData.reduce((max, i) => Math.max(max, i.sort_order), 0);
      nextItems = [
        ...currentCategoryData,
        {
          ...savedItem,
          sort_order: maxSortOrder + 1,
        },
      ];
    }

    await saveCategoryMutation.mutateAsync(nextItems);
  };

  // Keyboard and Drag-and-Drop Sorting
  const moveItemOrder = (index: number, direction: "UP" | "DOWN") => {
    if (isViewOnly) return;
    const targetIndex = direction === "UP" ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= filteredItems.length) return;

    const newSortedList = [...filteredItems];
    const temp = newSortedList[index];
    newSortedList[index] = newSortedList[targetIndex];
    newSortedList[targetIndex] = temp;

    // Re-assign 1-based sort orders
    const updatedCategoryItems = newSortedList.map((item, idx) => ({
      ...item,
      sort_order: idx + 1,
    }));

    saveCategoryMutation.mutate(updatedCategoryItems);
  };

  const handleDragStart = (index: number) => {
    if (isViewOnly) return;
    setDraggedItemIndex(index);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = (dropIndex: number) => {
    if (isViewOnly || draggedItemIndex === null || draggedItemIndex === dropIndex) return;

    const newSortedList = [...filteredItems];
    const [draggedItem] = newSortedList.splice(draggedItemIndex, 1);
    newSortedList.splice(dropIndex, 0, draggedItem);

    const updatedCategoryItems = newSortedList.map((item, idx) => ({
      ...item,
      sort_order: idx + 1,
    }));

    setDraggedItemIndex(null);
    saveCategoryMutation.mutate(updatedCategoryItems);
  };

  // Archive / Unarchive
  const handleArchiveConfirm = async () => {
    if (!archiveTargetItem) return;
    const nextItems = currentCategoryData.map((item) =>
      item.key === archiveTargetItem.key
        ? { ...item, is_active: false, last_edited_at: new Date().toISOString() }
        : item,
    );
    await saveCategoryMutation.mutateAsync(nextItems);
    setArchiveTargetItem(null);
    showToast({
      title: "Tag Archived",
      message: `${archiveTargetItem.default_label} marked as archived. Existing user profiles retain value.`,
      type: "info",
    });
  };

  const handleUnarchive = async (item: TaxonomyItem) => {
    const nextItems = currentCategoryData.map((i) =>
      i.key === item.key ? { ...i, is_active: true, last_edited_at: new Date().toISOString() } : i,
    );
    await saveCategoryMutation.mutateAsync(nextItems);
    showToast({
      title: "Tag Restored",
      message: `${item.default_label} restored to active discovery.`,
      type: "success",
    });
  };

  // Pre-flight validation
  const runValidation = async () => {
    try {
      setIsValidating(true);
      setValidationModalOpen(true);
      const res = await api.validateTaxonomyDraft();
      setValidationData(res);
    } catch (err) {
      const e = err as { message?: string };
      showToast({ title: "Validation Error", message: e.message || "Failed to validate draft", type: "error" });
    } finally {
      setIsValidating(false);
    }
  };

  // Mobile preview
  const openPreview = async () => {
    try {
      setIsPreviewLoading(true);
      setPreviewModalOpen(true);
      const res = await api.getTaxonomyPreview();
      setPreviewData(res);
    } catch (err) {
      const e = err as { message?: string };
      showToast({ title: "Preview Error", message: e.message || "Failed to generate preview", type: "error" });
    } finally {
      setIsPreviewLoading(false);
    }
  };

  // Publish
  const handleConfirmPublish = async (reasonCode: string, reasonNote?: string) => {
    const res = await api.publishTaxonomy({
      base_etag: currentEtag,
      reason_code: reasonCode,
      reason_note: reasonNote,
    });
    queryClient.invalidateQueries({ queryKey: ["taxonomy", "published"] });
    queryClient.invalidateQueries({ queryKey: ["taxonomy", "draft"] });
    return res;
  };

  if (isTaxonomyError) {
    const err = taxonomyError as { message?: string; code?: string; requestId?: string } | null;
    return (
      <div className="max-w-7xl mx-auto py-8">
        <ErrorState
          title="Taxonomy Management Unavailable"
          message={err?.message || "Failed to load published taxonomy configuration"}
          code={err?.code}
          requestId={err?.requestId}
          onRetry={() => refetchTaxonomy()}
        />
      </div>
    );
  }

  const currentTabConfig = TABS.find((t) => t.key === activeTab) || TABS[0];

  return (
    <div className="space-y-6 max-w-7xl mx-auto animate-fadeIn">
      {/* ── Top Header & Actions ────────────────────────────────────────── */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Dynamic Taxonomy Manager
            </h1>
            <Badge variant="brand" size="sm">
              {currentVersion}
            </Badge>
          </div>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Runtime tag configuration for safe dating onboarding, pronouns, and discovery without mobile app releases.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              refetchTaxonomy();
              refetchDraft();
            }}
            isLoading={isTaxonomyLoading}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Refresh
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={openPreview}
            leftIcon={<Eye className="h-3.5 w-3.5" />}
          >
            Preview Mobile
          </Button>

          {canPublish && (
            <Button
              variant="primary"
              size="sm"
              disabled={!activeDraft}
              onClick={() => setPublishModalOpen(true)}
              leftIcon={<Send className="h-3.5 w-3.5" />}
            >
              Publish Draft
            </Button>
          )}
        </div>
      </div>

      {/* ── Concurrency Conflict Alert ──────────────────────────────────── */}
      {concurrencyConflict && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 dark:border-rose-950/60 dark:bg-rose-950/40">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-rose-600 mt-0.5 flex-shrink-0" />
              <div>
                <h4 className="text-sm font-bold text-rose-900 dark:text-rose-200">
                  Concurrency Conflict (ETag Mismatch)
                </h4>
                <p className="text-xs text-rose-700 dark:text-rose-300 mt-0.5">
                  {concurrencyConflict}
                </p>
              </div>
            </div>
            <Button
              variant="danger"
              size="sm"
              onClick={() => {
                setConcurrencyConflict(null);
                refetchTaxonomy();
                refetchDraft();
              }}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
            >
              Reload Latest
            </Button>
          </div>
        </div>
      )}

      {/* ── Active Draft Changes Banner ─────────────────────────────────── */}
      {activeDraft && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50/80 p-4 shadow-sm dark:border-amber-900/50 dark:bg-amber-950/30">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="flex h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
                <h3 className="text-sm font-bold text-amber-950 dark:text-amber-200">
                  Unpublished Draft Changes Pending
                </h3>
                <span className="rounded bg-amber-200/60 px-2 py-0.5 text-[10px] font-semibold text-amber-900 dark:bg-amber-900/60 dark:text-amber-300">
                  Base: {activeDraft.base_version}
                </span>
              </div>
              <p className="text-xs text-amber-800 dark:text-amber-300">
                Created by <span className="font-semibold">{activeDraft.created_by}</span> • Last updated at{" "}
                {formatToIST(activeDraft.updated_at)}
              </p>

              {/* Diff summary pills */}
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {activeDraft.diff.added.length > 0 && (
                  <Badge variant="success" size="sm">
                    +{activeDraft.diff.added.length} Added
                  </Badge>
                )}
                {activeDraft.diff.modified.length > 0 && (
                  <Badge variant="warning" size="sm">
                    ~{activeDraft.diff.modified.length} Modified
                  </Badge>
                )}
                {activeDraft.diff.archived.length > 0 && (
                  <Badge variant="default" size="sm">
                    -{activeDraft.diff.archived.length} Archived
                  </Badge>
                )}
                {activeDraft.diff.reordered.length > 0 && (
                  <Badge variant="brand" size="sm">
                    ↕ Reordered ({activeDraft.diff.reordered.join(", ")})
                  </Badge>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={runValidation}
                isLoading={isValidating}
                leftIcon={<CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
              >
                Validate Schema
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setDiscardConfirmOpen(true)}
                isLoading={discardDraftMutation.isPending}
                leftIcon={<RotateCcw className="h-3.5 w-3.5 text-rose-500" />}
              >
                Discard Draft
              </Button>

              {canPublish ? (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => setPublishModalOpen(true)}
                  leftIcon={<Send className="h-3.5 w-3.5" />}
                >
                  Publish Release
                </Button>
              ) : (
                <div title="Requires taxonomy:publish permission (Product Manager or Super Admin)">
                  <Button variant="outline" size="sm" disabled leftIcon={<Shield className="h-3.5 w-3.5 text-slate-400" />}>
                    Publish (Restricted)
                  </Button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Category Navigation Tabs ────────────────────────────────────── */}
      <div className="border-b border-slate-200 dark:border-slate-800">
        <nav className="flex space-x-6 overflow-x-auto pb-1" aria-label="Taxonomy Tabs">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.key;
            const count =
              (activeDraft?.categories[tab.key] || publishedTaxonomy?.categories[tab.key] || []).length;

            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setActiveTab(tab.key);
                  setSearchQuery("");
                }}
                className={`group inline-flex items-center gap-2 border-b-2 py-3 px-1 text-sm font-semibold transition-all whitespace-nowrap ${
                  isActive
                    ? "border-brand-600 text-brand-600 dark:border-brand-400 dark:text-brand-400"
                    : "border-transparent text-slate-500 hover:border-slate-300 hover:text-slate-700 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:text-slate-200"
                }`}
              >
                <Tag className={`h-4 w-4 ${isActive ? "text-brand-600 dark:text-brand-400" : "text-slate-400"}`} />
                <span>{tab.label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    isActive
                      ? "bg-brand-100 text-brand-700 dark:bg-brand-950 dark:text-brand-300"
                      : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* ── Controls: Search, Filter & Add ──────────────────────────────── */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-1 flex-col gap-2 sm:flex-row sm:items-center">
          {/* Search Box */}
          <div className="relative w-full sm:max-w-xs">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${currentTabConfig.label.toLowerCase()}...`}
              className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500 dark:border-slate-700 dark:bg-slate-900 dark:text-white"
            />
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white p-1 text-xs dark:border-slate-700 dark:bg-slate-900">
            <Filter className="h-3.5 w-3.5 text-slate-400 ml-1" />
            {(["ALL", "ACTIVE", "ARCHIVED"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setStatusFilter(mode)}
                className={`rounded px-2.5 py-1 text-xs font-medium transition-colors ${
                  statusFilter === mode
                    ? "bg-slate-200 text-slate-900 dark:bg-slate-800 dark:text-white font-semibold"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                {mode === "ALL" ? "All" : mode === "ACTIVE" ? "Active" : "Archived"}
              </button>
            ))}
          </div>
        </div>

        {/* Add Button */}
        {canEdit && (
          <Button
            variant="primary"
            size="sm"
            onClick={handleOpenAdd}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Add {currentTabConfig.singular}
          </Button>
        )}
      </div>

      {/* ── Items Table & Drag Sort ─────────────────────────────────────── */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {isTaxonomyLoading ? (
          <div className="p-6 space-y-4">
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : filteredItems.length === 0 ? (
          <div className="py-12">
            <EmptyState
              title={`No ${currentTabConfig.label.toLowerCase()} found`}
              description={
                searchQuery
                  ? "No matching taxonomy keys or display labels. Try adjusting your search query."
                  : `Get started by adding the first ${currentTabConfig.singular.toLowerCase()} to the platform discovery schema.`
              }
              action={
                canEdit ? (
                  <Button variant="primary" size="sm" onClick={handleOpenAdd} leftIcon={<Plus className="h-3.5 w-3.5" />}>
                    Add {currentTabConfig.singular}
                  </Button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
                <tr>
                  <th scope="col" className="w-12 py-3 px-3 text-center">
                    Order
                  </th>
                  <th scope="col" className="py-3 px-4">
                    Label &amp; Machine Key
                  </th>
                  <th scope="col" className="py-3 px-4">
                    Localizations
                  </th>
                  <th scope="col" className="py-3 px-4">
                    Discovery Status
                  </th>
                  <th scope="col" className="py-3 px-4">
                    Last Edited
                  </th>
                  <th scope="col" className="py-3 px-4 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredItems.map((item, index) => {
                  const localizedCount = Object.keys(item.localized_labels || {}).length;

                  return (
                    <tr
                      key={item.key}
                      draggable={canEdit}
                      onDragStart={() => handleDragStart(index)}
                      onDragOver={handleDragOver}
                      onDrop={() => handleDrop(index)}
                      className={`group transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-850 ${
                        draggedItemIndex === index ? "opacity-40 bg-brand-50 dark:bg-brand-950" : ""
                      }`}
                    >
                      {/* Sort Order & Reorder Controls */}
                      <td className="py-3 px-3 text-center align-middle">
                        <div className="flex items-center justify-center gap-1">
                          {canEdit && (
                            <span
                              className="cursor-grab text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                              title="Drag to reorder"
                            >
                              <GripVertical className="h-4 w-4" />
                            </span>
                          )}
                          <span className="font-mono text-[11px] font-bold text-slate-500">
                            #{item.sort_order}
                          </span>
                          {canEdit && (
                            <div className="flex flex-col ml-1">
                              <button
                                type="button"
                                disabled={index === 0}
                                onClick={() => moveItemOrder(index, "UP")}
                                className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 disabled:opacity-20 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                                aria-label={`Move ${item.default_label} up`}
                              >
                                <ArrowUp className="h-3 w-3" />
                              </button>
                              <button
                                type="button"
                                disabled={index === filteredItems.length - 1}
                                onClick={() => moveItemOrder(index, "DOWN")}
                                className="rounded p-0.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 disabled:opacity-20 dark:hover:bg-slate-800 dark:hover:text-slate-200"
                                aria-label={`Move ${item.default_label} down`}
                              >
                                <ArrowDown className="h-3 w-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Default Label & Machine Key */}
                      <td className="py-3 px-4">
                        <div className="space-y-0.5">
                          <p className="font-semibold text-slate-900 dark:text-white">
                            {item.default_label}
                          </p>
                          <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                            {item.key}
                          </p>
                          {item.description && (
                            <p className="text-[11px] text-slate-400 italic line-clamp-1">
                              {item.description}
                            </p>
                          )}
                        </div>
                      </td>

                      {/* Localized Labels Count & Tooltip Preview */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          <Languages className="h-3.5 w-3.5 text-slate-400" />
                          <span
                            className="inline-flex cursor-help items-center gap-1 rounded bg-slate-100 px-2 py-0.5 font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                            title={
                              Object.entries(item.localized_labels || {})
                                .map(([k, v]) => `${k.toUpperCase()}: ${v}`)
                                .join(" • ") || "No translations provided"
                            }
                          >
                            {localizedCount} localized
                          </span>
                        </div>
                      </td>

                      {/* Status: Active / Archived */}
                      <td className="py-3 px-4">
                        {item.is_active ? (
                          <Badge variant="success" size="sm" dot>
                            Active
                          </Badge>
                        ) : (
                          <Badge variant="default" size="sm">
                            Archived
                          </Badge>
                        )}
                      </td>

                      {/* Last Edited By / At */}
                      <td className="py-3 px-4 text-slate-500">
                        <p className="font-medium text-slate-700 dark:text-slate-300">
                          {item.last_edited_by || "System Initial"}
                        </p>
                        <p className="text-[10px]">
                          {item.last_edited_at ? formatToIST(item.last_edited_at) : "Nov 19, 2026"}
                        </p>
                      </td>

                      {/* Actions */}
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {canEdit ? (
                            <>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleOpenEdit(item)}
                              >
                                Edit
                              </Button>

                              {item.is_active ? (
                                <button
                                  type="button"
                                  onClick={() => setArchiveTargetItem(item)}
                                  className="inline-flex items-center gap-1 rounded px-2 py-1 text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"
                                  title="Archive tag (soft-delete)"
                                >
                                  <Archive className="h-3.5 w-3.5" />
                                  <span>Archive</span>
                                </button>
                              ) : (
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleUnarchive(item)}
                                >
                                  Unarchive
                                </Button>
                              )}
                            </>
                          ) : (
                            <span className="text-[11px] text-slate-400 italic">View Only</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* ── Create / Edit Taxonomy Drawer ───────────────────────────────── */}
      <TaxonomyDrawer
        isOpen={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        category={activeTab}
        item={editingItem}
        languages={languages}
        onSave={handleSaveItem}
        isLoading={saveCategoryMutation.isPending}
      />

      {/* ── Schema Validation Modal ─────────────────────────────────────── */}
      <TaxonomyValidationModal
        isOpen={validationModalOpen}
        onClose={() => setValidationModalOpen(false)}
        validationResult={validationData}
        isLoading={isValidating}
        onRetry={runValidation}
      />

      {/* ── Mobile Staging Preview Modal ────────────────────────────────── */}
      <TaxonomyPreviewModal
        isOpen={previewModalOpen}
        onClose={() => setPreviewModalOpen(false)}
        previewData={previewData}
        languages={languages}
        isLoading={isPreviewLoading}
      />

      {/* ── Publish Confirmation Modal ──────────────────────────────────── */}
      <TaxonomyPublishModal
        isOpen={publishModalOpen}
        onClose={() => setPublishModalOpen(false)}
        currentVersion={currentVersion}
        baseEtag={currentEtag}
        onConfirmPublish={handleConfirmPublish}
      />

      {/* ── Confirm Archive Dialog ──────────────────────────────────────── */}
      <ConfirmDialog
        isOpen={archiveTargetItem !== null}
        onClose={() => setArchiveTargetItem(null)}
        onConfirm={handleArchiveConfirm}
        title={`Archive ${archiveTargetItem?.default_label}?`}
        description="Existing diners and companions who have selected this tag will retain it on their profile, but it will be hidden from new profile onboarding and discovery search filters."
        confirmLabel="Archive Tag"
        variant="danger"
        isLoading={saveCategoryMutation.isPending}
      />

      {/* ── Confirm Discard Draft Dialog ────────────────────────────────── */}
      <ConfirmDialog
        isOpen={discardConfirmOpen}
        onClose={() => setDiscardConfirmOpen(false)}
        onConfirm={() => {
          setDiscardConfirmOpen(false);
          discardDraftMutation.mutate();
        }}
        title="Discard Taxonomy Draft Changes?"
        description={`This will permanently revert all uncommitted additions, edits, archives, and sort ordering back to the published version (${currentVersion}).`}
        confirmLabel="Discard All Changes"
        variant="danger"
        isLoading={discardDraftMutation.isPending}
      />
    </div>
  );
}
