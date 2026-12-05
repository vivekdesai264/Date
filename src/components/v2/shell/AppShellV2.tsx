"use client";

import React from "react";
import Link from "next/link";
import { CreditCard } from "lucide-react";
import { ClientRouteGuard } from "@/components/v2/guards/ClientRouteGuard";
import { useBillingStatus } from "@/components/v2/SubscriptionLinkPill";
import { Logo } from "@/components/v2/ui/Logo";

export type V2Tab = "home" | "explore" | "likes" | "chats" | "profile";

interface AppShellV2Props {
  activeTab: V2Tab;
  wide?: boolean;
  children: React.ReactNode;
}

const NAV_ITEMS: { id: V2Tab; label: string; href: string }[] = [
  { id: "home", label: "Home", href: "/home" },
  { id: "explore", label: "Explore", href: "/explore" },
  { id: "likes", label: "Likes", href: "/likes" },
  { id: "chats", label: "Chats", href: "/chats" },
  { id: "profile", label: "Profile", href: "/profile" },
];

/**
 * Responsive V2 App Shell:
 * - Mobile (<600px): full width, 24px side margins, 64px bottom nav bar
 * - Tablet (600–1023px): centered column max 560px, 64px bottom nav bar
 * - Desktop (>=1024px): fixed left sidebar nav, centered content column max 640px
 */
export function AppShellV2({
  activeTab,
  wide = false,
  children,
}: AppShellV2Props) {
  const { summaryLabel } = useBillingStatus();
  return (
    <ClientRouteGuard requirement="app">
      <div
        style={{
          backgroundColor: "var(--paper)",
          color: "var(--ink)",
          fontFamily: "var(--font-v2)",
        }}
        className="v2-shell-min-h flex w-full flex-col overflow-x-hidden lg:flex-row"
      >
        {/* Desktop Left Sidebar (>=1024px) */}
        <aside
          aria-label="Primary navigation"
          style={{
            backgroundColor: "var(--paper)",
            borderColor: "var(--sky-border)",
          }}
          className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-60 lg:flex-col lg:justify-between lg:border-r lg:px-6 lg:py-8"
        >
          <div className="space-y-8">
            <Link
              href="/home"
              className="inline-flex min-h-[48px] items-center focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sky-border)]"
            >
              <Logo height={24} />
            </Link>

            <nav className="flex flex-col space-y-1">
              {NAV_ITEMS.map((item) => {
                const isActive = item.id === activeTab;
                return (
                  <Link
                    key={item.id}
                    href={item.href}
                    style={{
                      minHeight: "var(--touch-min)",
                      backgroundColor: isActive ? "var(--mist)" : "transparent",
                      color: isActive ? "var(--accent-purple)" : "var(--slate)",
                      borderRadius: "var(--radius-control)",
                    }}
                    className={`flex items-center px-4 text-[0.9375rem] leading-[1.25rem] transition-colors hover:bg-[var(--mist)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sky-border)] ${isActive ? "font-semibold" : "font-normal"
                      }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          <Link
            href="/plans"
            style={{
              minHeight: "var(--touch-min)",
              backgroundColor: "var(--mist)",
              borderColor: "var(--sky-border)",
              color: "var(--ink)",
              borderRadius: "var(--radius-control)",
            }}
            className="flex items-center gap-2.5 border px-3.5 py-2 text-[0.8125rem] font-semibold transition-colors hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sky-border)]"
          >
            <CreditCard className="h-4 w-4 shrink-0" />
            <div className="min-w-0">
              <p className="truncate">Subscription &amp; Billing</p>
              <p
                className="truncate text-[0.75rem] font-normal"
                style={{ color: "var(--slate)" }}
              >
                {summaryLabel}
              </p>
            </div>
          </Link>
        </aside>

        {/* Main Content Area
          Mobile/tablet: 24px side padding (safe-area aware), bottom clearance for fixed bottom nav.
          Desktop (lg+): left offset matches sidebar width (240px = w-60), no bottom nav clearance. */}
        <main className="flex flex-1 flex-col items-center px-6 pt-[max(24px,env(safe-area-inset-top,0px))] pb-[calc(var(--h-nav-mobile)+24px+env(safe-area-inset-bottom,0px))] lg:pl-[calc(240px+1.5rem)] lg:pr-6 lg:pt-10 lg:pb-10">
          <div
            className={`flex w-full flex-1 flex-col justify-between ${wide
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
            backgroundColor: "var(--paper)",
            borderColor: "var(--sky-border)",
            paddingBottom: "env(safe-area-inset-bottom, 0px)",
          }}
          className="fixed inset-x-0 bottom-0 z-30 flex shrink-0 items-center justify-around border-t px-2 lg:hidden"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = item.id === activeTab;
            return (
              <Link
                key={item.id}
                href={item.href}
                style={{
                  minWidth: "var(--touch-min)",
                  minHeight: "var(--touch-min)",
                  color: isActive ? "var(--accent-purple)" : "var(--slate)",
                }}
                className={`inline-flex items-center justify-center px-2 text-[0.875rem] leading-[1.25rem] transition-colors hover:text-[var(--ink)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sky-border)] ${isActive ? "font-semibold" : "font-normal"
                  }`}
              >
                {item.label}
              </Link>
            );
          })}
          <Link
            href="/plans"
            style={{
              minWidth: "var(--touch-min)",
              minHeight: "var(--touch-min)",
              color: "var(--ink)",
            }}
            className="inline-flex items-center justify-center gap-1 px-2 text-[0.875rem] font-semibold leading-[1.25rem] transition-colors hover:opacity-80 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sky-border)]"
          >
            <CreditCard className="h-3.5 w-3.5" />
            <span>Plans</span>
          </Link>
        </nav>
      </div>
    </ClientRouteGuard>
  );
}
