"use client";

import React, { useRef, useState } from "react";
import {
  CHAT_THEMES,
  compressWallpaperFile,
  type ChatThemeId,
  type SavedChatTheme,
} from "@/lib/chat/chatThemes";

interface ChatThemeDrawerProps {
  matchName: string;
  currentTheme: SavedChatTheme;
  onSelectTheme: (theme: SavedChatTheme) => void;
  onClose: () => void;
}

export function ChatThemeDrawer({
  matchName,
  currentTheme,
  onSelectTheme,
  onClose,
}: ChatThemeDrawerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleSelectPreset = (id: Exclude<ChatThemeId, "custom">) => {
    setUploadError(null);
    onSelectTheme({ id });
  };

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    setUploading(true);
    try {
      const dataUrl = await compressWallpaperFile(file);
      onSelectTheme({
        id: "custom",
        customWallpaperDataUrl: dataUrl,
        dimOverlay: currentTheme.dimOverlay ?? true,
      });
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : "Could not load wallpaper image."
      );
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="flex h-full w-full flex-col bg-white font-helvetica text-[var(--ink)]">
      {/* Header */}
      <div className="flex items-start justify-between gap-2 border-b border-[var(--line)] px-4 py-3.5">
        <div className="min-w-0">
          <h3 className="text-base font-bold text-[var(--ink)]">Chat Theme</h3>
          <p className="mt-0.5 text-xs text-[var(--muted)]">
            Customize background &amp; bubbles with {matchName}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close Chat Theme"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-[var(--line)] text-sm font-bold text-[var(--muted)] transition-colors hover:bg-[var(--sage)] hover:text-[var(--ink)]"
        >
          ×
        </button>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 space-y-5 overflow-y-auto p-4">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-[var(--muted)]">
            Preset Themes
          </p>
          <div className="mt-2.5 grid grid-cols-2 gap-2.5">
            {CHAT_THEMES.map((preset) => {
              const isActive = currentTheme.id === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectPreset(preset.id)}
                  className={`flex flex-col overflow-hidden rounded-2xl border text-left transition-all ${
                    isActive
                      ? "border-[var(--ink)] ring-2 ring-[var(--ink)]"
                      : "border-[var(--line)] hover:border-[var(--ink)]"
                  }`}
                >
                  <div
                    className="relative h-14 w-full border-b border-[var(--line)]"
                    style={{
                      backgroundColor: preset.canvasBgColor,
                      backgroundImage: preset.patternDataUri,
                      backgroundRepeat: "repeat",
                    }}
                  >
                    <span
                      className="absolute bottom-2 right-2 h-5 w-8 rounded-full shadow-sm"
                      style={{ backgroundColor: preset.swatchColor }}
                    />
                    {isActive && (
                      <span className="absolute left-2 top-2 inline-flex h-5 w-5 items-center justify-center rounded-full bg-[var(--ink)] text-[10px] font-bold text-white">
                        ✓
                      </span>
                    )}
                  </div>
                  <div className="bg-white p-2.5">
                    <p className="text-xs font-bold text-[var(--ink)]">
                      {preset.name}
                    </p>
                    <p className="text-[11px] text-[var(--muted)]">
                      {preset.subtitle}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Wallpaper Upload */}
        <div className="space-y-3 rounded-2xl border border-[var(--line)] bg-[var(--white)] p-4">
          <div>
            <p className="text-xs font-bold text-[var(--ink)]">Custom Wallpaper</p>
            <p className="mt-0.5 text-[11px] text-[var(--muted)]">
              Pick any JPG, PNG, WebP, or GIF (≤ 4 MB) from your device.
            </p>
          </div>

          {uploadError && (
            <p
              role="alert"
              className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700"
            >
              {uploadError}
            </p>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/png,image/jpeg,image/webp,image/gif"
            className="hidden"
            onChange={(e) => {
              void handleFileChange(e.target.files?.[0]);
              e.target.value = "";
            }}
          />

          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="min-h-[40px] w-full rounded-xl bg-[var(--ink)] px-4 py-2 text-xs font-bold text-white transition-colors hover:bg-[var(--ink)] disabled:opacity-50"
          >
            {uploading ? "Applying Wallpaper..." : "Upload from System"}
          </button>

          {currentTheme.id === "custom" && currentTheme.customWallpaperDataUrl && (
            <div className="space-y-2.5 pt-1">
              <label className="flex cursor-pointer items-center justify-between gap-2 text-xs font-medium text-[var(--ink)]">
                <span>Subtle readability scrim</span>
                <input
                  type="checkbox"
                  checked={Boolean(currentTheme.dimOverlay)}
                  onChange={(e) =>
                    onSelectTheme({
                      ...currentTheme,
                      dimOverlay: e.target.checked,
                    })
                  }
                  className="h-4 w-4 accent-[var(--ink)]"
                />
              </label>

              <button
                type="button"
                onClick={() => handleSelectPreset("classic")}
                className="min-h-[36px] w-full rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100"
              >
                Remove Custom Wallpaper
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
