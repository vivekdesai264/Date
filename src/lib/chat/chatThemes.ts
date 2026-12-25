import type { CSSProperties } from "react";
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

export interface ChatThreadAppearance {
  isClassic: boolean;
  isDarkCanvas: boolean;
  canvasStyle: CSSProperties;
  sentBubbleStyle: CSSProperties;
  receivedBubbleStyle: CSSProperties;
  metaStyle?: CSSProperties;
  readCheckColor?: string;
  isLightSentText: boolean;
  isLightReceivedText: boolean;
}

const LOVE_HEARTS_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="72" height="72" viewBox="0 0 72 72"><path d="M20 26c0-3.2 2.6-5.5 5.6-5.5 2 0 3.7 1 4.4 2.4.7-1.4 2.4-2.4 4.4-2.4 3 0 5.6 2.3 5.6 5.5 0 4.6-5.5 8.8-10 12.2-4.5-3.4-10-7.6-10-12.2z" fill="#F472B6" fill-opacity="0.28"/><path d="M48 52c0-2 1.6-3.4 3.5-3.4 1.2 0 2.3.6 2.8 1.5.5-.9 1.6-1.5 2.8-1.5 1.9 0 3.5 1.4 3.5 3.4 0 2.8-3.4 5.4-6.3 7.5-2.9-2.1-6.3-4.7-6.3-7.5z" fill="#EC4899" fill-opacity="0.22"/></svg>`
);

const CUTE_CATS_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="84" height="84" viewBox="0 0 84 84" fill="none" stroke="#3B4D7A" stroke-opacity="0.24" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M18 32l3-8 6 5h10l6-5 3 8c1 5-2 11-14 11S17 37 18 32z"/><circle cx="27" cy="34" r="1.2" fill="#3B4D7A" fill-opacity="0.3"/><circle cx="37" cy="34" r="1.2" fill="#3B4D7A" fill-opacity="0.3"/><path d="M30 38c1.2 1 2.8 1 4 0"/><circle cx="62" cy="60" r="3.2"/><circle cx="57" cy="54" r="1.5"/><circle cx="62" cy="52" r="1.5"/><circle cx="67" cy="54" r="1.5"/></svg>`
);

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
    swatchColor: "#BE185D",
    canvasBgColor: "#FFF5F8",
    patternDataUri: `url("data:image/svg+xml,${LOVE_HEARTS_SVG}")`,
    sentBubbleClass: "rounded-br-sm bg-[#BE185D] text-white",
    receivedBubbleClass:
      "rounded-bl-sm border border-[#FBCFE8] bg-white text-[#040515]",
    timestampClass: "text-[#831843]",
  },
  {
    id: "cute_cats",
    name: "Cute Cats",
    subtitle: "Warm sage doodle pattern",
    swatchColor: "#D8DDD0",
    canvasBgColor: "#E8EAE0",
    patternDataUri: `url("data:image/svg+xml,${CUTE_CATS_SVG}")`,
    sentBubbleClass: "rounded-br-sm bg-[#1F2430] text-white",
    receivedBubbleClass:
      "rounded-bl-sm border border-[#D5D9C8] bg-white text-[#040515]",
    timestampClass: "text-[#3A3F32]",
  },
  {
    id: "midnight_sky",
    name: "Midnight Ink",
    subtitle: "Deep near-black surface",
    swatchColor: "#12151C",
    canvasBgColor: "#12151C",
    isDark: true,
    sentBubbleClass: "rounded-br-sm bg-[#E2FA6E] text-[#040515]",
    receivedBubbleClass:
      "rounded-bl-sm border border-white/10 bg-[#212633] text-[#F5F6F0]",
    timestampClass: "text-white/75",
  },
  {
    id: "mint_breeze",
    name: "Fresh Clover",
    subtitle: "Crisp botanical green",
    swatchColor: "#166534",
    canvasBgColor: "#E6F4EC",
    sentBubbleClass: "rounded-br-sm bg-[#166534] text-white",
    receivedBubbleClass:
      "rounded-bl-sm border border-[#BBE2CA] bg-white text-[#040515]",
    timestampClass: "text-[#14532D]",
  },
  {
    id: "sunset_peach",
    name: "Electric Blue",
    subtitle: "Cobalt accent canvas",
    swatchColor: "#0A47D1",
    canvasBgColor: "#EAF0FF",
    sentBubbleClass: "rounded-br-sm bg-[#0A47D1] text-white",
    receivedBubbleClass:
      "rounded-bl-sm border border-[#C7D7FE] bg-white text-[#040515]",
    timestampClass: "text-[#1E3A8A]",
  },
];

export function resolveChatThreadAppearance(
  savedTheme: SavedChatTheme
): ChatThreadAppearance {
  if (savedTheme.id === "custom" && savedTheme.customWallpaperDataUrl) {
    const dim = Boolean(savedTheme.dimOverlay);
    const safeUrl = `url("${savedTheme.customWallpaperDataUrl}")`;
    return {
      isClassic: false,
      isDarkCanvas: dim,
      canvasStyle: {
        backgroundColor: dim ? "#12151C" : "#F1F2EC",
        backgroundImage: dim
          ? `linear-gradient(rgba(4, 5, 21, 0.45), rgba(4, 5, 21, 0.45)), ${safeUrl}`
          : safeUrl,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      },
      sentBubbleStyle: {
        backgroundColor: "#E2FA6E",
        color: "#040515",
        boxShadow: "0 1px 4px rgba(4, 5, 21, 0.16)",
      },
      receivedBubbleStyle: {
        backgroundColor: "rgba(255, 255, 255, 0.94)",
        color: "#040515",
        border: "1px solid rgba(4, 5, 21, 0.12)",
        boxShadow: "0 1px 4px rgba(4, 5, 21, 0.12)",
      },
      metaStyle: {
        color: dim ? "#F8F9F4" : "#040515",
        backgroundColor: dim
          ? "rgba(4, 5, 21, 0.62)"
          : "rgba(255, 255, 255, 0.86)",
        padding: "2px 8px",
        borderRadius: "9999px",
      },
      readCheckColor: dim ? "#E2FA6E" : "#0A47D1",
      isLightSentText: false,
      isLightReceivedText: false,
    };
  }

  switch (savedTheme.id) {
    case "love_hearts": {
      const preset = CHAT_THEMES.find((t) => t.id === "love_hearts");
      return {
        isClassic: false,
        isDarkCanvas: false,
        canvasStyle: {
          backgroundColor: "#FFF5F8",
          backgroundImage: preset?.patternDataUri,
          backgroundRepeat: "repeat",
        },
        sentBubbleStyle: {
          backgroundColor: "#BE185D",
          color: "#FFFFFF",
        },
        receivedBubbleStyle: {
          backgroundColor: "#FFFFFF",
          color: "#040515",
          border: "1px solid #FBCFE8",
        },
        metaStyle: { color: "#831843" },
        readCheckColor: "#BE185D",
        isLightSentText: true,
        isLightReceivedText: false,
      };
    }

    case "cute_cats": {
      const preset = CHAT_THEMES.find((t) => t.id === "cute_cats");
      return {
        isClassic: false,
        isDarkCanvas: false,
        canvasStyle: {
          backgroundColor: "#E8EAE0",
          backgroundImage: preset?.patternDataUri,
          backgroundRepeat: "repeat",
        },
        sentBubbleStyle: {
          backgroundColor: "#1F2430",
          color: "#FFFFFF",
        },
        receivedBubbleStyle: {
          backgroundColor: "#FFFFFF",
          color: "#040515",
          border: "1px solid #D5D9C8",
        },
        metaStyle: { color: "#3A3F32" },
        readCheckColor: "#1F2430",
        isLightSentText: true,
        isLightReceivedText: false,
      };
    }

    case "midnight_sky":
      return {
        isClassic: false,
        isDarkCanvas: true,
        canvasStyle: {
          backgroundColor: "#12151C",
        },
        sentBubbleStyle: {
          backgroundColor: "#E2FA6E",
          color: "#040515",
        },
        receivedBubbleStyle: {
          backgroundColor: "#212633",
          color: "#F5F6F0",
          border: "1px solid rgba(255, 255, 255, 0.12)",
        },
        metaStyle: { color: "rgba(245, 246, 240, 0.78)" },
        readCheckColor: "#E2FA6E",
        isLightSentText: false,
        isLightReceivedText: true,
      };

    case "mint_breeze":
      return {
        isClassic: false,
        isDarkCanvas: false,
        canvasStyle: {
          backgroundColor: "#E6F4EC",
        },
        sentBubbleStyle: {
          backgroundColor: "#166534",
          color: "#FFFFFF",
        },
        receivedBubbleStyle: {
          backgroundColor: "#FFFFFF",
          color: "#040515",
          border: "1px solid #BBE2CA",
        },
        metaStyle: { color: "#14532D" },
        readCheckColor: "#166534",
        isLightSentText: true,
        isLightReceivedText: false,
      };

    case "sunset_peach":
      return {
        isClassic: false,
        isDarkCanvas: false,
        canvasStyle: {
          backgroundColor: "#EAF0FF",
        },
        sentBubbleStyle: {
          backgroundColor: "#0A47D1",
          color: "#FFFFFF",
        },
        receivedBubbleStyle: {
          backgroundColor: "#FFFFFF",
          color: "#040515",
          border: "1px solid #C7D7FE",
        },
        metaStyle: { color: "#1E3A8A" },
        readCheckColor: "#0A47D1",
        isLightSentText: true,
        isLightReceivedText: false,
      };

    case "classic":
    default:
      return {
        isClassic: true,
        isDarkCanvas: false,
        canvasStyle: {
          backgroundColor: "var(--d2-card)",
        },
        sentBubbleStyle: {
          backgroundColor: "var(--d2-lime)",
          color: "var(--d2-ink-on-lime)",
        },
        receivedBubbleStyle: {
          backgroundColor: "var(--d2-muted-fill)",
          color: "var(--d2-ink)",
        },
        isLightSentText: false,
        isLightReceivedText: false,
      };
  }
}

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
