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
      className="grid grid-cols-1 gap-3 font-sans sm:grid-cols-2 lg:grid-cols-3"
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
            className={`flex min-h-[56px] items-center gap-3.5 rounded-[18px] border-2 p-4 text-left transition-all duration-150 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#165CE0]/20 disabled:cursor-not-allowed disabled:opacity-60 ${
              isSelected
                ? "border-[#165CE0] bg-[#EFEBF5]/60 shadow-sm"
                : "border-[#E5E0E5] bg-white hover:border-[#D8D2DC]"
            }`}
          >
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] transition-colors ${
                isSelected
                  ? "bg-[#165CE0] text-white"
                  : "bg-[#EFEBF5] text-[#165CE0]"
              }`}
            >
              <DocumentIcon id={doc.id} />
            </span>

            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-bold text-[#302436]">
                {doc.label}
              </span>
              <span className="mt-0.5 block text-[12px] text-[#6E6570]">
                {doc.requiresBackSide ? "Front and back" : "Photo page"}
              </span>
            </span>

            <span
              aria-hidden="true"
              className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
                isSelected
                  ? "border-[#165CE0]"
                  : "border-[#D8D2DC]"
              }`}
            >
              {isSelected && (
                <span className="h-2.5 w-2.5 rounded-full bg-[#165CE0]" />
              )}
            </span>
          </button>
        );
      })}
    </div>
  );
}
