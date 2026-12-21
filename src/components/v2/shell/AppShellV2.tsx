"use client";

import React from "react";
import Link from "next/link";
import { Compass, CreditCard, Heart, Home, MessageCircle, User } from "lucide-react";
import { ClientRouteGuard } from "@/components/v2/guards/ClientRouteGuard";
import { useBillingStatus } from "@/components/v2/SubscriptionLinkPill";
import { Logo } from "@/components/v2/ui/Logo";

export type V2Tab = "home" | "explore" | "likes" | "chats" | "profile";

interface AppShellV2Props {
  activeTab: V2Tab;
  wide?: boolean;
  children: React.ReactNode;
}

const NAV_ITEMS: {
  id: V2Tab;
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "home", label: "Home", href: "/home", icon: Home },
  { id: "explore", label: "Explore", href: "/explore", icon: Compass },
  { id: "likes", label: "Likes", href: "/likes", icon: Heart },
  { id: "chats", label: "Chats", href: "/chats", icon: MessageCircle },
  { id: "profile", label: "Profile", href: "/profile", icon: User },
];

export function AppShellV2({
  activeTab,
  wide = false,
  children,
}: AppShellV2Props) {
  const { summaryLabel } = useBillingStatus();
  return (
    <ClientRouteGuard requirement="app">
      <div
        data-client-theme=""
        className="v2-shell-min-h flex w-full flex-col overflow-x-hidden bg-[var(--white)] text-[var(--ink)] lg:flex-row"
      >
        {/* Desktop Left Sidebar (>=1024px) */}
        <aside
          aria-label="Primary navigation"
          className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-[240px] lg:flex-col lg:justify-between lg:border-r lg:border-[var(--line)] lg:bg-[var(--white)] lg:px-4 lg:py-6"
        >
          <div className="space-y-6">
            <Link
              href="/home"
              className="inline-flex min-h-[48px] items-center rounded-[12px] px-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]"
            >
              <Logo height={24} />
            </Link>

            <nav className="flex flex-col space-y-1">
              {NAV_ITEMS.map((item) => {
                const isActive = item.id === activeTab;
                const Icon = item.icon;
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    className={`flex min-h-[48px] items-center gap-3 rounded-full px-4 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] ${
                      isActive
                        ? "bg-[var(--lime)] font-bold text-[var(--ink)]"
                        : "font-semibold text-[var(--muted)] hover:bg-[var(--sage)] hover:text-[var(--ink)]"
                    }`}
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </div>

          <Link
            href="/plans"
            className="flex min-h-[48px] items-center gap-2.5 rounded-[12px] border border-[var(--line)] bg-[var(--sage)] px-3.5 py-2 text-[13px] font-semibold text-[var(--ink)] transition-colors hover:bg-[var(--lime-soft)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)]"
          >
            <CreditCard className="h-4 w-4 shrink-0" />
            <div className="min-w-0">
              <p className="truncate">Subscription &amp; Billing</p>
              <p className="truncate text-xs font-normal text-[var(--muted)]">
                {summaryLabel}
              </p>
            </div>
          </Link>
        </aside>

        {/* Main Content Area */}
        <main className="flex flex-1 flex-col items-center px-5 pt-[max(20px,env(safe-area-inset-top,0px))] pb-[calc(var(--h-nav-mobile)+24px+env(safe-area-inset-bottom,0px))] lg:pl-[calc(240px+1.5rem)] lg:pr-6 lg:pt-8 lg:pb-8">
          <div
            className={`flex w-full flex-1 flex-col justify-between ${
              wide
                ? "max-w-[560px] lg:max-w-[960px]"
                : "max-w-[560px] lg:max-w-[640px]"
            }`}
          >
            {children}
          </div>
        </main>

        {/* Mobile & Tablet Bottom Navigation (<1024px) */}
        <nav
          aria-label="Bottom navigation"
          style={{
            minHeight: "var(--h-nav-mobile)",
            paddingBottom: "env(safe-area-inset-bottom, 0px)",
          }}
          className="fixed inset-x-0 bottom-0 z-30 flex shrink-0 items-center justify-around border-t border-[var(--line)] bg-[var(--white)] px-2 pt-1.5 lg:hidden"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = item.id === activeTab;
            const Icon = item.icon;
            return (
              <Link
                key={item.id}
                href={item.href}
                className={`flex min-h-[48px] min-w-[56px] flex-col items-center justify-center gap-0.5 rounded-[12px] px-2 py-1 text-[11px] transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] ${
                  isActive
                    ? "font-bold text-[var(--ink)]"
                    : "font-semibold text-[var(--muted)] hover:text-[var(--ink)]"
                }`}
              >
                <span
                  className={`inline-flex items-center justify-center rounded-full px-3 py-0.5 transition-colors ${
                    isActive ? "bg-[var(--lime)] text-[var(--ink)]" : ""
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>
      </div>
    </ClientRouteGuard>
  );
}
