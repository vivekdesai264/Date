"use client";

import React, { useState } from "react";
import { BadgeCheck, Search } from "lucide-react";
import type { ChatThread } from "@/lib/app/coreAppData";

interface ConversationsListProps {
  threads: ChatThread[];
  activeThreadId: string | null;
  onSelectThread: (threadId: string) => void;
}

export function ConversationsList({
  threads,
  activeThreadId,
  onSelectThread,
}: ConversationsListProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const newConnections = threads.filter((t) => t.isNewConnection);

  const filteredThreads = threads.filter((t) => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return true;
    const lastMsg = t.messages[t.messages.length - 1]?.text ?? "";
    return (
      t.name.toLowerCase().includes(q) || lastMsg.toLowerCase().includes(q)
    );
  });

  return (
    <div className="flex h-full flex-col space-y-5 font-sans">
      {/* Search Bar */}
      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E6570]" />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search matched connections..."
          className="h-12 w-full rounded-full border border-[#E5E0E5] bg-white pl-11 pr-4 text-[14px] text-[#2A2230] placeholder:text-[#6E6570] focus:border-[#1A5FD9] focus:outline-none"
        />
      </div>

      {/* New Matches Rail */}
      {newConnections.length > 0 && (
        <div>
          <div className="mb-3 flex items-center gap-2">
            <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#2A2230]">
              NEW MATCHES
            </span>
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[#89D4E3] px-1.5 text-[11px] font-bold text-[#2A2230]">
              {newConnections.length}
            </span>
          </div>

          <div className="flex items-center gap-4 overflow-x-auto pb-1">
            {newConnections.map((conn) => (
              <button
                key={conn.id}
                type="button"
                onClick={() => onSelectThread(conn.id)}
                className="group flex shrink-0 cursor-pointer flex-col items-center gap-1.5"
              >
                <div className="relative">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={conn.image}
                    alt={conn.name}
                    className="h-16 w-16 rounded-full border-2 border-[#89D4E3] object-cover transition-transform group-hover:scale-105"
                  />
                  <span className="absolute bottom-0.5 right-0.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-emerald-500" />
                </div>
                <span className="text-[12px] font-semibold text-[#2A2230] group-hover:text-[#1A5FD9]">
                  {conn.name}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Messages List */}
      <div className="space-y-2.5">
        <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[#2A2230]">
          MESSAGES
        </p>

        <div className="space-y-2">
          {filteredThreads.map((thread) => {
            const lastMessage = thread.messages[thread.messages.length - 1];
            const isSelected = activeThreadId === thread.id;

            return (
              <button
                key={thread.id}
                type="button"
                onClick={() => onSelectThread(thread.id)}
                className={`flex min-h-[74px] w-full cursor-pointer items-center gap-3.5 rounded-[18px] border p-3.5 text-left transition-colors ${
                  isSelected
                    ? "border-[#1A5FD9] bg-[#E6EFF5]/60"
                    : "border-[#E5E0E5] bg-white hover:bg-[#EFEAF0]/50"
                }`}
              >
                <div className="relative shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={thread.image}
                    alt={thread.name}
                    className="h-12 w-12 rounded-full object-cover"
                  />
                  <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 truncate text-[15px] font-bold text-[#2A2230]">
                      <span className="truncate">{thread.name}</span>
                      <BadgeCheck className="h-4 w-4 shrink-0 fill-[#2A2230] text-white" />
                    </span>
                    <span className="shrink-0 text-[11px] font-medium text-[#6E6570]">
                      {lastMessage?.timestamp ?? thread.lastActive}
                    </span>
                  </div>

                  <div className="mt-0.5 flex items-center justify-between gap-2">
                    <p
                      className={`truncate text-[13px] ${
                        thread.unreadCount > 0
                          ? "font-semibold text-[#2A2230]"
                          : "text-[#6E6570]"
                      }`}
                    >
                      {lastMessage?.text ??
                        "Say hello to start your conversation."}
                    </p>
                    {thread.unreadCount > 0 && (
                      <span className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-[#2A2230] px-1.5 text-[11px] font-bold text-white">
                        {thread.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
