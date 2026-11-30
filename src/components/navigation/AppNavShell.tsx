"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarHeart,
  CreditCard,
  Gamepad2,
  Heart,
  Home,
  Lock,
  MessageCircle,
  PlaySquare,
  ScanFace,
  User,
  Users,
} from "lucide-react";
import { Date2Logo } from "@/components/auth/Date2Logo";

interface AppNavShellProps {
  children: React.ReactNode;
  unreadChatsCount?: number;
  receivedLikesCount?: number;
}

const DESKTOP_NAV = [
  { href: "/home", label: "Feed", icon: Home },
  { href: "/likes", label: "Stream / Game", icon: Gamepad2 },
  { href: "/explore", label: "Match", icon: Heart },
  { href: "/chats", label: "Chat", icon: MessageCircle },
  { href: "/home?tab=companions", label: "Companions", icon: Users },
  { href: "/home?tab=planner", label: "AI Date Planner", icon: CalendarHeart },
  { href: "/home?tab=billing", label: "Plans", icon: CreditCard },
  { href: "/profile/settings", label: "Privacy Shield", icon: Lock },
  { href: "/profile", label: "Profile", icon: User },
] as const;

export function AppNavShell({
  children,
  unreadChatsCount = 1,
  receivedLikesCount = 2,
}: AppNavShellProps) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href.includes("?")) return false;
    if (href === "/profile") {
      return pathname === "/profile" || pathname === "/profile/preferences";
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  return (
    <div className="min-h-dvh overflow-x-clip bg-[#FCFAF7] text-[#1C2134] flex flex-col">
      {/* Pinned Desktop & Tablet Left Rail */}
      <aside
        aria-label="Primary navigation"
        className="hidden md:flex md:fixed md:inset-y-0 md:left-0 md:z-30 md:w-20 md:overflow-y-auto lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 lg:overflow-y-auto flex-col justify-between border-r border-[#E2E5EF] bg-white/95 py-5 px-3 backdrop-blur"
      >
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex w-full shrink-0 items-center justify-center lg:justify-start">
            <Link
              href="/home"
              className="inline-flex items-center rounded-xl px-1 py-1 lg:px-2 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#D6EEF8]"
            >
              <Date2Logo height={34} variant="gallery" />
            </Link>
          </div>

          <nav className="my-4 flex w-full flex-1 min-h-0 flex-col items-center gap-1.5 overflow-y-auto py-1">
            {DESKTOP_NAV.map(({ href, label, icon: Icon }) => {
              const active = isActive(href);
              const badge =
                href === "/chats" && unreadChatsCount > 0
                  ? unreadChatsCount
                  : href === "/likes" && receivedLikesCount > 0
                    ? receivedLikesCount
                    : 0;

              return (
                <Link
                  key={href}
                  href={href}
                  aria-label={label}
                  title={label}
                  className={`relative flex h-11 w-11 items-center justify-center rounded-xl text-sm font-semibold transition-colors lg:h-11 lg:w-full lg:justify-between lg:px-3.5 ${
                    active
                      ? "bg-[#1C2134] text-white shadow-sm"
                      : "text-[#545A67] hover:bg-[#E8F4F8] hover:text-[#1C2134]"
                  }`}
                >
                  <span className="inline-flex min-w-0 items-center justify-center gap-3 lg:justify-start">
                    <Icon className="h-5 w-5 shrink-0" />
                    <span className="hidden truncate lg:inline">{label}</span>
                  </span>
                  {badge > 0 && (
                    <span
                      className={`hidden h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold lg:inline-flex ${
                        active
                          ? "bg-[#2ED8C8] text-[#0E1018]"
                          : "bg-[#1C2134] text-white"
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="w-full flex-1 min-w-0 pb-24 md:pb-8 md:pl-20 lg:pl-64">
        {children}
      </main>

      {/* Mobile Floating Bottom Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-3 inset-x-3 z-40 rounded-[24px] border border-[#E5E0E5] bg-white/95 backdrop-blur-md px-2 py-1.5 shadow-lg"
      >
        <div className="max-w-md mx-auto grid grid-cols-5 items-center gap-1">
          <Link
            href="/home"
            className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-[14px] text-[11px] font-semibold ${
              isActive("/home") ? "text-[#F43F5E]" : "text-[#6E6570]"
            }`}
          >
            <Home className="w-5 h-5" />
            <span>Feed</span>
          </Link>

          <Link
            href="/likes"
            className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-[14px] text-[11px] font-semibold ${
              isActive("/likes") ? "text-[#F43F5E]" : "text-[#6E6570]"
            }`}
          >
            <PlaySquare className="w-5 h-5" />
            <span>Stream</span>
          </Link>

          <Link
            href="/explore"
            aria-label="Quick Match"
            className="mx-auto -mt-5 w-14 h-14 rounded-full bg-[#F43F5E] text-white flex items-center justify-center shadow-md ring-4 ring-[#FCFAF7]"
          >
            <ScanFace className="w-6 h-6" />
          </Link>

          <Link
            href="/chats"
            className={`relative min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-[14px] text-[11px] font-semibold ${
              isActive("/chats") || isActive("/explore")
                ? "text-[#F43F5E]"
                : "text-[#6E6570]"
            }`}
          >
            <span className="relative">
              <MessageCircle className="w-5 h-5" />
              {unreadChatsCount > 0 && (
                <span className="absolute -top-1.5 -right-2 min-w-[16px] h-[16px] px-1 rounded-full bg-[#F43F5E] text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadChatsCount}
                </span>
              )}
            </span>
            <span>Chat</span>
          </Link>

          <Link
            href="/profile"
            className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 rounded-[14px] text-[11px] font-semibold ${
              isActive("/profile") ? "text-[#F43F5E]" : "text-[#6E6570]"
            }`}
          >
            <User className="w-5 h-5" />
            <span>Profile</span>
          </Link>
        </div>
      </nav>
    </div>
  );
}
