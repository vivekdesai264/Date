"use client";

import React from "react";
import { ArrowUp } from "lucide-react";

interface ComposerBarProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  placeholder?: string;
  dark?: boolean;
}

export function ComposerBar({
  value,
  onChange,
  onSend,
  placeholder = "Write a message...",
  dark = false,
}: ComposerBarProps) {
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.trim()) return;
    onSend();
  };

  return (
    <form
      onSubmit={handleSubmit}
      style={{
        backgroundColor: dark ? "var(--ink)" : "var(--white)",
        border: dark
          ? "1px solid var(--slate)"
          : "1px solid var(--sky-border)",
        minHeight: "56px",
        fontFamily: "var(--font-v2)",
      }}
      className="box-border flex w-full shrink-0 items-center gap-2 rounded-full py-1 pl-5 pr-1.5"
    >
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        style={{
          color: dark ? "var(--white)" : "var(--ink)",
        }}
        className={`min-h-[44px] flex-1 bg-transparent text-[0.9375rem] leading-[1.25rem] focus:outline-none ${dark
          ? "placeholder:text-[var(--on-ink-muted)]/70"
          : "placeholder:text-[var(--muted)]"
          }`}
      />
      <button
        type="submit"
        aria-label="Send message"
        style={{
          minWidth: "var(--touch-min)",
          minHeight: "var(--touch-min)",
          backgroundColor: dark ? "var(--ink-border)" : "var(--accent-purple)",
          color: "var(--white)",
        }}
        className="inline-flex h-12 w-12 shrink-0 cursor-pointer items-center justify-center rounded-full transition-opacity hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sky-border)]"
      >
        <ArrowUp className="h-4 w-4" strokeWidth={2.25} />
      </button>
    </form>
  );
}
