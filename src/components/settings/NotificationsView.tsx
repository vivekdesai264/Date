"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Bell,
  CalendarHeart,
  CheckCheck,
  Heart,
  Info,
  ShieldAlert,
  Ticket,
  Wrench,
} from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import {
  markAllNotificationsReadV2,
  markNotificationReadV2,
  readNotificationsV2,
  subscribeNotificationsV2,
  type AppNotificationV2,
  type NotificationCategoryV2,
} from "@/lib/v2/date2V2State";

function getCategoryIcon(category: NotificationCategoryV2) {
  switch (category) {
    case "match":
      return Heart;
    case "date_plan":
      return CalendarHeart;
    case "voucher":
      return Ticket;
    case "safety":
      return ShieldAlert;
    case "support":
      return Wrench;
    default:
      return Info;
  }
}

function formatNotificationTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "Just now";
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function NotificationsView() {
  const [items, setItems] = useState<AppNotificationV2[]>([]);
  const [loaded, setLoaded] = useState(false);

  const refresh = useCallback(() => {
    setItems(readNotificationsV2());
    setLoaded(true);
  }, []);

  useEffect(() => {
    refresh();
    return subscribeNotificationsV2(refresh);
  }, [refresh]);

  const unreadCount = items.filter((item) => !item.read).length;

  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="profile"
        topBarTitle="Notifications"
        eyebrow="PREFERENCES"
        title="Notifications"
        subtitle="Real updates created by your matches, date plans, vouchers, safety notes, and bookings on this device."
        backHref="/profile/settings"
        headerRightSlot={
          unreadCount > 0 ? (
            <button
              type="button"
              onClick={() => setItems(markAllNotificationsReadV2())}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-3.5 text-xs font-semibold text-[var(--d2-ink)] hover:bg-[var(--d2-muted-fill)]"
            >
              <CheckCheck className="h-4 w-4 text-[var(--d2-blue)]" />
              <span>Mark all read</span>
            </button>
          ) : undefined
        }
      >
        <div className="space-y-4">
          {!loaded ? (
            <div className="rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-6 text-sm text-[var(--d2-muted)]">
              Loading notifications...
            </div>
          ) : items.length === 0 ? (
            <section className="rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-6 text-center sm:p-8">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[14px] bg-[var(--d2-pale-lime)] text-[var(--d2-pale-lime-ink)]">
                <Bell className="h-5 w-5" />
              </div>
              <h2 className="mt-3 text-lg font-bold text-[var(--d2-ink)]">
                No notifications yet
              </h2>
              <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[var(--d2-muted)]">
                Date² only shows notifications from real in-app activity on this
                device — such as saving a support note, selecting a demo plan,
                confirming a date plan, or logging a booking.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
                <Link
                  href="/home"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-[12px] bg-[var(--d2-lime)] px-4 text-xs font-bold text-[var(--d2-ink-on-lime)] hover:bg-[var(--d2-lime-hover)]"
                >
                  Back to Home
                </Link>
                <Link
                  href="/profile/settings"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-4 text-xs font-semibold text-[var(--d2-ink)] hover:bg-[var(--d2-muted-fill)]"
                >
                  Back to Settings
                </Link>
              </div>
            </section>
          ) : (
            <ul className="space-y-2.5">
              {items.map((item) => {
                const Icon = getCategoryIcon(item.category);
                return (
                  <li
                    key={item.id}
                    className={`flex flex-wrap items-start justify-between gap-3 rounded-[18px] border p-4 transition-colors ${
                      item.read
                        ? "border-[var(--d2-hairline)] bg-[var(--d2-card)]"
                        : "border-[var(--d2-ink)] bg-[var(--d2-pale-lime)]"
                    }`}
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3">
                      <span
                        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] ${
                          item.read
                            ? "bg-[var(--d2-muted-fill)] text-[var(--d2-ink)]"
                            : "bg-[var(--d2-lime)] text-[var(--d2-ink-on-lime)]"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-bold text-[var(--d2-ink)]">
                            {item.title}
                          </p>
                          <span className="text-[11px] tabular-nums text-[var(--d2-muted)]">
                            {formatNotificationTime(item.createdAt)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs leading-relaxed text-[var(--d2-muted)]">
                          {item.message}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 items-center gap-2">
                      {!item.read && (
                        <button
                          type="button"
                          onClick={() => setItems(markNotificationReadV2(item.id))}
                          className="inline-flex min-h-[44px] items-center rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-3 text-xs font-semibold text-[var(--d2-ink)] hover:bg-[var(--d2-muted-fill)]"
                        >
                          Mark read
                        </button>
                      )}
                      {item.href && (
                        <Link
                          href={item.href}
                          className="inline-flex min-h-[44px] items-center rounded-[10px] bg-[var(--d2-lime)] px-3 text-xs font-bold text-[var(--d2-ink-on-lime)] hover:bg-[var(--d2-lime-hover)]"
                        >
                          Open
                        </Link>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </AppShellV2>
    </OnboardingGuard>
  );
}
