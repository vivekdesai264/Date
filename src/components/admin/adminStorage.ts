"use client";

import type { Role } from "@/portals/auth/roles";
import type { PortalSessionLike } from "@/portals/auth/permissions";
import type { TaxonomyItem } from "@/portals/mock/portalData";
import { INITIAL_TAXONOMY_ITEMS } from "@/portals/mock/portalData";
import { readPortalStorage, writePortalStorage } from "@/portals/services/portalStorage";

export interface AdminNotificationItem {
  id: string;
  title: string;
  detail: string;
  bucket: "today" | "earlier";
  timeLabel: string;
  href?: string;
  read: boolean;
}

export interface AdminNotificationPrefs {
  sosEscalations: boolean;
  appealsQueue: boolean;
  kycFlags: boolean;
  failedMandates: boolean;
  taxonomyPublishes: boolean;
}

export interface AdminAccountProfile {
  displayName: string;
  email: string;
  phone: string;
}

export interface AdminSessionDevice {
  id: string;
  device: string;
  location: string;
  lastActive: string;
  current: boolean;
}

export interface TaxonomyVersionSnapshot {
  version: number;
  publishedAt: string;
  publishedBy: string;
  reasonCode: string;
  itemCount: number;
  items: TaxonomyItem[];
}

export type AdminDensity = "comfortable" | "compact";

const NOTIFS_SUFFIX = "admin:notifications:v1";
const PREFS_SUFFIX = "admin:notif_prefs:v1";
const ACCOUNT_SUFFIX = "admin:account:v1";
const SESSIONS_SUFFIX = "admin:sessions:v1";
const DENSITY_SUFFIX = "admin:density:v1";
const CHECKLIST_SUFFIX = "admin:checklist:v1";
const TAX_HISTORY_SUFFIX = "admin:taxonomy:history:v1";

const INITIAL_ADMIN_NOTIFS: readonly AdminNotificationItem[] = [
  {
    id: "an-1",
    title: "BK-9088 high-priority SOS in Bandra West",
    detail: "Escrow hold ₹1,800 · Subko Craft Bakehouse awaiting dispatch ack.",
    bucket: "today",
    timeLabel: "18:20 IST",
    href: "/admin/sos",
    read: false,
  },
  {
    id: "an-2",
    title: "2 KYC records flagged for manual OCR",
    detail: "u_6d19c431 (DOB mismatch) & u_1e90bc77 (glare flag).",
    bucket: "today",
    timeLabel: "17:15 IST",
    href: "/admin/kyc",
    read: false,
  },
  {
    id: "an-3",
    title: "TX-8802 UPI AutoPay failed mandate",
    detail: "₹50 Plus mandate entered 3-day Razorpay grace window.",
    bucket: "today",
    timeLabel: "14:35 IST",
    href: "/admin/finance",
    read: false,
  },
  {
    id: "an-4",
    title: "Moderation appeals older than 24h",
    detail: "vio_52c09 & vio_88a12 awaiting appeal decision.",
    bucket: "earlier",
    timeLabel: "Yesterday",
    href: "/admin/moderation",
    read: true,
  },
];

export function readAdminNotifications(): AdminNotificationItem[] {
  return readPortalStorage<AdminNotificationItem[]>(NOTIFS_SUFFIX, [
    ...INITIAL_ADMIN_NOTIFS,
  ]);
}

export function writeAdminNotifications(
  items: AdminNotificationItem[]
): AdminNotificationItem[] {
  writePortalStorage(NOTIFS_SUFFIX, items);
  return items;
}

export function appendAdminNotification(
  item: Omit<AdminNotificationItem, "id" | "bucket" | "read">
): AdminNotificationItem[] {
  const current = readAdminNotifications();
  const next: AdminNotificationItem[] = [
    {
      ...item,
      id: `an-${Date.now()}`,
      bucket: "today" as const,
      read: false,
    },
    ...current,
  ].slice(0, 25);
  return writeAdminNotifications(next);
}

export function readAdminNotificationPrefs(): AdminNotificationPrefs {
  return readPortalStorage<AdminNotificationPrefs>(PREFS_SUFFIX, {
    sosEscalations: true,
    appealsQueue: true,
    kycFlags: true,
    failedMandates: true,
    taxonomyPublishes: false,
  });
}

export function writeAdminNotificationPrefs(
  prefs: AdminNotificationPrefs
): AdminNotificationPrefs {
  writePortalStorage(PREFS_SUFFIX, prefs);
  return prefs;
}

export function readAdminAccountProfile(
  session: PortalSessionLike
): AdminAccountProfile {
  return readPortalStorage<AdminAccountProfile>(
    `${ACCOUNT_SUFFIX}:${session.userId}`,
    {
      displayName: session.displayName,
      email: `${session.role.toLowerCase()}@date2.internal`,
      phone: "+91 80 4120 8890",
    }
  );
}

export function writeAdminAccountProfile(
  session: PortalSessionLike,
  profile: AdminAccountProfile
): AdminAccountProfile {
  writePortalStorage(`${ACCOUNT_SUFFIX}:${session.userId}`, profile);
  return profile;
}

export function readAdminSessions(userId: string): AdminSessionDevice[] {
  return readPortalStorage<AdminSessionDevice[]>(`${SESSIONS_SUFFIX}:${userId}`, [
    {
      id: "as-cur",
      device: "Chrome on Windows · Admin Console",
      location: "Bengaluru Ops VPC",
      lastActive: "Active now",
      current: true,
    },
    {
      id: "as-vpn",
      device: "Firefox macOS · WireGuard Ops",
      location: "Mumbai Office",
      lastActive: "Yesterday, 20:42 IST",
      current: false,
    },
  ]);
}

export function writeAdminSessions(
  userId: string,
  sessions: AdminSessionDevice[]
): AdminSessionDevice[] {
  writePortalStorage(`${SESSIONS_SUFFIX}:${userId}`, sessions);
  return sessions;
}

export function readAdminDensity(): AdminDensity {
  return readPortalStorage<AdminDensity>(DENSITY_SUFFIX, "comfortable");
}

export function writeAdminDensity(density: AdminDensity): AdminDensity {
  writePortalStorage(DENSITY_SUFFIX, density);
  return density;
}

export function readAdminChecklist(role: Role): Record<string, boolean> {
  return readPortalStorage<Record<string, boolean>>(
    `${CHECKLIST_SUFFIX}:${role}`,
    {}
  );
}

export function toggleAdminChecklistItem(
  role: Role,
  itemKey: string
): Record<string, boolean> {
  const current = readAdminChecklist(role);
  const next = { ...current, [itemKey]: !current[itemKey] };
  writePortalStorage(`${CHECKLIST_SUFFIX}:${role}`, next);
  return next;
}

const INITIAL_TAXONOMY_HISTORY: readonly TaxonomyVersionSnapshot[] = [
  {
    version: 14,
    publishedAt: "2026-11-29T15:10:00.000Z",
    publishedBy: "adm_tax_02 (TAXONOMY_MANAGER)",
    reasonCode: "QUARTERLY_INCLUSIVITY_UPDATE",
    itemCount: INITIAL_TAXONOMY_ITEMS.length,
    items: [...INITIAL_TAXONOMY_ITEMS],
  },
  {
    version: 13,
    publishedAt: "2026-10-18T11:30:00.000Z",
    publishedBy: "adm_tax_02 (TAXONOMY_MANAGER)",
    reasonCode: "LOCALIZATION_CORRECTION",
    itemCount: INITIAL_TAXONOMY_ITEMS.length - 1,
    items: INITIAL_TAXONOMY_ITEMS.slice(0, -1),
  },
];

export function readTaxonomyHistory(): TaxonomyVersionSnapshot[] {
  return readPortalStorage<TaxonomyVersionSnapshot[]>(TAX_HISTORY_SUFFIX, [
    ...INITIAL_TAXONOMY_HISTORY,
  ]);
}

export function recordTaxonomyHistorySnapshot(
  snapshot: TaxonomyVersionSnapshot
): TaxonomyVersionSnapshot[] {
  const current = readTaxonomyHistory();
  const next = [snapshot, ...current.filter((s) => s.version !== snapshot.version)];
  writePortalStorage(TAX_HISTORY_SUFFIX, next);
  return next;
}
