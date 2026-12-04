"use client";

import React, { useState } from "react";
import { ImagePlus, Trash2, X } from "lucide-react";
import { readSavedProfilePhotos } from "@/lib/profile/photoStorage";
import {
  addUserPostV2,
  type UserUploadedPostV2,
} from "@/lib/v2/date2V2State";

interface PostComposerModalProps {
  open: boolean;
  authorName: string;
  authorHandle: string;
  onClose: () => void;
  onCreated?: (posts: UserUploadedPostV2[]) => void;
}

export function formatPostTimestamp(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Just now";
  const diffMin = Math.floor((Date.now() - date.getTime()) / 60000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  return date.toLocaleDateString([], {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function parseHashtags(rawTags: string, caption: string): string[] {
  const tokens = `${rawTags} ${caption}`
    .split(/[\s,]+/)
    .map((t) => t.trim())
    .filter(Boolean);
  const fromTags = rawTags
    .split(/[\s,]+/)
    .map((t) => t.trim().replace(/^#+/, ""))
    .filter(Boolean)
    .map((t) => `#${t}`);
  const inlineFromCaption = tokens
    .filter((t) => t.startsWith("#") && t.length > 1)
    .map((t) => `#${t.replace(/^#+/, "")}`);
  return Array.from(new Set([...fromTags, ...inlineFromCaption])).slice(0, 8);
}

export function PostComposerModal({
  open,
  authorName,
  authorHandle,
  onClose,
  onCreated,
}: PostComposerModalProps) {
  const [caption, setCaption] = useState("");
  const [hashtagsRaw, setHashtagsRaw] = useState("");
  const [neighborhood, setNeighborhood] = useState("Indiranagar");
  const [mediaUrl, setMediaUrl] = useState<string | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please choose a JPG, PNG, or WebP image file.");
      return;
    }
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setMediaUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCaption = caption.trim();
    if (!cleanCaption && !mediaUrl) {
      setError("Add a photo or write a caption before posting.");
      return;
    }

    const avatarUrl = readSavedProfilePhotos()[0];
    const newPost: UserUploadedPostV2 = {
      id: `post-user-${Date.now()}`,
      author: authorName,
      handle: authorHandle,
      avatarUrl,
      neighborhood: neighborhood.trim() || "Nearby",
      caption: cleanCaption || "Shared a new moment ✨",
      hashtags: parseHashtags(hashtagsRaw, cleanCaption),
      mediaUrl,
      createdAt: new Date().toISOString(),
    };

    const next = addUserPostV2(newPost);
    onCreated?.(next);
    setCaption("");
    setHashtagsRaw("");
    setMediaUrl(undefined);
    setError(null);
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Upload a post"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-[var(--scrim)] p-4 backdrop-blur-sm sm:items-center"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="max-h-[90dvh] w-full max-w-md overflow-y-auto rounded-[24px] border border-[var(--line)] bg-white p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-[var(--ink)]">
              Create Post
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Appears in the Home feed and on your Profile.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close post composer"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--sage)] text-[var(--ink)] hover:bg-[var(--lime-soft)]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3.5">
          {mediaUrl ? (
            <div className="relative overflow-hidden rounded-[16px] border border-[var(--line)] bg-[var(--sage)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={mediaUrl}
                alt="Selected upload preview"
                className="h-48 w-full object-cover"
              />
              <button
                type="button"
                onClick={() => setMediaUrl(undefined)}
                aria-label="Remove selected photo"
                className="absolute right-2.5 top-2.5 inline-flex h-9 w-9 items-center justify-center rounded-full bg-[var(--ink)] text-white shadow-md hover:opacity-90"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <label className="flex min-h-[104px] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-[16px] border border-dashed border-[var(--line)] bg-[var(--sage)] px-4 py-4 text-center text-xs font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--lime-soft)]">
              <ImagePlus className="h-5 w-5 text-[var(--blue)]" />
              <span>Upload a photo (JPG, PNG, WebP)</span>
              <span className="text-[11px] font-normal text-[var(--muted)]">
                Optional · or post a caption update
              </span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleFileChange}
              />
            </label>
          )}

          <div>
            <label
              htmlFor="user-post-caption"
              className="mb-1 block text-xs font-semibold text-[var(--ink)]"
            >
              Caption
            </label>
            <textarea
              id="user-post-caption"
              rows={3}
              maxLength={400}
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              placeholder="What are you exploring or enjoying today?"
              className="date2-input-base min-h-[88px] resize-y"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="user-post-hashtags"
                className="mb-1 block text-xs font-semibold text-[var(--ink)]"
              >
                Hashtags
              </label>
              <input
                id="user-post-hashtags"
                type="text"
                value={hashtagsRaw}
                onChange={(e) => setHashtagsRaw(e.target.value)}
                placeholder="#coffee #sunday #date2"
                className="date2-input-base"
              />
            </div>

            <div>
              <label
                htmlFor="user-post-location"
                className="mb-1 block text-xs font-semibold text-[var(--ink)]"
              >
                Neighborhood
              </label>
              <input
                id="user-post-location"
                type="text"
                value={neighborhood}
                onChange={(e) => setNeighborhood(e.target.value)}
                placeholder="Indiranagar"
                className="date2-input-base"
              />
            </div>
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-[12px] border border-[var(--danger)] bg-[var(--danger-soft)] px-3 py-2 text-xs font-semibold text-[var(--danger)]"
            >
              {error}
            </p>
          )}

          <button type="submit" className="v2-btn-primary w-full">
            Publish Post
          </button>
        </form>
      </div>
    </div>
  );
}
