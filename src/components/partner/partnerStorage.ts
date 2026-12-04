"use client";

import type { PortalSessionLike } from "@/portals/auth/permissions";
import type { CityName } from "@/portals/mock/portalData";
import type { PartnerVenueProfile } from "@/portals/services/partnerService";
import { readPortalStorage, writePortalStorage } from "@/portals/services/portalStorage";

export interface PartnerNotificationItem {
  id: string;
  title: string;
  detail: string;
  bucket: "today" | "earlier";
  timeLabel: string;
  href?: string;
  read: boolean;
}

export interface PartnerNotificationPrefs {
  voucherRedemptions: boolean;
  statementPayouts: boolean;
  badgeUpdates: boolean;
  weeklyRoiDigest: boolean;
}

export interface PartnerAccountProfile {
  displayName: string;
  email: string;
  phone: string;
}

export interface PartnerSessionDevice {
  id: string;
  device: string;
  location: string;
  lastActive: string;
  current: boolean;
}

export interface PartnerVenueDraft {
  venueId: string;
  step: 1 | 2 | 3 | 4;
  name: string;
  neighborhood: string;
  city: CityName;
  latStr: string;
  lngStr: string;
  spendBand: PartnerVenueProfile["spendBand"];
  dietaryTags: string[];
  updatedAt: string;
}

const NOTIFS_SUFFIX = "partner:notifications:v1";
const PREFS_SUFFIX = "partner:notif_prefs:v1";
const ACCOUNT_SUFFIX = "partner:account:v1";
const SESSIONS_SUFFIX = "partner:sessions:v1";
const VENUE_DRAFT_SUFFIX = "partner:venue_draft:v1";

const INITIAL_PARTNER_NOTIFS: readonly PartnerNotificationItem[] = [
  {
    id: "pn-1",
    title: "Voucher D2-DEL-1094 redeemed (10% off)",
    detail: "Booking BK-8840 · Bill ₹1,600 -> Payable ₹1,440",
    bucket: "today",
    timeLabel: "19:15 IST",
    href: "/partner/validator",
    read: false,
  },
  {
    id: "pn-2",
    title: "Date-Safe & Queer-Friendly badge verified",
    detail: "Third Wave Roasters, Indiranagar passed safety verification.",
    bucket: "today",
    timeLabel: "14:20 IST",
    href: "/partner/venue",
    read: false,
  },
  {
    id: "pn-3",
    title: "November 2026 statement settled via NEFT",
    detail: "₹24,523 commission reconciled across 131 redeemed couples.",
    bucket: "earlier",
    timeLabel: "Yesterday",
    href: "/partner/statements",
    read: true,
  },
];

export function readPartnerNotifications(): PartnerNotificationItem[] {
  return readPortalStorage<PartnerNotificationItem[]>(NOTIFS_SUFFIX, [
    ...INITIAL_PARTNER_NOTIFS,
  ]);
}

export function writePartnerNotifications(
  items: PartnerNotificationItem[]
): PartnerNotificationItem[] {
  writePortalStorage(NOTIFS_SUFFIX, items);
  return items;
}

export function appendPartnerNotification(
  item: Omit<PartnerNotificationItem, "id" | "bucket" | "read">
): PartnerNotificationItem[] {
  const current = readPartnerNotifications();
  const next: PartnerNotificationItem[] = [
    {
      ...item,
      id: `pn-${Date.now()}`,
      bucket: "today" as const,
      read: false,
    },
    ...current,
  ].slice(0, 20);
  return writePartnerNotifications(next);
}

export function readPartnerNotificationPrefs(): PartnerNotificationPrefs {
  return readPortalStorage<PartnerNotificationPrefs>(PREFS_SUFFIX, {
    voucherRedemptions: true,
    statementPayouts: true,
    badgeUpdates: true,
    weeklyRoiDigest: false,
  });
}

export function writePartnerNotificationPrefs(
  prefs: PartnerNotificationPrefs
): PartnerNotificationPrefs {
  writePortalStorage(PREFS_SUFFIX, prefs);
  return prefs;
}

export function readPartnerAccountProfile(
  session: PortalSessionLike
): PartnerAccountProfile {
  return readPortalStorage<PartnerAccountProfile>(ACCOUNT_SUFFIX, {
    displayName: session.displayName,
    email: "owner@thirdwave-partner.in",
    phone: "+91 98450 22190",
  });
}

export function writePartnerAccountProfile(
  profile: PartnerAccountProfile
): PartnerAccountProfile {
  writePortalStorage(ACCOUNT_SUFFIX, profile);
  return profile;
}

export function readPartnerSessions(): PartnerSessionDevice[] {
  return readPortalStorage<PartnerSessionDevice[]>(SESSIONS_SUFFIX, [
    {
      id: "ps-current",
      device: "Chrome on Windows · Partner Studio",
      location: "Bengaluru, IN",
      lastActive: "Active now",
      current: true,
    },
    {
      id: "ps-pos",
      device: "iPad Safari · Front Desk Validator",
      location: "Indiranagar, Bengaluru",
      lastActive: "2h ago",
      current: false,
    },
    {
      id: "ps-mobile",
      device: "Mobile Chrome · Owner Phone",
      location: "Bengaluru, IN",
      lastActive: "Yesterday, 21:10 IST",
      current: false,
    },
  ]);
}

export function writePartnerSessions(
  sessions: PartnerSessionDevice[]
): PartnerSessionDevice[] {
  writePortalStorage(SESSIONS_SUFFIX, sessions);
  return sessions;
}

export function readPartnerVenueDraft(venueId: string): PartnerVenueDraft | null {
  const draft = readPortalStorage<PartnerVenueDraft | null>(
    VENUE_DRAFT_SUFFIX,
    null
  );
  if (!draft || draft.venueId !== venueId) return null;
  return draft;
}

export function writePartnerVenueDraft(draft: PartnerVenueDraft | null): void {
  writePortalStorage(VENUE_DRAFT_SUFFIX, draft);
}
