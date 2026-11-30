"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  BadgeCheck,
  Bot,
  Calendar,
  CheckCheck,
  ChevronLeft,
  Hourglass,
  MoreVertical,
  Plus,
  Send,
  Shield,
  Video,
} from "lucide-react";
import type { ChatThread } from "@/lib/app/coreAppData";

interface ChatThreadViewProps {
  thread: ChatThread;
  onBack?: () => void;
  onSendMessage: (threadId: string, text: string) => void;
}

export function ChatThreadView({
  thread,
  onBack,
  onSendMessage,
}: ChatThreadViewProps) {
  const [draft, setDraft] = useState("");
  const [vanishOn, setVanishOn] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed) return;
    onSendMessage(thread.id, trimmed);
    setDraft("");
  };

  return (
    <div className="flex h-[calc(100vh-200px)] min-h-[520px] max-h-[780px] flex-col overflow-hidden rounded-[24px] border border-[#E5E0E5] bg-[#F8F8F3] font-sans shadow-sm">
      {/* Header */}
      <div className="border-b border-[#E5E0E5] bg-white px-4 py-3.5 sm:px-5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                aria-label="Back to chats"
                className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#2A2230] hover:bg-[#EFEAF0] lg:hidden"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
            )}

            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={thread.image}
              alt={thread.name}
              className="h-11 w-11 shrink-0 rounded-full object-cover"
            />

            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <h2 className="truncate text-[17px] font-bold text-[#2A2230]">
                  {thread.name}
                </h2>
                {thread.verified && (
                  <BadgeCheck className="h-4 w-4 shrink-0 fill-[#4BB8C9] text-white" />
                )}
              </div>
              <p className="truncate text-[11px] font-medium text-[#6E6570]">
                Online • End-to-end moderated
              </p>
              <div className="mt-1 flex flex-wrap gap-1.5">
                <span className="rounded-full border border-[#CBE7EC] bg-[#E6F4F6] px-2 py-0.5 text-[10px] font-semibold text-[#1E7C8C]">
                  ✨ Design
                </span>
                <span className="rounded-full border border-[#CBE7EC] bg-[#E6F4F6] px-2 py-0.5 text-[10px] font-semibold text-[#1E7C8C]">
                  ✨ Coffee
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              aria-label="Start video call"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#2A2230] hover:bg-[#EFEAF0]"
            >
              <Video className="h-5 w-5" />
            </button>
            <button
              type="button"
              aria-label="More options"
              className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#2A2230] hover:bg-[#EFEAF0]"
            >
              <MoreVertical className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* AI Safety Banner */}
        <div className="mt-3 flex items-center gap-2 rounded-full bg-[#E6F4F6] px-3.5 py-1.5 text-[11px] font-bold text-[#102A38]">
          <Shield className="h-3.5 w-3.5 shrink-0 text-[#102A38]" />
          <span className="truncate">
            AI Safety &amp; NLP Moderation Shield Active (Demo Stream)
          </span>
        </div>

        {/* Coach / Planner / Vanish Pills */}
        <div className="mt-2.5 flex items-center gap-2 overflow-x-auto pb-0.5">
          <button
            type="button"
            onClick={() =>
              setDraft(
                "Hey! Loved your vibe — want to grab specialty coffee this weekend?"
              )
            }
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#E5E0E5] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#2A2230] hover:bg-[#EFEAF0]"
          >
            <Bot className="h-3.5 w-3.5 text-[#4BB8C9]" />
            <span>AI Chat</span>
            <span className="rounded-full bg-[#E6F4F6] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#1E7C8C]">
              COACH
            </span>
          </button>

          <Link
            href="/home"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#E5E0E5] bg-white px-3 py-1.5 text-[12px] font-semibold text-[#2A2230] hover:bg-[#EFEAF0]"
          >
            <Calendar className="h-3.5 w-3.5 text-[#4BB8C9]" />
            <span>Date Planner</span>
            <span className="rounded-full bg-[#E6F4F6] px-1.5 py-0.5 text-[9px] font-bold uppercase text-[#1E7C8C]">
              ITINERARY
            </span>
          </Link>

          <button
            type="button"
            onClick={() => setVanishOn((prev) => !prev)}
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12px] font-semibold transition-colors ${
              vanishOn
                ? "border-[#1C1D22] bg-[#1C1D22] text-white"
                : "border-[#E5E0E5] bg-white text-[#2A2230] hover:bg-[#EFEAF0]"
            }`}
          >
            <Hourglass className="h-3.5 w-3.5" />
            <span>{vanishOn ? "Vanish ON" : "Vanish"}</span>
          </button>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-5 sm:px-6">
        <div className="flex justify-center">
          <span className="rounded-full bg-[#E6EFF5] px-3.5 py-1 text-[11px] font-semibold text-[#6E6570]">
            Today
          </span>
        </div>

        {thread.messages.map((msg) => {
          const isMe = msg.sender === "me";
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isMe ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[82%] rounded-[20px] px-4 py-3 text-[14px] leading-relaxed shadow-sm sm:max-w-[74%] ${
                  isMe
                    ? "rounded-br-[6px] bg-gradient-to-br from-[#122026] to-[#1B2F36] text-white"
                    : "rounded-bl-[6px] border border-[#E5E0E5] bg-white text-[#2A2230]"
                }`}
              >
                {msg.text}
              </div>
              <span className="mt-1 inline-flex items-center gap-1 px-1 text-[11px] text-[#6E6570]">
                <span>{msg.timestamp}</span>
                {isMe && <CheckCheck className="h-3.5 w-3.5 text-[#4BB8C9]" />}
              </span>
            </div>
          );
        })}
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2.5 border-t border-[#E5E0E5] bg-white px-4 py-3"
      >
        <button
          type="button"
          aria-label="Add attachment"
          className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-[#E5E0E5] text-[#2A2230] hover:bg-[#EFEAF0]"
        >
          <Plus className="h-4 w-4" />
        </button>

        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Type a message..."
          className="h-11 flex-1 rounded-full border border-[#E5E0E5] bg-[#F8F8F3] px-4 text-[14px] text-[#2A2230] placeholder:text-[#6E6570] focus:border-[#1A5FD9] focus:outline-none"
        />

        <button
          type="submit"
          aria-label="Send message"
          className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#1C1D22] text-white transition-opacity hover:opacity-90"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
    </div>
  );
}
