"use client";

import React, { useEffect, useState } from "react";
import { Bell, CheckCheck, ShieldCheck, Sparkles, Trash2 } from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import {
  clearAppNotificationsV2,
  markAllNotificationsReadV2,
  readAppNotificationsV2,
  type AppNotificationV2,
} from "@/services/settings/settingsService";

export default function NotificationsPage() {
  const [items, setItems] = useState<AppNotificationV2[]>([]);

  useEffect(() => {
    setItems(readAppNotificationsV2());
  }, []);

  const unreadCount = items.filter((i) => !i.read).length;

  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="profile"
        topBarTitle="Notifications"
        eyebrow="SETTINGS"
        title="Notifications"
        subtitle="Real in-app activity updates for matches, safety, and billing."
        backHref="/profile/settings"
        headerRightSlot={
          items.length > 0 ? (
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => setItems(markAllNotificationsReadV2())}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-3 text-xs font-semibold text-[var(--d2-ink)] hover:bg-[var(--d2-muted-fill)]"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  <span>Mark all read</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setItems(clearAppNotificationsV2())}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] px-3 text-xs font-semibold text-[var(--d2-danger)] hover:bg-[var(--d2-danger-soft)]"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            </div>
          ) : undefined
        }
      >
        <div className="mx-auto max-w-2xl space-y-4">
          {items.length === 0 ? (
            <div className="space-y-3 rounded-[20px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-8 text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[var(--d2-pale-lime)] text-[var(--d2-blue)]">
                <Bell className="h-6 w-6" />
              </div>
              <h2 className="text-base font-bold text-[var(--d2-ink)]">
                You&apos;re all caught up
              </h2>
              <p className="text-xs text-[var(--d2-muted)]">
                Notifications only appear here from real in-app events such as
                matches, safety alerts, or subscription selections.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {items.map((item) => (
                <li
                  key={item.id}
                  className={`flex items-start gap-3.5 rounded-[18px] border p-4 ${
                    item.read
                      ? "border-[var(--d2-hairline)] bg-[var(--d2-card)]"
                      : "border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)]"
                  }`}
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--d2-card)] text-[var(--d2-blue)]">
                    {item.category === "safety" ? (
                      <ShieldCheck className="h-5 w-5" />
                    ) : (
                      <Sparkles className="h-5 w-5" />
                    )}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-bold text-[var(--d2-ink)]">
                        {item.title}
                      </p>
                      <span className="text-[11px] text-[var(--d2-muted)]">
                        {new Date(item.createdAt).toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[var(--d2-muted)]">
                      {item.subtitle}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </AppShellV2>
    </OnboardingGuard>
  );
}
