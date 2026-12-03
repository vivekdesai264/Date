import { readDate2Storage, writeDate2Storage } from "@/lib/storage/date2Storage";

export type ChatThemeId =
  | "classic"
  | "love_hearts"
  | "cute_cats"
  | "midnight_sky"
  | "mint_breeze"
  | "sunset_peach"
  | "custom";

export interface SavedChatTheme {
  id: ChatThemeId;
  customWallpaperDataUrl?: string;
  dimOverlay?: boolean;
}

export interface ChatThemePreset {
  id: Exclude<ChatThemeId, "custom">;
  name: string;
  subtitle: string;
  swatchColor: string;
  canvasBgColor: string;
  patternDataUri?: string;
  isDark?: boolean;
  sentBubbleClass: string;
  receivedBubbleClass: string;
  timestampClass: string;
}

const LOVE_HEARTS_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="72" height="72" viewBox="0 0 72 72"><path d="M20 26c0-3.2 2.6-5.5 5.6-5.5 2 0 3.7 1 4.4 2.4.7-1.4 2.4-2.4 4.4-2.4 3 0 5.6 2.3 5.6 5.5 0 4.6-5.5 8.8-10 12.2-4.5-3.4-10-7.6-10-12.2z" fill="%23F472B6" fill-opacity="0.22"/><path d="M48 52c0-2 1.6-3.4 3.5-3.4 1.2 0 2.3.6 2.8 1.5.5-.9 1.6-1.5 2.8-1.5 1.9 0 3.5 1.4 3.5 3.4 0 2.8-3.4 5.4-6.3 7.5-2.9-2.1-6.3-4.7-6.3-7.5z" fill="%23EC4899" fill-opacity="0.18"/></svg>`;

const CUTE_CATS_SVG = `<svg xmlns="http://www.w3.org/2000/svg" width="84" height="84" viewBox="0 0 84 84" fill="none" stroke="%233B4D7A" stroke-opacity="0.18" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 32l3-8 6 5h10l6-5 3 8c1 5-2 11-14 11S17 37 18 32z"/><circle cx="27" cy="34" r="1.2" fill="%233B4D7A" fill-opacity="0.25"/><circle cx="37" cy="34" r="1.2" fill="%233B4D7A" fill-opacity="0.25"/><path d="M30 38c1.2 1 2.8 1 4 0"/><circle cx="62" cy="60" r="3.2"/><circle cx="57" cy="54" r="1.5"/><circle cx="62" cy="52" r="1.5"/><circle cx="67" cy="54" r="1.5"/></svg>`;

export const CHAT_THEMES: ChatThemePreset[] = [
  {
    id: "classic",
    name: "Date² Classic",
    subtitle: "Lime & sage flat canvas",
    swatchColor: "var(--lime)",
    canvasBgColor: "var(--white)",
    sentBubbleClass: "rounded-br-sm bg-[var(--lime)] text-[var(--ink)]",
    receivedBubbleClass:
      "rounded-bl-sm bg-[var(--sage)] text-[var(--ink)]",
    timestampClass: "text-[var(--muted)]",
  },
  {
    id: "love_hearts",
    name: "Love",
    subtitle: "Magenta accents",
    swatchColor: "var(--magenta)",
    canvasBgColor: "var(--white)",
    patternDataUri: `url("data:image/svg+xml,${LOVE_HEARTS_SVG}")`,
    sentBubbleClass: "rounded-br-sm bg-[var(--magenta)] text-[var(--white)]",
    receivedBubbleClass:
      "rounded-bl-sm border border-[var(--line)] bg-[var(--sage)] text-[var(--ink)]",
    timestampClass: "text-[var(--muted)]",
  },
  {
    id: "cute_cats",
    name: "Cute Cats",
    subtitle: "Warm sage doodle pattern",
    swatchColor: "var(--sage)",
    canvasBgColor: "var(--sage)",
    patternDataUri: `url("data:image/svg+xml,${CUTE_CATS_SVG}")`,
    sentBubbleClass: "rounded-br-sm bg-[var(--ink)] text-[var(--white)]",
    receivedBubbleClass:
      "rounded-bl-sm border border-[var(--line)] bg-[var(--white)] text-[var(--ink)]",
    timestampClass: "text-[var(--muted)]",
  },
  {
    id: "midnight_sky",
    name: "Midnight Ink",
    subtitle: "Deep near-black surface",
    swatchColor: "var(--ink)",
    canvasBgColor: "var(--ink)",
    isDark: true,
    sentBubbleClass: "rounded-br-sm bg-[var(--lime)] text-[var(--ink)]",
    receivedBubbleClass:
      "rounded-bl-sm border border-white/10 bg-[var(--ink-hover)] text-[var(--white)]",
    timestampClass: "text-white/70",
  },
  {
    id: "mint_breeze",
    name: "Fresh Clover",
    subtitle: "Crisp botanical green",
    swatchColor: "var(--success)",
    canvasBgColor: "var(--success-soft)",
    sentBubbleClass: "rounded-br-sm bg-[var(--success)] text-[var(--white)]",
    receivedBubbleClass:
      "rounded-bl-sm border border-[var(--line)] bg-[var(--white)] text-[var(--ink)]",
    timestampClass: "text-[var(--success)]",
  },
  {
    id: "sunset_peach",
    name: "Electric Blue",
    subtitle: "Cobalt accent canvas",
    swatchColor: "var(--blue)",
    canvasBgColor: "var(--white)",
    sentBubbleClass: "rounded-br-sm bg-[var(--blue)] text-[var(--white)]",
    receivedBubbleClass:
      "rounded-bl-sm border border-[var(--line)] bg-[var(--sage)] text-[var(--ink)]",
    timestampClass: "text-[var(--muted)]",
  },
];

const CHAT_THEMES_STORAGE_KEY = "date2_v1_chat_themes";

export function readChatThemeMap(): Record<string, SavedChatTheme> {
  return readDate2Storage<Record<string, SavedChatTheme>>(
    CHAT_THEMES_STORAGE_KEY,
    {}
  );
}

export function writeChatThemeForConversation(
  conversationId: string,
  theme: SavedChatTheme
): Record<string, SavedChatTheme> {
  const current = readChatThemeMap();
  const next = { ...current, [conversationId]: theme };
  writeDate2Storage(CHAT_THEMES_STORAGE_KEY, next);
  return next;
}

export const MAX_WALLPAPER_BYTES = 4 * 1024 * 1024;
const ALLOWED_WALLPAPER_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
]);

export function compressWallpaperFile(file: File): Promise<string> {
  if (!ALLOWED_WALLPAPER_TYPES.has(file.type)) {
    return Promise.reject(
      new Error("Please choose a PNG, JPG, WebP, or GIF image.")
    );
  }
  if (file.size > MAX_WALLPAPER_BYTES) {
    return Promise.reject(
      new Error("Wallpaper image must be 4 MB or smaller.")
    );
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== "string") {
        reject(new Error("Could not read image file."));
        return;
      }

      if (file.type === "image/gif") {
        resolve(result);
        return;
      }

      const img = new Image();
      img.onload = () => {
        const maxDim = 1440;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const width = Math.round(img.width * scale);
        const height = Math.round(img.height * scale);

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/webp", 0.82));
      };
      img.onerror = () => resolve(result);
      img.src = result;
    };
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });
}
