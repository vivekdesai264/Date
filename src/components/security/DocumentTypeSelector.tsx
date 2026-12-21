"use client";

import React from "react";
import {
  getDocumentTypesForCountry,
  type DocumentTypeConfig,
  type DocumentTypeId,
} from "@/lib/security/countries";

interface DocumentTypeSelectorProps {
  countryCode: string;
  selectedId: DocumentTypeId | null;
  onSelect: (doc: DocumentTypeConfig) => void;
  disabled?: boolean;
}

function DocumentIcon({ id }: { id: DocumentTypeId }) {
  switch (id) {
    case "PASSPORT":
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-5 w-5"
        >
          <rect x="5" y="3" width="14" height="18" rx="2" />
          <circle cx="12" cy="10" r="3" />
          <path d="M9 16h6" />
        </svg>
      );
    case "DRIVERS_LICENSE":
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-5 w-5"
        >
          <rect x="3" y="5" width="18" height="14" rx="2.5" />
          <circle cx="8.5" cy="11" r="2" />
          <path d="M13 10h5M13 14h4M6.5 15.5c.8-1 3.2-1 4 0" />
        </svg>
      );
    case "AADHAAR":
    case "PAN":
    case "NATIONAL_ID":
    default:
      return (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-5 w-5"
        >
          <rect x="3" y="4" width="18" height="16" rx="2.5" />
          <path d="M7 9h4M7 13h10M7 16h6" />
          <circle cx="15.5" cy="9" r="1.5" />
        </svg>
      );
  }
}

export function DocumentTypeSelector({
  countryCode,
  selectedId,
  onSelect,
  disabled = false,
}: DocumentTypeSelectorProps) {
  const options = getDocumentTypesForCountry(countryCode);

  return (
    <div
      role="radiogroup"
      aria-label="Government ID document type"
      className="grid grid-cols-1 gap-3 sm:grid-cols-2"
    >
      {options.map((doc) => {
        const isSelected = doc.id === selectedId;
        return (
          <button
            key={doc.id}
            type="button"
            role="radio"
            aria-checked={isSelected}
            disabled={disabled}
            onClick={() => onSelect(doc)}
            className={`flex items-start gap-3.5 rounded-[12px] border p-4 text-left transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] disabled:cursor-not-allowed disabled:opacity-60 ${
              isSelected
                ? "border-[var(--ink)] bg-[var(--lime-soft)]"
                : "border-[var(--line)] bg-[var(--sage)] hover:bg-[var(--lime-soft)]/60"
            }`}
          >
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] transition-colors ${
                isSelected
                  ? "bg-[var(--lime)] text-[var(--ink)]"
                  : "bg-[var(--white)] text-[var(--ink)]"
              }`}
            >
              <DocumentIcon id={doc.id} />
            </span>

            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-bold text-[var(--ink)]">
                  {doc.label}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    doc.requiresBackSide
                      ? "bg-[var(--white)] text-[var(--muted)]"
                      : "bg-[var(--lime)] text-[var(--ink)]"
                  }`}
                >
                  {doc.requiresBackSide ? "Front & Back" : "Front only"}
                </span>
              </span>
              <span className="mt-1 block text-xs leading-relaxed text-[var(--muted)]">
                {doc.description}
              </span>
            </span>
          </button>
        );
      })}
    </div>
  );
}
