"use client";

import React, { useRef, useState } from "react";
import { Plus, X, ChevronLeft } from "lucide-react";
import {
  readSavedProfilePhotos,
  writeSavedProfilePhotos,
} from "@/lib/profile/photoStorage";

interface PhotoSetupGridProps {
  initialPhotos?: string[];
  onContinue: (photos: string[]) => void;
  onBack?: () => void;
  stepLabel?: string;
}

const MAX_SLOTS = 6;
const MIN_REQUIRED = 2;

export function PhotoSetupGrid({
  initialPhotos,
  onContinue,
  onBack,
  stepLabel = "PROFILE SETUP · 1 OF 3",
}: PhotoSetupGridProps) {
  const [photos, setPhotos] = useState<string[]>(() => {
    if (initialPhotos && initialPhotos.length > 0) {
      return initialPhotos.slice(0, MAX_SLOTS);
    }
    return readSavedProfilePhotos().slice(0, MAX_SLOTS);
  });
  const [activeSlot, setActiveSlot] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState<string>("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const canContinue = photos.length >= MIN_REQUIRED;

  const handleSlotClick = (slotIndex: number) => {
    setErrorMsg("");
    setActiveSlot(slotIndex);
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      setErrorMsg("Please choose an image file (JPG, PNG, or WebP).");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      if (!result) return;
      setPhotos((prev) => {
        const next = [...prev];
        if (activeSlot < next.length) {
          next[activeSlot] = result;
        } else if (next.length < MAX_SLOTS) {
          next.push(result);
        }
        writeSavedProfilePhotos(next);
        return next;
      });
    };
    reader.readAsDataURL(file);
    e.target.value = "";
  };

  const handleRemovePhoto = (index: number, e: React.MouseEvent) => {
    e.stopPropagation();
    setPhotos((prev) => {
      const next = prev.filter((_, i) => i !== index);
      writeSavedProfilePhotos(next);
      return next;
    });
  };

  return (
    <div className="w-full max-w-2xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      {/* Top Header Row */}
      <div className="flex items-center justify-between gap-4 mb-5">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            aria-label="Go back"
            className="w-11 h-11 rounded-full bg-[var(--sage)] text-[var(--ink)] flex items-center justify-center hover:bg-[var(--lime-soft)] transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        ) : (
          <div className="w-11 h-11" />
        )}
        <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">
          {stepLabel}
        </span>
      </div>

      {/* 4-Segment Progress Bar */}
      <div className="grid grid-cols-4 gap-1.5 max-w-[260px] mb-7">
        <div className="h-1 rounded-full bg-[var(--lime)]" />
        <div className="h-1 rounded-full bg-[var(--lime)]" />
        <div className="h-1 rounded-full bg-[var(--line)]" />
        <div className="h-1 rounded-full bg-[var(--line)]" />
      </div>

      {/* Title & Subtitle */}
      <div className="mb-7">
        <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--blue)] mb-2">
          ADD YOUR PHOTOS
        </p>
        <h1 className="text-[28px] sm:text-[32px] font-extrabold tracking-[-0.02em] leading-[1.15] text-[var(--ink)]">
          A little more you.
        </h1>
        <p className="mt-2 text-[15px] leading-[1.45] text-[var(--muted)]">
          Add at least 2 clear photos of yourself. Give someone a reason to say hello.
        </p>
      </div>

      {errorMsg && (
        <div className="mb-4 rounded-[12px] bg-[var(--pink-soft)] border border-[var(--pink)]/25 px-4 py-3 text-[13px] font-medium text-[var(--pink)]">
          {errorMsg}
        </div>
      )}

      {/* 6-Slot Photo Grid */}
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handleFileChange}
        className="hidden"
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
        {Array.from({ length: MAX_SLOTS }).map((_, index) => {
          const src = photos[index];
          const isMain = index === 0;

          return (
            <div
              key={index}
              role="button"
              tabIndex={0}
              onClick={() => handleSlotClick(index)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleSlotClick(index);
                }
              }}
              aria-label={src ? `Change photo ${index + 1}` : `Add photo ${index + 1}`}
              className={`group relative aspect-[3/4] rounded-[16px] overflow-hidden cursor-pointer transition-all focus:outline-none focus:ring-2 focus:ring-[var(--blue)] ${
                src
                  ? "bg-[var(--sage)] border border-[var(--line)]"
                  : isMain
                    ? "bg-[var(--lime-soft)] border-[1.5px] border-[var(--ink)]"
                    : "bg-[var(--sage)] border-[1.5px] border-dashed border-[var(--line)] hover:border-[var(--ink)]"
              }`}
            >
              {src ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
                    alt={isMain ? "Main profile photo" : `Profile photo ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                  {isMain && (
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-[var(--lime)] text-[var(--ink)] text-[10px] font-bold uppercase tracking-[0.08em]">
                      MAIN PHOTO
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={(e) => handleRemovePhoto(index, e)}
                    aria-label={`Remove photo ${index + 1}`}
                    className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-[var(--ink)]/80 text-[var(--white)] flex items-center justify-center hover:bg-[var(--ink)] transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center gap-2">
                  <Plus className="w-6 h-6 text-[var(--ink)]" strokeWidth={2} />
                  <span
                    className={`text-[11px] font-bold uppercase tracking-[0.06em] ${
                      isMain ? "text-[var(--ink)]" : "text-[var(--muted)]"
                    }`}
                  >
                    {isMain ? "MAIN PHOTO" : `PHOTO ${index + 1}`}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Guidance Copy */}
      <div className="mt-7">
        <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-[var(--ink)]">
          YOUR BEST FIRST IMPRESSION
        </p>
        <p className="mt-1.5 text-[14px] leading-[1.5] text-[var(--muted)]">
          Show your face, find natural light, and keep it you. Your first photo appears first.
        </p>
      </div>

      {/* Footer Status + Continue CTA */}
      <div className="mt-8 space-y-3">
        <p className="text-center text-[13px] font-medium text-[var(--muted)]">
          {photos.length} of {MAX_SLOTS} photos · At least {MIN_REQUIRED} required
        </p>

        <button
          type="button"
          disabled={!canContinue}
          onClick={() => onContinue(photos)}
          className={`w-full min-h-[48px] rounded-[10px] text-[14px] font-semibold transition-colors ${
            canContinue
              ? "bg-[var(--lime)] text-[var(--ink)] hover:bg-[var(--lime-hover)] cursor-pointer"
              : "bg-[var(--sage)] text-[var(--muted)] cursor-not-allowed"
          }`}
        >
          Continue
        </button>
      </div>
    </div>
  );
}
