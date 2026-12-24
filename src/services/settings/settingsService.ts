import {
  getScopedDate2Key,
  readDate2Storage,
  writeDate2Storage,
} from "@/lib/storage/date2Storage";

export interface AppNotificationV2 {
  id: string;
  title: string;
  subtitle: string;
  category: "match" | "safety" | "billing" | "system";
  createdAt: string;
  read: boolean;
}

export interface HelpTicketV2 {
  id: string;
  subject: string;
  details: string;
  createdAt: string;
  status: "Saved locally (Demo — not sent)";
}

const NOTIFICATIONS_BASE_KEY = "date2_v2_notifications";
const HELP_TICKETS_BASE_KEY = "date2_v2_help_tickets";

function getNotificationsKey(): string {
  return getScopedDate2Key(NOTIFICATIONS_BASE_KEY);
}

function getHelpTicketsKey(): string {
  return getScopedDate2Key(HELP_TICKETS_BASE_KEY);
}

// TODO(backend): GET /v1/notifications
export function readAppNotificationsV2(): AppNotificationV2[] {
  const list = readDate2Storage<AppNotificationV2[]>(getNotificationsKey(), []);
  return Array.isArray(list) ? list : [];
}

// TODO(backend): POST /v1/notifications/read
export function markAllNotificationsReadV2(): AppNotificationV2[] {
  const next = readAppNotificationsV2().map((n) => ({ ...n, read: true }));
  writeDate2Storage(getNotificationsKey(), next);
  return next;
}

export function clearAppNotificationsV2(): AppNotificationV2[] {
  writeDate2Storage(getNotificationsKey(), []);
  return [];
}

export function appendAppNotificationV2(
  input: Omit<AppNotificationV2, "id" | "createdAt" | "read">
): AppNotificationV2[] {
  const current = readAppNotificationsV2();
  const nextItem: AppNotificationV2 = {
    ...input,
    id: `notif-${Date.now()}`,
    createdAt: new Date().toISOString(),
    read: false,
  };
  const next = [nextItem, ...current].slice(0, 50);
  writeDate2Storage(getNotificationsKey(), next);
  return next;
}

// TODO(backend): GET /v1/support/tickets
export function readHelpTicketsV2(): HelpTicketV2[] {
  const list = readDate2Storage<HelpTicketV2[]>(getHelpTicketsKey(), []);
  return Array.isArray(list) ? list : [];
}

// TODO(backend): POST /v1/support/tickets
export function submitDemoHelpTicketV2(
  subject: string,
  details: string
): HelpTicketV2[] {
  const current = readHelpTicketsV2();
  const ticket: HelpTicketV2 = {
    id: `ticket-${Date.now()}`,
    subject: subject.trim(),
    details: details.trim(),
    createdAt: new Date().toISOString(),
    status: "Saved locally (Demo — not sent)",
  };
  const next = [ticket, ...current].slice(0, 30);
  writeDate2Storage(getHelpTicketsKey(), next);
  return next;
}
