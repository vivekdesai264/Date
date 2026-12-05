"use client";

import React from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { AppShellV2 } from "@/components/v2/shell/AppShellV2";
import { Header } from "@/components/v2/ui/Header";
import { useV2State } from "@/hooks/useV2State";

export function HomeV2Screen() {
  const { state } = useV2State();

  const unreadThread = state.threads.find((t) => t.unreadCount > 0 && !t.expired);
  const chatSubtitle = unreadThread
    ? `You have a new message from ${unreadThread.name}.`
    : "Pick up a conversation with your matches.";

  const rows = [
    {
      id: "match",
      title: "Match",
      subtitle: "Browse profiles with shared interests.",
      href: "/explore",
      highlighted: true,
    },
    {
      id: "chat",
      title: "Chat",
      subtitle: chatSubtitle,
      href: "/chats",
      highlighted: false,
    },
    {
      id: "game",
      title: "Game",
      subtitle: "Play a quick icebreaker with a match.",
      href: "/games",
      highlighted: false,
    },
  ];

  return (
    <AppShellV2 activeTab="home">
      <div className="flex flex-1 flex-col gap-[24px]">
        <Header
          hideBackSlot
          accentBar
          eyebrow="HOME"
          title="Find your next plan"
          subtitle="Meet someone, pick up a chat or play a game."
        />

        <div className="space-y-[12px]">
          {rows.map((row) => (
            <Link
              key={row.id}
              href={row.href}
              style={{
                backgroundColor: row.highlighted ? "var(--mist)" : "var(--white)",
                border: "1px solid var(--sky-border)",
                borderRadius: "var(--radius-card)",
                minHeight: "var(--touch-min)",
                color: "var(--ink)",
              }}
              className="box-border flex w-full items-center justify-between gap-[16px] p-[16px] text-left transition-colors hover:bg-[var(--mist)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] focus-visible:ring-offset-2"
            >
              <div className="min-w-0 space-y-[2px]">
                <p className="text-[1rem] font-semibold leading-[1.5rem]">
                  {row.title}
                </p>
                <p
                  className="text-[0.875rem] font-normal leading-[1.25rem]"
                  style={{ color: "var(--slate)" }}
                >
                  {row.subtitle}
                </p>
              </div>
              <ChevronRight
                className="h-4 w-4 shrink-0"
                style={{ color: "var(--ink)" }}
              />
            </Link>
          ))}
        </div>
      </div>
    </AppShellV2>
  );
}
