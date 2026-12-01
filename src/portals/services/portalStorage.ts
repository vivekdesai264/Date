export const PORTAL_STORAGE_PREFIX = "d2portal:";

export function readPortalStorage<T>(suffix: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(`${PORTAL_STORAGE_PREFIX}${suffix}`);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writePortalStorage<T>(suffix: string, value: T): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      `${PORTAL_STORAGE_PREFIX}${suffix}`,
      JSON.stringify(value)
    );
  } catch {
    // Ignore storage quota errors
  }
}
