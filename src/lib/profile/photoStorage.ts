import { getScopedDate2Key } from "@/lib/storage/date2Storage";

const PROFILE_PHOTOS_BASE_KEY = "date2_profile_photos";

export function readSavedProfilePhotos(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(
      getScopedDate2Key(PROFILE_PHOTOS_BASE_KEY)
    );
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is string => typeof item === "string" && item.length > 0
    );
  } catch {
    return [];
  }
}

export function writeSavedProfilePhotos(photos: string[]): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      getScopedDate2Key(PROFILE_PHOTOS_BASE_KEY),
      JSON.stringify(photos)
    );
  } catch {
    // Ignore storage quota or access errors
  }
}
