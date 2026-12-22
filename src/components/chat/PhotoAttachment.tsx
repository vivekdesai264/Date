"use client";

import React, { useEffect } from "react";
import { ArrowUp, EyeOff, Image as ImageIcon, X } from "lucide-react";

const MAX_PHOTO_DIMENSION = 1024;
const ALLOWED_MIME_PREFIX = "image/";

export interface PreparedPhotoAttachment {
  dataUrl: string;
  width: number;
  height: number;
}

export async function prepareResizedChatPhoto(
  file: File
): Promise<PreparedPhotoAttachment> {
  if (!file.type || !file.type.toLowerCase().startsWith(ALLOWED_MIME_PREFIX)) {
    throw new Error("Please select an image file (JPG, PNG, WebP, or GIF).");
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string" && reader.result.length > 0) {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read the selected image."));
      }
    };
    reader.onerror = () =>
      reject(new Error("Could not read the selected image."));
    reader.readAsDataURL(file);
  });

  return new Promise<PreparedPhotoAttachment>((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const srcW = img.naturalWidth || img.width;
      const srcH = img.naturalHeight || img.height;
      if (srcW < 1 || srcH < 1) {
        reject(new Error("Invalid image dimensions."));
        return;
      }

      const scale = Math.min(
        1,
        MAX_PHOTO_DIMENSION / Math.max(srcW, srcH)
      );
      const targetW = Math.max(1, Math.round(srcW * scale));
      const targetH = Math.max(1, Math.round(srcH * scale));

      const canvas = document.createElement("canvas");
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Could not prepare image preview."));
        return;
      }

      ctx.drawImage(img, 0, 0, targetW, targetH);

      let outUrl = "";
      try {
        outUrl = canvas.toDataURL("image/webp", 0.84);
        if (!outUrl.startsWith("data:image/webp")) {
          outUrl = canvas.toDataURL("image/jpeg", 0.84);
        }
      } catch {
        reject(new Error("Failed to encode resized image."));
        return;
      }

      resolve({
        dataUrl: outUrl,
        width: targetW,
        height: targetH,
      });
    };
    img.onerror = () =>
      reject(new Error("Unable to decode image. Try another photo."));
    img.src = rawDataUrl;
  });
}

interface PhotoAttachmentPreviewModalProps {
  attachment: PreparedPhotoAttachment | null;
  partnerName: string;
  vanishOn: boolean;
  sending: boolean;
  error: string | null;
  onSend: () => void;
  onCancel: () => void;
}

export function PhotoAttachmentPreviewModal({
  attachment,
  partnerName,
  vanishOn,
  sending,
  error,
  onSend,
  onCancel,
}: PhotoAttachmentPreviewModalProps) {
  useEffect(() => {
    if (!attachment && !error) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [attachment, error, onCancel]);

  if (!attachment && !error) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Photo attachment preview"
      onClick={onCancel}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--d2-scrim,var(--scrim))] p-4 backdrop-blur-sm sm:items-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md space-y-4 rounded-[24px] border border-[var(--d2-hairline,var(--line))] bg-[var(--d2-card,var(--white))] p-5 text-[var(--d2-ink,var(--ink))] shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[var(--d2-muted-fill,var(--sage))] text-[var(--d2-ink,var(--ink))]">
              <ImageIcon className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-base font-bold">
                {attachment ? `Send photo to ${partnerName}` : "Photo error"}
              </h2>
              {attachment && (
                <p className="text-[11px] tabular-nums text-[var(--d2-muted,var(--muted))]">
                  Resized to {attachment.width} × {attachment.height}px
                </p>
              )}
            </div>
          </div>

          <button
            type="button"
            onClick={onCancel}
            aria-label="Cancel photo"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--d2-muted-fill,var(--sage))] text-[var(--d2-ink,var(--ink))] hover:opacity-85"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {vanishOn && attachment && (
          <div className="flex items-center gap-2 rounded-[12px] bg-[var(--d2-ink,var(--ink))] px-3.5 py-2 text-xs font-semibold text-[var(--d2-lime,var(--lime))]">
            <EyeOff className="h-4 w-4 shrink-0" />
            <span>Vanish Mode is on — photo clears when you exit.</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="rounded-[12px] border border-[var(--d2-danger,var(--danger))] bg-[var(--d2-danger-soft,var(--danger-soft))] px-3.5 py-2.5 text-xs font-semibold text-[var(--d2-danger,var(--danger))]"
          >
            {error}
          </div>
        )}

        {attachment && (
          <div className="overflow-hidden rounded-[16px] border border-[var(--d2-hairline,var(--line))] bg-[var(--d2-muted-fill,var(--sage))]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={attachment.dataUrl}
              alt="Photo preview"
              className="max-h-[50dvh] w-full object-contain"
            />
          </div>
        )}

        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="v2-btn-secondary flex-1"
          >
            Cancel
          </button>
          {attachment && (
            <button
              type="button"
              disabled={sending}
              onClick={onSend}
              className="v2-btn-primary flex-1"
            >
              <ArrowUp className="h-4 w-4" />
              <span>{sending ? "Sending..." : "Send photo"}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
