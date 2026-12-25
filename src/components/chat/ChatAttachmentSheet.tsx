"use client";

import React, { useRef, useState } from "react";
import { ImagePlus, MapPin, X } from "lucide-react";

interface ChatAttachmentSheetProps {
  partnerName: string;
  vanishOn: boolean;
  onSendPhoto: (payload: {
    photoDataUrl: string;
    caption: string;
    fileName: string;
  }) => void;
  onSendMeetup: (payload: { venue: string; time: string }) => void;
  onClose: () => void;
}

const MAX_DIMENSION = 1024;

function resizeImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith("image/")) {
      reject(new Error("Please select an image file (PNG, JPG, WebP)."));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read selected image."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Unsupported or corrupted image."));
      img.onload = () => {
        const scale = Math.min(1, MAX_DIMENSION / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas image processing unavailable."));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function ChatAttachmentSheet({
  partnerName,
  vanishOn,
  onSendPhoto,
  onSendMeetup,
  onClose,
}: ChatAttachmentSheetProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [tab, setTab] = useState<"photo" | "meetup">("photo");
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [fileName, setFileName] = useState("");
  const [caption, setCaption] = useState("");
  const [venue, setVenue] = useState("");
  const [time, setTime] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setProcessing(true);
    try {
      const dataUrl = await resizeImageFile(file);
      setPhotoPreview(dataUrl);
      setFileName(file.name);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load photo.");
      setPhotoPreview(null);
    } finally {
      setProcessing(false);
    }
  };

  const handleSubmitPhoto = (e: React.FormEvent) => {
    e.preventDefault();
    if (!photoPreview) {
      setError("Choose a photo first.");
      return;
    }
    onSendPhoto({
      photoDataUrl: photoPreview,
      caption: caption.trim(),
      fileName: fileName || "photo.jpg",
    });
  };

  const handleSubmitMeetup = (e: React.FormEvent) => {
    e.preventDefault();
    if (!venue.trim() || !time.trim()) {
      setError("Enter both a public venue and a suggested time.");
      return;
    }
    onSendMeetup({ venue: venue.trim(), time: time.trim() });
  };

  return (
    <div className="space-y-4 p-6">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold text-[var(--d2-ink)]">
            Send attachment
          </h2>
          <p className="text-xs text-[var(--d2-muted)]">
            {vanishOn
              ? `Vanish Mode active · Disappears after leaving chat with ${partnerName}.`
              : `Share a photo or meetup spot with ${partnerName}.`}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close attachment dialog"
          className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--d2-muted-fill)] text-[var(--d2-ink)] hover:bg-[var(--d2-pale-lime)]"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-2 rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] p-1">
        <button
          type="button"
          onClick={() => {
            setTab("photo");
            setError(null);
          }}
          className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-[9px] text-xs font-semibold transition-colors ${
            tab === "photo"
              ? "bg-[var(--d2-lime)] text-[var(--d2-ink-on-lime)]"
              : "text-[var(--d2-muted)] hover:text-[var(--d2-ink)]"
          }`}
        >
          <ImagePlus className="h-3.5 w-3.5" />
          <span>Photo</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setTab("meetup");
            setError(null);
          }}
          className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-[9px] text-xs font-semibold transition-colors ${
            tab === "meetup"
              ? "bg-[var(--d2-lime)] text-[var(--d2-ink-on-lime)]"
              : "text-[var(--d2-muted)] hover:text-[var(--d2-ink)]"
          }`}
        >
          <MapPin className="h-3.5 w-3.5" />
          <span>Meetup Pin</span>
        </button>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-[12px] bg-[var(--d2-danger-soft)] px-3.5 py-2.5 text-xs font-semibold text-[var(--d2-danger)]"
        >
          {error}
        </p>
      )}

      {tab === "photo" ? (
        <form onSubmit={handleSubmitPhoto} className="space-y-3.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={(e) => void handleFileChange(e)}
            className="sr-only"
          />

          {photoPreview ? (
            <div className="space-y-2">
              <div className="overflow-hidden rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoPreview}
                  alt="Selected photo preview"
                  className="max-h-56 w-full object-contain"
                />
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="text-xs font-semibold text-[var(--d2-blue)] underline underline-offset-4"
              >
                Choose a different photo
              </button>
            </div>
          ) : (
            <button
              type="button"
              disabled={processing}
              onClick={() => fileInputRef.current?.click()}
              className="flex min-h-[120px] w-full flex-col items-center justify-center gap-2 rounded-[16px] border border-dashed border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] p-4 text-center transition-colors hover:bg-[var(--d2-pale-lime)]"
            >
              <ImagePlus className="h-6 w-6 text-[var(--d2-blue)]" />
              <span className="text-xs font-semibold text-[var(--d2-ink)]">
                {processing ? "Resizing photo..." : "Select a photo (max 1024px)"}
              </span>
            </button>
          )}

          <input
            type="text"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Add a caption (optional)"
            className="date2-input-base"
          />

          <button
            type="submit"
            disabled={!photoPreview || processing}
            className="min-h-[46px] w-full rounded-[12px] bg-[var(--d2-lime)] text-xs font-bold text-[var(--d2-ink-on-lime)] hover:bg-[var(--d2-lime-hover)] disabled:opacity-50"
          >
            Send photo
          </button>
        </form>
      ) : (
        <form onSubmit={handleSubmitMeetup} className="space-y-3.5">
          <div>
            <label
              htmlFor="chat-meetup-venue"
              className="mb-1 block text-xs font-semibold text-[var(--d2-ink)]"
            >
              Public venue name
            </label>
            <input
              id="chat-meetup-venue"
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="e.g. Third Wave Coffee, Indiranagar"
              className="date2-input-base"
            />
          </div>

          <div>
            <label
              htmlFor="chat-meetup-time"
              className="mb-1 block text-xs font-semibold text-[var(--d2-ink)]"
            >
              Suggested date &amp; time
            </label>
            <input
              id="chat-meetup-time"
              type="text"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              placeholder="e.g. Saturday at 5:30 PM"
              className="date2-input-base"
            />
          </div>

          <button
            type="submit"
            className="min-h-[46px] w-full rounded-[12px] bg-[var(--d2-lime)] text-xs font-bold text-[var(--d2-ink-on-lime)] hover:bg-[var(--d2-lime-hover)]"
          >
            Send meetup pin
          </button>
        </form>
      )}
    </div>
  );
}
