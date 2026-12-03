"use client";

import React, { useMemo, useState } from "react";
import type { ChatConversation } from "@/services/chat/types";

interface FloatingMessagesWidgetProps {
  conversations: ChatConversation[];
  isDark?: boolean;
  onOpenConversation: (conversationId: string) => void;
  onOpenFullChat: () => void;
  onGoToMatch: () => void;
}

function formatRelativeTime(isoString?: string): string {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";

  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  if (diffMin < 1) return "now";
  if (diffMin < 60) return `${diffMin}m`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d`;
  return date.toLocaleDateString([], { month: "short", day: "numeric" });
}

export function FloatingMessagesWidget({
  conversations,
  isDark = false,
  onOpenConversation,
  onOpenFullChat,
  onGoToMatch,
}: FloatingMessagesWidgetProps) {
  const [isOpen, setIsOpen] = useState(false);

  const previewContacts = useMemo(
    () => conversations.slice(0, 3),
    [conversations]
  );

  const totalUnread = useMemo(
    () => conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0),
    [conversations]
  );

  if (!isOpen) {
    return (
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        aria-label="Open Chat"
        aria-expanded={false}
        className={`fixed bottom-4 right-4 z-40 hidden lg:flex items-center gap-3 rounded-full border px-4 py-2.5 shadow-lg transition ${
          isDark
            ? "border-white/15 bg-[var(--ink)] text-white hover:bg-[var(--ink-hover)]"
            : "border-[var(--line)] bg-white text-[var(--ink)] hover:bg-[var(--sage)]"
        }`}
      >
        <span className="inline-flex items-center gap-2">
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="h-4 w-4 shrink-0"
          >
            <path d="m22 2-7 20-4-9-9-4Z" />
            <path d="M22 2 11 13" />
          </svg>
          <span className="text-sm font-semibold">Chat</span>
          {totalUnread > 0 && (
            <span
              className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${
                isDark
                  ? "bg-white text-black"
                  : "bg-[var(--ink)] text-white"
              }`}
            >
              {totalUnread}
            </span>
          )}
        </span>

        {previewContacts.length > 0 && (
          <span className="flex items-center -space-x-2">
            {previewContacts.map((conv) => {
              const initial = conv.participant.name?.[0]?.toUpperCase() ?? "D";
              return conv.participant.photoUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  key={conv.id}
                  src={conv.participant.photoUrl}
                  alt={conv.participant.name}
                  className={`h-6 w-6 rounded-full object-cover ring-2 ${
                    isDark ? "ring-[var(--ink)]" : "ring-white"
                  }`}
                />
              ) : (
                <span
                  key={conv.id}
                  className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold ring-2 ${
                    isDark
                      ? "bg-[var(--ink-hover)] text-white ring-[var(--ink)]"
                      : "bg-[var(--lime-soft)] text-[var(--ink)] ring-white"
                  }`}
                >
                  {initial}
                </span>
              );
            })}
          </span>
        )}
      </button>
    );
  }

  return (
    <section
      aria-label="Chat"
      className={`fixed bottom-4 right-4 z-50 hidden lg:flex max-h-[430px] w-[350px] flex-col overflow-hidden rounded-2xl border shadow-2xl ${
        isDark
          ? "border-white/15 bg-[var(--ink)] text-white"
          : "border-[var(--line)] bg-white text-[var(--ink)]"
      }`}
    >
      {/* Header Row */}
      <div
        className={`flex items-center justify-between border-b px-4 py-3 ${
          isDark ? "border-white/15" : "border-[var(--line)]"
        }`}
      >
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-bold">Chat</h2>
          {totalUnread > 0 && (
            <span
              className={`inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-bold ${
                isDark ? "bg-white text-black" : "bg-[var(--ink)] text-white"
              }`}
            >
              {totalUnread}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              onOpenFullChat();
            }}
            aria-label="Open full Chat"
            title="Open full Chat"
            className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
              isDark
                ? "text-white/80 hover:bg-white/10 hover:text-white"
                : "text-[var(--muted)] hover:bg-[var(--sage)] hover:text-[var(--ink)]"
            }`}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
            >
              <path d="M15 3h6v6" />
              <path d="M9 21H3v-6" />
              <path d="M21 3l-7 7" />
              <path d="M3 21l7-7" />
            </svg>
          </button>

          <button
            type="button"
            onClick={() => setIsOpen(false)}
            aria-label="Close Chat"
            title="Close"
            className={`inline-flex h-8 w-8 items-center justify-center rounded-full transition-colors ${
              isDark
                ? "text-white/80 hover:bg-white/10 hover:text-white"
                : "text-[var(--muted)] hover:bg-[var(--sage)] hover:text-[var(--ink)]"
            }`}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-4 w-4"
            >
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
      </div>

      {/* Conversation List or Empty State */}
      {conversations.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 px-6 py-10 text-center">
          <p className="text-sm font-medium opacity-75">No messages yet</p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onGoToMatch();
              }}
              className={`rounded-xl px-4 py-2 text-xs font-semibold transition-colors ${
                isDark
                  ? "bg-white text-black hover:bg-white/90"
                  : "bg-[var(--ink)] text-white hover:bg-[var(--ink)]"
              }`}
            >
              Discover Matches
            </button>
            <button
              type="button"
              onClick={() => {
                setIsOpen(false);
                onOpenFullChat();
              }}
              className={`rounded-xl border px-4 py-2 text-xs font-semibold transition-colors ${
                isDark
                  ? "border-white/15 bg-[var(--ink-hover)] text-white hover:bg-white/10"
                  : "border-[var(--line)] bg-[var(--sage)] text-[var(--ink)] hover:bg-[var(--line)]"
              }`}
            >
              Open Chat
            </button>
          </div>
        </div>
      ) : (
        <div
          className={`flex-1 overflow-y-auto divide-y ${
            isDark ? "divide-white/10" : "divide-[var(--line)]"
          }`}
        >
          {conversations.map((conv) => {
            const initial = conv.participant.name?.[0]?.toUpperCase() ?? "D";
            const relTime = formatRelativeTime(conv.lastMessageAt);
            const snippet = conv.lastMessage || "Say hello";
            const hasUnread = (conv.unreadCount || 0) > 0;

            return (
              <button
                key={conv.id}
                type="button"
                onClick={() => {
                  setIsOpen(false);
                  onOpenConversation(conv.id);
                }}
                className={`flex w-full items-center gap-3 px-4 py-3 text-left transition-colors ${
                  isDark ? "hover:bg-white/5" : "hover:bg-[var(--sage)]"
                }`}
              >
                {conv.participant.photoUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={conv.participant.photoUrl}
                    alt={conv.participant.name}
                    className="h-10 w-10 shrink-0 rounded-full object-cover"
                  />
                ) : (
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
                      isDark
                        ? "bg-[var(--ink-hover)] text-white"
                        : "bg-[var(--lime-soft)] text-[var(--ink)]"
                    }`}
                  >
                    {initial}
                  </span>
                )}

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p
                      className={`truncate text-sm ${
                        hasUnread ? "font-bold" : "font-semibold"
                      }`}
                    >
                      {conv.participant.name}
                    </p>
                  </div>
                  <p className="mt-0.5 truncate text-xs opacity-70">
                    {snippet}
                    {relTime ? ` · ${relTime}` : ""}
                  </p>
                </div>

                {hasUnread && (
                  <span
                    aria-label={`${conv.unreadCount} unread messages`}
                    className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                      isDark ? "bg-white" : "bg-[var(--ink)]"
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
}
