"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Coffee,
  QrCode,
  FileText,
  User as UserIcon,
  CheckCircle2,
  Home,
  LogOut,
  ExternalLink,
} from "lucide-react";
import { useAuth } from "@/lib/auth/AuthContext";
import type { PartnerUser } from "@/lib/types";

export default function PartnerLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, role, logout } = useAuth();
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const venueUser = user as PartnerUser | null;
  const venueName = venueUser?.venue_name || "The Humming Tree Cafe";

  const navItems = [
    { label: "Home", href: "/partner", icon: <Home className="h-5 w-5" /> },
    { label: "Validate", href: "/partner/validator", icon: <QrCode className="h-5 w-5" />, highlight: true },
    { label: "Statements", href: "/partner/statements", icon: <FileText className="h-5 w-5" /> },
    { label: "Profile", href: "/partner/profile", icon: <UserIcon className="h-5 w-5" /> },
  ];

  const isAuthRoute =
    pathname === "/partner/login" || pathname?.startsWith("/partner/login/");

  if (isAuthRoute) {
    return <>{children}</>;
  }

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 dark:bg-slate-950 font-sans">
      {/* ── Top Header ──────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 flex h-16 items-center justify-between border-b border-slate-200 bg-white/95 px-4 backdrop-blur shadow-sm dark:border-slate-800 dark:bg-slate-900/95 sm:px-6">
        <div className="flex items-center gap-3">
          <Link href="/partner" className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-600 text-white shadow-sm">
              <Coffee className="h-5 w-5" />
            </div>
            <div>
              <span className="text-sm font-bold tracking-tight text-slate-900 dark:text-white block truncate max-w-[180px] sm:max-w-none">
                {venueName}
              </span>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="text-[10px] font-semibold text-slate-500">B2B Partner</span>
                <span className="inline-flex items-center gap-0.5 rounded bg-purple-100 px-1.5 py-0.2 text-[9px] font-bold text-purple-800 dark:bg-purple-950 dark:text-purple-300">
                  <CheckCircle2 className="h-2.5 w-2.5" />
                  Verified Queer-Friendly
                </span>
              </div>
            </div>
          </Link>
        </div>

        {/* Desktop Navigation Links */}
        <nav className="hidden sm:flex items-center gap-4 text-xs font-semibold">
          <Link
            href="/partner"
            className={pathname === "/partner" ? "text-purple-600 dark:text-purple-400" : "text-slate-600 hover:text-slate-900 dark:text-slate-400"}
          >
            Dashboard
          </Link>
          <Link
            href="/partner/statements"
            className={pathname === "/partner/statements" ? "text-purple-600 dark:text-purple-400" : "text-slate-600 hover:text-slate-900 dark:text-slate-400"}
          >
            Statements
          </Link>
          <Link
            href="/partner/staff"
            className={pathname === "/partner/staff" ? "text-purple-600 dark:text-purple-400" : "text-slate-600 hover:text-slate-900 dark:text-slate-400"}
          >
            Staff
          </Link>
          <Link
            href="/partner/profile"
            className={pathname === "/partner/profile" ? "text-purple-600 dark:text-purple-400" : "text-slate-600 hover:text-slate-900 dark:text-slate-400"}
          >
            Venue Profile
          </Link>
        </nav>

        {/* Right Header Actions */}
        <div className="flex items-center gap-3">
          <Link
            href="/partner/validator"
            className="inline-flex items-center gap-1.5 rounded-lg bg-purple-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-purple-700"
          >
            <QrCode className="h-4 w-4" />
            <span className="hidden sm:inline">Validate Voucher</span>
          </Link>

          {/* User Popover / Logout */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setUserMenuOpen(!userMenuOpen)}
              className="flex items-center gap-1.5 rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300"
            >
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-purple-100 text-purple-700 font-bold text-xs">
                {user?.name ? user.name[0] : "V"}
              </div>
            </button>

            {userMenuOpen && (
              <div className="absolute right-0 mt-2 w-56 rounded-xl border border-slate-200 bg-white p-2 shadow-xl dark:border-slate-800 dark:bg-slate-900 z-50">
                <div className="border-b border-slate-100 p-2 dark:border-slate-800 text-xs">
                  <p className="font-bold text-slate-900 dark:text-white">{user?.name || "Venue Staff"}</p>
                  <p className="text-[10px] text-slate-500">{role || "VENUE_OWNER"}</p>
                </div>
                <div className="py-1 text-xs">
                  <Link
                    href="/"
                    className="flex w-full items-center justify-between rounded-lg px-2 py-1.5 text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <span>Admin Ops Console</span>
                    <ExternalLink className="h-3 w-3 text-slate-400" />
                  </Link>
                </div>
                <div className="border-t border-slate-100 pt-1 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => {
                      setUserMenuOpen(false);
                      logout().then(() => router.push("/partner/login"));
                    }}
                    className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    <span>Sign Out</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ── Main Content Area ────────────────────────────────────────── */}
      <main className="flex-1 p-4 pb-24 sm:p-6 sm:pb-8 max-w-5xl mx-auto w-full">
        {children}
      </main>

      {/* ── Mobile Bottom Navigation Bar (Front-of-House Staff) ──────── */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 flex h-16 items-center justify-around border-t border-slate-200 bg-white/95 backdrop-blur px-2 dark:border-slate-800 dark:bg-slate-900/95 sm:hidden">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex flex-col items-center gap-1 p-2 text-xs font-medium transition-colors ${
                item.highlight
                  ? "text-purple-600 font-bold"
                  : isActive
                  ? "text-purple-600 font-bold dark:text-purple-400"
                  : "text-slate-500 hover:text-slate-800 dark:text-slate-400"
              }`}
            >
              {item.icon}
              <span className="text-[10px]">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
