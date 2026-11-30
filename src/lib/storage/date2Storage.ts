export const DATE2_STORAGE_KEYS = {
  users: "date2_v1_users",
  session: "date2_v1_session",
  kyc: "date2_v1_kyc",
  profile: "date2_v1_profile",
  matches: "date2_v1_matches",
  chats: "date2_v1_chats",
  theme: "date2_v1_theme",
  incognito: "date2_v1_incognito",
  marketplace: "date2_v1_marketplace",
  billing: "date2_v1_billing",
  mobileFrame: "date2_v1_mobile_frame",
} as const;

export function readDate2Storage<T>(key: string, fallback: T): T {
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function writeDate2Storage<T>(key: string, value: T): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function removeDate2Storage(key: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore storage access errors
  }
}

export function getScopedDate2Key(baseKey: string): string {
  const session = readDate2Storage<{ id?: string } | null>(
    DATE2_STORAGE_KEYS.session,
    null
  );
  if (session?.id) {
    return `${baseKey}_${session.id}`;
  }
  return baseKey;
}

export function resetInMemoryUserCaches(): void {
  const g = globalThis as typeof globalThis & {
    __date2MockKycState?: unknown;
    __date2SavedMockPersonalInfo?: unknown;
  };
  g.__date2MockKycState = undefined;
  g.__date2SavedMockPersonalInfo = undefined;
}

export function clearAllDate2Storage(): void {
  if (typeof window === "undefined") return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && (k.startsWith("date2_v1_") || k.startsWith("date2_profile_photos"))) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      window.localStorage.removeItem(k);
    }
    window.sessionStorage.removeItem("date2_dev_mock_session_user");
    window.sessionStorage.removeItem("date2_dev_mock_kyc_status");
    window.sessionStorage.removeItem("date2_dev_mock_personal_info");
    resetInMemoryUserCaches();
  } catch {
    // Ignore storage access errors
  }
}

/**
 * Purges any legacy @ananya_qa / @qa_demo seeded demo state from localStorage
 * so existing browser sessions start completely blank.
 */
export function purgeStaleDemoSeed(): void {
  if (typeof window === "undefined") return;
  try {
    const sessionRaw = window.localStorage.getItem(DATE2_STORAGE_KEYS.session);
    const hasLegacySeed =
      sessionRaw &&
      (sessionRaw.includes("qa-demo-user") ||
        sessionRaw.includes("ananya_qa") ||
        sessionRaw.includes("qa_demo@date2.app"));

    if (hasLegacySeed) {
      clearAllDate2Storage();
      return;
    }

    // Also clear any scoped demo keys left behind
    const demoKeys: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && k.includes("qa-demo-user")) {
        demoKeys.push(k);
      }
    }
    for (const k of demoKeys) {
      window.localStorage.removeItem(k);
    }
  } catch {
    // Ignore storage access errors
  }
}
