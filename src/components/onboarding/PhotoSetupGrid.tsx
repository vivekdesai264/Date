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
            className="w-12 h-12 rounded-full text-[#302436] flex items-center justify-center hover:bg-[#EFEBF5] transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
        ) : (
          <div className="w-12 h-12" />
        )}
        <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#6E6570]">
          {stepLabel}
        </span>
      </div>

      {/* 4-Segment Progress Bar */}
      <div className="grid grid-cols-4 gap-2 max-w-[260px] mb-7">
        <div className="h-1.5 rounded-full bg-[#165CE0]" />
        <div className="h-1.5 rounded-full bg-[#165CE0]" />
        <div className="h-1.5 rounded-full bg-[#EFEBF5]" />
        <div className="h-1.5 rounded-full bg-[#EFEBF5]" />
      </div>

      {/* Title & Subtitle */}
      <div className="mb-7">
        <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#165CE0] mb-2">
          ADD YOUR PHOTOS
        </p>
        <h1 className="text-[32px] sm:text-[36px] font-bold tracking-[-0.02em] leading-[1.15] text-[#302436]">
          A little more you.
        </h1>
        <p className="mt-2.5 text-[15px] leading-[1.5] text-[#6E6570]">
          Add at least 2 clear photos of yourself. Give someone a reason to say hello.
        </p>
      </div>

      {errorMsg && (
        <div className="mb-4 rounded-[16px] bg-[#FDF2D6] border border-[#F4A6C1] px-4 py-3 text-[13px] font-medium text-[#F087A8]">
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
              className={`group relative aspect-[3/4] rounded-[18px] overflow-hidden cursor-pointer transition-all focus:outline-none focus:ring-2 focus:ring-[#165CE0] ${src
                ? "bg-[#EFEBF5] border border-[#E5E0E5]"
                : isMain
                  ? "bg-[#EFEBF5] border-[1.5px] border-[#165CE0]"
                  : "bg-[#EFEBF5] border-[1.5px] border-dashed border-[#D6CEDB] hover:border-[#165CE0]/60"
                }`}
            >
              {src ? (
                <>
                  <img
                    src={src}
                    alt={isMain ? "Main profile photo" : `Profile photo ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                  {isMain && (
                    <span className="absolute top-2.5 left-2.5 px-2.5 py-1 rounded-full bg-[#165CE0] text-white text-[10px] font-bold uppercase tracking-[0.08em]">
                      MAIN PHOTO
                    </span>
                  )}
                  <button
                    type="button"
                    onClick={(e) => handleRemovePhoto(index, e)}
                    aria-label={`Remove photo ${index + 1}`}
                    className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-[#302436]/80 text-white flex items-center justify-center hover:bg-[#302436] transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </>
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-3 text-center gap-2">
                  <Plus className="w-6 h-6 text-[#165CE0]" strokeWidth={2} />
                  <span
                    className={`text-[11px] font-bold uppercase tracking-[0.06em] ${isMain ? "text-[#165CE0]" : "text-[#6E6570]"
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
        <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-[#302436]">
          YOUR BEST FIRST IMPRESSION
        </p>
        <p className="mt-1.5 text-[14px] leading-[1.5] text-[#6E6570]">
          Show your face, find natural light, and keep it you. Your first photo appears first.
        </p>
      </div>

      {/* Footer Status + Continue CTA */}
      <div className="mt-8 space-y-3">
        <p className="text-center text-[13px] font-medium text-[#6E6570]">
          {photos.length} of {MAX_SLOTS} photos · At least {MIN_REQUIRED} required
        </p>

        <button
          type="button"
          disabled={!canContinue}
          onClick={() => onContinue(photos)}
          className={`w-full min-h-[52px] rounded-[18px] text-[15px] font-semibold transition-colors ${canContinue
            ? "bg-[#165CE0] text-white hover:bg-[#124EC2] cursor-pointer"
            : "bg-[#E5E0E5] text-[#6E6570] cursor-not-allowed"
            }`}
        >
          Continue
        </button>
      </div>
    </div>
  );
}
