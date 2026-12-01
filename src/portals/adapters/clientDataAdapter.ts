import {
  SEEDED_CHAT_SUMMARIES,
  SEEDED_CLIENT_USERS,
  SEEDED_GAME_RESULTS,
  SEEDED_MATCHES,
  SEEDED_OPERATIONAL_TELEMETRY,
  SEEDED_PROFILE_STATS,
  SEEDED_VENUES,
  type AnonymizedClientUser,
  type ClientChatSummary,
  type ClientGameResultSnapshot,
  type ClientMatchSnapshot,
  type ClientProfileAggregate,
  type OperationalTelemetrySnapshot,
  type VenueSnapshot,
} from "@/portals/mock/clientSnapshots";

export type {
  AnonymizedClientUser,
  ClientChatSummary,
  ClientGameResultSnapshot,
  ClientMatchSnapshot,
  ClientProfileAggregate,
  OperationalTelemetrySnapshot,
  VenueSnapshot,
};

/**
 * Strictly READ-ONLY Client Data Adapter.
 * Source priority:
 * 1) Existing client localStorage keys (read with try/catch + schema checks; never mutated)
 * 2) Built-in read-only fallback snapshots in src/portals/mock/clientSnapshots.ts
 */

const KNOWN_CLIENT_STORAGE_KEYS = {
  users: "date2_v1_users",
  matches: "date2_v1_matches",
  chats: "date2_v1_chats",
  profile: "date2_v1_profile",
  billing: "date2_v1_billing",
  gameSummaries: "date2_v2_game_summaries",
} as const;

function deepFreeze<T>(value: T): T {
  if (value === null || typeof value !== "object") return value;
  if (Array.isArray(value)) {
    value.forEach((item) => deepFreeze(item));
  } else {
    Object.values(value as Record<string, unknown>).forEach((v) => deepFreeze(v));
  }
  return Object.freeze(value);
}

function cloneFrozen<T>(value: T): T {
  const cloned =
    typeof structuredClone === "function"
      ? structuredClone(value)
      : (JSON.parse(JSON.stringify(value)) as T);
  return deepFreeze(cloned);
}

function safeReadClientJson<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export function anonymizeUserRef(rawId: string): string {
  let hash = 2166136261;
  for (let i = 0; i < rawId.length; i += 1) {
    hash ^= rawId.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const hex = (hash >>> 0).toString(16).padStart(8, "0");
  return `u_${hex.slice(0, 8)}`;
}

export function getClientUsers(): readonly AnonymizedClientUser[] {
  const stored = safeReadClientJson<unknown>(KNOWN_CLIENT_STORAGE_KEYS.users);
  if (Array.isArray(stored) && stored.length > 0) {
    const mapped: AnonymizedClientUser[] = stored
      .filter((row): row is Record<string, unknown> => Boolean(row && typeof row === "object"))
      .map((row, index) => ({
        userRef: anonymizeUserRef(String(row.id ?? `local-${index}`)),
        city: "Bengaluru",
        neighborhood: "Indiranagar",
        accountAgeDays: 14,
        kycState: "pending",
        planTier: "none",
        genderLabel: "Member",
        safetyScore: 90,
      }));
    if (mapped.length > 0) {
      return cloneFrozen([...mapped, ...SEEDED_CLIENT_USERS]);
    }
  }
  return cloneFrozen([...SEEDED_CLIENT_USERS]);
}

export function getMatches(): readonly ClientMatchSnapshot[] {
  const stored = safeReadClientJson<unknown>(KNOWN_CLIENT_STORAGE_KEYS.matches);
  if (Array.isArray(stored) && stored.length > 0) {
    const mapped: ClientMatchSnapshot[] = stored
      .filter((row): row is Record<string, unknown> => Boolean(row && typeof row === "object"))
      .slice(0, 5)
      .map((row, idx) => ({
        matchRef: `m_loc_${idx + 1}`,
        city: "Bengaluru",
        initiatorRef: anonymizeUserRef("self"),
        peerRef: anonymizeUserRef(String(row.id ?? `peer-${idx}`)),
        compatibilityPct: Number(row.compatibilityScore ?? 88),
        matchedAt: new Date().toISOString(),
        state: "active",
      }));
    return cloneFrozen([...mapped, ...SEEDED_MATCHES]);
  }
  return cloneFrozen([...SEEDED_MATCHES]);
}

export function getChatSummaries(): readonly ClientChatSummary[] {
  const stored = safeReadClientJson<unknown>(KNOWN_CLIENT_STORAGE_KEYS.chats);
  if (Array.isArray(stored) && stored.length > 0) {
    const mapped: ClientChatSummary[] = stored
      .filter((row): row is Record<string, unknown> => Boolean(row && typeof row === "object"))
      .slice(0, 4)
      .map((row, idx) => ({
        threadRef: `thr_loc_${idx + 1}`,
        city: "Bengaluru",
        participantRefs: [
          anonymizeUserRef("self"),
          anonymizeUserRef(String(row.id ?? `conv-${idx}`)),
        ],
        messageCount: Array.isArray(row.messages) ? row.messages.length : 2,
        vanishEnabled: Boolean(row.vanishEnabled),
        lastActivityAt: String(row.lastMessageAt ?? new Date().toISOString()),
      }));
    return cloneFrozen([...mapped, ...SEEDED_CHAT_SUMMARIES]);
  }
  return cloneFrozen([...SEEDED_CHAT_SUMMARIES]);
}

export function getGameResults(): readonly ClientGameResultSnapshot[] {
  const stored = safeReadClientJson<unknown>(
    KNOWN_CLIENT_STORAGE_KEYS.gameSummaries
  );
  if (Array.isArray(stored) && stored.length > 0) {
    const mapped: ClientGameResultSnapshot[] = stored
      .filter((row): row is Record<string, unknown> => Boolean(row && typeof row === "object"))
      .slice(0, 4)
      .map((row, idx) => {
        const total = Math.max(1, Number(row.total ?? 5));
        const score = Math.max(0, Number(row.score ?? 3));
        return {
          roundRef: `gm_loc_${idx + 1}`,
          city: "Bengaluru",
          gameKey: "would_you_rather",
          mode: row.mode === "solo" ? "solo" : "match",
          agreementPct: Math.min(100, Math.round((score / total) * 100)),
          completedAt: String(row.completedAt ?? new Date().toISOString()),
        };
      });
    return cloneFrozen([...mapped, ...SEEDED_GAME_RESULTS]);
  }
  return cloneFrozen([...SEEDED_GAME_RESULTS]);
}

export function getProfileStats(): ClientProfileAggregate {
  return cloneFrozen({ ...SEEDED_PROFILE_STATS });
}

export function getOperationalTelemetry(): OperationalTelemetrySnapshot {
  return cloneFrozen({ ...SEEDED_OPERATIONAL_TELEMETRY });
}

export function getVenues(): readonly VenueSnapshot[] {
  return cloneFrozen([...SEEDED_VENUES]);
}

export function runAdapterSelfCheck(): {
  ok: boolean;
  frozenUsers: boolean;
  anonymizedRefsOnly: boolean;
  venueCount: number;
} {
  const users = getClientUsers();
  const venues = getVenues();
  const frozenUsers = Object.isFrozen(users);
  const anonymizedRefsOnly = users.every((u) => /^u_[0-9a-f]{8}$/.test(u.userRef));
  return {
    ok: frozenUsers && anonymizedRefsOnly && venues.length > 0,
    frozenUsers,
    anonymizedRefsOnly,
    venueCount: venues.length,
  };
}
