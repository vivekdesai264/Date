"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  FileCheck2,
  Landmark,
  LogOut,
  Menu,
  Search,
  ShieldAlert,
  Siren,
  Tags,
  X,
} from "lucide-react";
import {
  ADMIN_ROLE_LABELS,
  canAccessAdminRoute,
  clearAdminSessionCookies,
  readAdminOperatorFromCookie,
  readAdminRoleFromCookie,
  type AdminRole,
} from "@/lib/roles";
import { resetAdminMockStore } from "@/services/admin";

const NAV_GROUPS = [
  {
    group: "Operations",
    items: [
      { href: "/admin/taxonomy", label: "Taxonomy", icon: Tags },
      { href: "/admin/finance", label: "Finance", icon: Landmark },
    ],
  },
  {
    group: "Safety & Compliance",
    items: [
      { href: "/admin/moderation", label: "Moderation", icon: ShieldAlert },
      { href: "/admin/kyc", label: "KYC Queue", icon: FileCheck2 },
      { href: "/admin/sos", label: "SOS Dispatch", icon: Siren },
    ],
  },
] as const;

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [role, setRole] = useState<AdminRole>("MODERATOR");
  const [operatorEmail, setOperatorEmail] = useState("operator@date2.app");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [headerQuery, setHeaderQuery] = useState("");

  useEffect(() => {
    setRole(readAdminRoleFromCookie());
    setOperatorEmail(readAdminOperatorFromCookie());
  }, [pathname]);

  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  const handleLogout = () => {
    clearAdminSessionCookies();
    router.replace("/admin/login");
  };

  const handleResetDemo = () => {
    resetAdminMockStore();
    window.location.reload();
  };

  const renderNav = (isCollapsed: boolean) => (
    <div className="flex flex-col h-full justify-between">
      <div>
        <div className="flex items-center justify-between px-2 py-1">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <span className="w-8 h-8 rounded-lg bg-[#165CE0] text-white font-semibold text-sm flex items-center justify-center shrink-0">
              d²
            </span>
            {!isCollapsed && (
              <span className="text-base font-medium tracking-tight text-slate-900 truncate">
                date² Console
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden lg:flex w-8 h-8 rounded-lg border border-slate-200/80 text-slate-500 hover:bg-slate-50 items-center justify-center cursor-pointer"
          >
            {isCollapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>
        </div>

        <nav className="mt-6 space-y-5">
          {NAV_GROUPS.map((section) => {
            const visibleItems = section.items.filter(({ href }) =>
              canAccessAdminRoute(role, href)
            );
            if (visibleItems.length === 0) return null;

            return (
              <div key={section.group} className="space-y-1">
                {!isCollapsed && (
                  <p className="px-3 text-xs font-medium text-slate-400">
                    {section.group}
                  </p>
                )}
                {visibleItems.map(({ href, label, icon: Icon }) => {
                  const active =
                    pathname === href || pathname.startsWith(`${href}/`);

                  return (
                    <Link
                      key={href}
                      href={href}
                      onClick={() => setMobileMenuOpen(false)}
                      title={label}
                      className={`min-h-[44px] flex items-center gap-3 px-3 rounded-xl text-sm font-medium transition-colors ${
                        active
                          ? "bg-[#EFEBF5] text-[#165CE0]"
                          : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      {!isCollapsed && <span>{label}</span>}
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 pt-4 border-t border-slate-200/80">
        <button
          type="button"
          onClick={handleResetDemo}
          className="w-full min-h-[40px] px-3 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-600 text-xs font-medium flex items-center justify-center hover:bg-slate-100 transition-colors cursor-pointer"
        >
          {isCollapsed ? "↺" : "Reset demo data"}
        </button>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full min-h-[44px] px-3 rounded-xl bg-rose-50 text-rose-700 text-sm font-medium flex items-center justify-center gap-2 hover:bg-rose-100/70 transition-colors cursor-pointer"
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!isCollapsed && <span>Log out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh bg-[#F8FAFC] text-slate-900 flex flex-col md:flex-row">
      {/* Desktop / Tablet Persistent Sidebar */}
      <aside
        className={`hidden md:flex md:shrink-0 md:flex-col md:sticky md:top-0 md:h-dvh border-r border-slate-200/80 bg-white p-4 transition-all ${
          collapsed ? "md:w-[76px]" : "md:w-[240px]"
        }`}
      >
        {renderNav(collapsed)}
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-0 z-50 bg-black/35 flex">
          <div className="w-[268px] bg-white h-full p-4 shadow-xl">
            <div className="flex justify-end mb-2">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close menu"
                className="w-10 h-10 rounded-lg bg-slate-50 text-slate-600 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {renderNav(false)}
          </div>
          <div className="flex-1" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Right Workspace Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation"
              className="md:hidden w-11 h-11 rounded-xl bg-slate-50 border border-slate-200/80 text-slate-700 flex items-center justify-center shrink-0 cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="relative flex-1 max-w-md hidden sm:block">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={headerQuery}
                onChange={(e) => setHeaderQuery(e.target.value)}
                placeholder="Search records, IDs, or hashes..."
                className="w-full min-h-[40px] pl-10 pr-4 rounded-xl bg-[#F8FAFC] border border-slate-200/80 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#165CE0]"
              />
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {canAccessAdminRoute(role, "/admin/sos") && (
              <Link
                href="/admin/sos"
                aria-label="Active safety notifications"
                className="relative w-10 h-10 rounded-xl bg-[#F8FAFC] border border-slate-200/80 text-slate-600 flex items-center justify-center hover:bg-slate-100 transition-colors"
              >
                <Bell className="w-4 h-4" />
                <span className="absolute top-2.5 right-2.5 w-2 h-2 rounded-full bg-rose-500" />
              </Link>
            )}

            {/* Read-Only Operator Pill */}
            <div className="flex items-center gap-2.5 pl-2 pr-3 py-1.5 rounded-xl bg-[#F8FAFC] border border-slate-200/80">
              <span className="w-7 h-7 rounded-full bg-[#165CE0] text-white text-xs font-medium flex items-center justify-center shrink-0">
                {ADMIN_ROLE_LABELS[role].slice(0, 2).toUpperCase()}
              </span>
              <div className="hidden sm:block leading-tight">
                <p className="text-xs font-medium text-slate-900">
                  {ADMIN_ROLE_LABELS[role]}
                </p>
                <p className="text-[11px] text-slate-500 truncate max-w-[160px]">
                  {operatorEmail}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="min-h-[40px] px-3 rounded-xl border border-slate-200/80 bg-white text-slate-700 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-slate-50 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden md:inline">Log out</span>
            </button>
          </div>
        </header>

        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
