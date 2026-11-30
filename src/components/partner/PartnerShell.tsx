"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  Coffee,
  LogOut,
  Menu,
  QrCode,
  Receipt,
  Search,
  Store,
  X,
} from "lucide-react";
import {
  PARTNER_ROLE_LABELS,
  canAccessPartnerRoute,
  clearPartnerSessionCookies,
  readPartnerRoleFromCookie,
  type PartnerRole,
} from "@/lib/roles";
import {
  DEFAULT_PARTNER_PROFILE,
  readPartnerVenueProfile,
} from "@/services/partner";

const PARTNER_NAV = [
  { href: "/partner/validator", label: "Voucher Validator", icon: QrCode },
  { href: "/partner/statements", label: "Commission Ledger", icon: Receipt },
  { href: "/partner/onboarding", label: "Venue Profile", icon: Store },
] as const;

export function PartnerShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [venueName, setVenueName] = useState(DEFAULT_PARTNER_PROFILE.venueName);
  const [role, setRole] = useState<PartnerRole>("PARTNER_STAFF");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setVenueName(readPartnerVenueProfile().venueName);
    setRole(readPartnerRoleFromCookie());
  }, [pathname]);

  if (pathname === "/partner/login") {
    return <>{children}</>;
  }

  const handleSignOut = () => {
    clearPartnerSessionCookies();
    router.replace("/partner/login");
  };

  const visibleNav = PARTNER_NAV.filter(({ href }) =>
    canAccessPartnerRoute(role, href)
  );

  const navContent = (
    <div className="flex flex-col h-full justify-between">
      <div>
        <div className="px-2 py-1 flex items-center gap-2.5">
          <span className="w-8 h-8 rounded-lg bg-[#165CE0] text-white flex items-center justify-center shrink-0">
            <Coffee className="w-4 h-4" />
          </span>
          <span className="text-base font-medium tracking-tight text-slate-900">
            date² Partner
          </span>
        </div>

        <nav className="mt-6 space-y-1">
          <p className="px-3 text-xs font-medium text-slate-400">
            {PARTNER_ROLE_LABELS[role]}
          </p>
          {visibleNav.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                onClick={() => setMobileMenuOpen(false)}
                className={`min-h-[44px] flex items-center gap-3 px-3 rounded-xl text-sm font-medium transition-colors ${active
                  ? "bg-[#EFEBF5] text-[#165CE0]"
                  : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                  }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{label}</span>
              </Link>
            );
          })}
        </nav>
      </div>

      <button
        type="button"
        onClick={handleSignOut}
        className="min-h-[44px] px-4 rounded-xl bg-rose-50 text-rose-700 text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-rose-100/70 transition-colors cursor-pointer"
      >
        <LogOut className="w-4 h-4" />
        Log out
      </button>
    </div>
  );

  return (
    <div className="min-h-dvh bg-[#F8FAFC] text-slate-900 flex flex-col md:flex-row">
      {/* Desktop / Tablet Sidebar */}
      <aside className="hidden md:flex md:w-[240px] md:shrink-0 md:flex-col md:sticky md:top-0 md:h-dvh border-r border-slate-200/80 bg-white p-4">
        {navContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 bg-black/35 flex">
          <div className="w-[268px] bg-white h-full p-4 shadow-xl">
            <div className="flex justify-end mb-2">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close partner menu"
                className="w-10 h-10 rounded-lg bg-slate-50 text-slate-600 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {navContent}
          </div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Right Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open partner navigation"
              className="md:hidden w-11 h-11 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-700 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="relative flex-1 max-w-sm hidden sm:block">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                placeholder="Search bookings or codes..."
                className="w-full min-h-[40px] pl-10 pr-4 rounded-xl bg-[#F8FAFC] border border-slate-200/80 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#165CE0]"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span className="w-10 h-10 rounded-xl bg-[#F8FAFC] border border-slate-200/80 text-slate-600 flex items-center justify-center">
              <Bell className="w-4 h-4" />
            </span>

            <div className="flex items-center gap-2.5 pl-2.5 pr-3 py-1.5 rounded-xl bg-[#F8FAFC] border border-slate-200/80 max-w-[230px]">
              <span className="w-7 h-7 rounded-full bg-emerald-50 text-emerald-700 text-[11px] font-medium flex items-center justify-center shrink-0">
                {role === "PARTNER_OWNER" ? "OWN" : "FOH"}
              </span>
              <div className="hidden sm:block leading-tight min-w-0">
                <p className="text-xs font-medium text-slate-900 truncate">
                  {PARTNER_ROLE_LABELS[role]}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {venueName}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSignOut}
              className="min-h-[40px] px-3 rounded-xl border border-slate-200/80 bg-white text-slate-700 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-slate-50 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Log out</span>
            </button>
          </div>
        </header>

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 pb-24 md:pb-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Nav */}
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-slate-200/80 bg-white px-2 py-1.5">
        <div
          className={`max-w-md mx-auto grid gap-1 ${visibleNav.length === 1 ? "grid-cols-1" : "grid-cols-3"
            }`}
        >
          {visibleNav.map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-xl text-[11px] font-medium ${active ? "text-[#165CE0]" : "text-slate-500"
                  }`}
              >
                <Icon className="w-5 h-5" />
                <span className="truncate max-w-[110px]">
                  {label.split(" ")[0]}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
