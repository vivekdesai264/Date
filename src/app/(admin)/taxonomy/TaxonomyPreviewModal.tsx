"use client";

import React, { useState } from "react";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Smartphone, Code2, Globe } from "lucide-react";
import type { TaxonomyPreviewResponse, TaxonomyLanguage } from "@/lib/types";

interface TaxonomyPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  previewData: TaxonomyPreviewResponse | null;
  languages: TaxonomyLanguage[];
  isLoading: boolean;
}

export const TaxonomyPreviewModal: React.FC<TaxonomyPreviewModalProps> = ({
  isOpen,
  onClose,
  previewData,
  languages,
  isLoading,
}) => {
  const [viewMode, setViewMode] = useState<"mobile" | "json">("mobile");
  const [selectedLang, setSelectedLang] = useState<string>("en");

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Mobile Discovery Staging Preview"
      description="Inspect how dynamic tags render across mobile clients (iOS/Android) and review the exact discovery JSON payload."
      size="lg"
      footer={
        <div className="flex w-full items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Button
              variant={viewMode === "mobile" ? "primary" : "outline"}
              size="sm"
              onClick={() => setViewMode("mobile")}
              leftIcon={<Smartphone className="h-4 w-4" />}
            >
              Mobile View
            </Button>
            <Button
              variant={viewMode === "json" ? "primary" : "outline"}
              size="sm"
              onClick={() => setViewMode("json")}
              leftIcon={<Code2 className="h-4 w-4" />}
            >
              JSON Payload
            </Button>
          </div>
          <Button variant="outline" size="sm" onClick={onClose}>
            Done
          </Button>
        </div>
      }
    >
      <div className="py-2">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-16 space-y-3">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-brand-500 border-t-transparent" />
            <p className="text-xs text-slate-500">Generating live mobile discovery payload...</p>
          </div>
        ) : viewMode === "mobile" ? (
          <div className="space-y-4">
            {/* Locale Selector Bar */}
            <div className="flex items-center justify-between rounded-xl bg-slate-100 p-2.5 dark:bg-slate-900">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <Globe className="h-4 w-4 text-brand-600" />
                <span>Simulate Locale:</span>
              </div>
              <div className="flex items-center gap-1">
                {languages.map((lang) => (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => setSelectedLang(lang.code)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-medium transition-colors ${
                      selectedLang === lang.code
                        ? "bg-brand-600 text-white shadow-sm"
                        : "text-slate-600 hover:bg-slate-200 dark:text-slate-300 dark:hover:bg-slate-800"
                    }`}
                  >
                    {lang.name.split(" ")[0]}
                  </button>
                ))}
              </div>
            </div>

            {/* Simulated Phone Frame */}
            <div className="mx-auto max-w-sm rounded-[2.5rem] border-4 border-slate-800 bg-slate-50 p-4 shadow-xl dark:border-slate-700 dark:bg-slate-950">
              {/* Phone Speaker Notch */}
              <div className="mx-auto mb-4 h-4 w-28 rounded-full bg-slate-800 dark:bg-slate-700" />

              <div className="space-y-5 px-1 py-1">
                <div>
                  <span className="text-[10px] font-extrabold uppercase tracking-wider text-brand-600">
                    Step 2 of 4 • Companion Profile
                  </span>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Select Your Pronouns
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    Displayed prominently on your verified profile.
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {previewData?.categories.pronouns
                      .filter((p) => p.is_active)
                      .map((p) => {
                        const label =
                          selectedLang === "en" || !p.localized_labels[selectedLang]
                            ? p.default_label
                            : p.localized_labels[selectedLang];
                        return (
                          <span
                            key={p.key}
                            className="inline-flex items-center rounded-full border border-brand-200 bg-brand-50/70 px-3 py-1 text-xs font-medium text-brand-700 dark:border-brand-900/40 dark:bg-brand-950/40 dark:text-brand-300"
                          >
                            {label}
                          </span>
                        );
                      })}
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Gender Identity
                  </h3>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {previewData?.categories.gender_identities
                      .filter((g) => g.is_active)
                      .map((g) => {
                        const label =
                          selectedLang === "en" || !g.localized_labels[selectedLang]
                            ? g.default_label
                            : g.localized_labels[selectedLang];
                        return (
                          <span
                            key={g.key}
                            className="inline-flex items-center rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-700 shadow-sm dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200"
                          >
                            {label}
                          </span>
                        );
                      })}
                  </div>
                </div>

                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Safe Date &amp; Companion Interests
                  </h3>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {previewData?.categories.interest_tags
                      .filter((i) => i.is_active)
                      .map((i) => {
                        const label =
                          selectedLang === "en" || !i.localized_labels[selectedLang]
                            ? i.default_label
                            : i.localized_labels[selectedLang];
                        return (
                          <span
                            key={i.key}
                            className="inline-flex items-center rounded-full border border-purple-200 bg-purple-50 px-2.5 py-1 text-xs font-medium text-purple-700 dark:border-purple-900/40 dark:bg-purple-950/40 dark:text-purple-300"
                          >
                            #{label}
                          </span>
                        );
                      })}
                  </div>
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="relative">
            <pre className="max-h-96 overflow-auto rounded-xl border border-slate-200 bg-slate-900 p-4 text-xs font-mono text-emerald-400 dark:border-slate-800">
              {JSON.stringify(previewData, null, 2)}
            </pre>
          </div>
        )}
      </div>
    </Modal>
  );
};
