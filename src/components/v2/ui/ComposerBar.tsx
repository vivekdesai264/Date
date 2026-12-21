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
      className={`box-border flex min-h-[56px] w-full shrink-0 items-center gap-2 rounded-full border py-1 pl-5 pr-1.5 ${
        dark
          ? "border-[var(--ink-border)] bg-[var(--ink)]"
          : "border-[var(--line)] bg-[var(--white)]"
      }`}
    >
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
        className={`min-h-[44px] flex-1 bg-transparent text-[15px] leading-5 focus:outline-none ${
          dark
            ? "text-[var(--white)] placeholder:text-[var(--line)]/70"
            : "text-[var(--ink)] placeholder:text-[var(--muted)]"
        }`}
      />
      <button
        type="submit"
        aria-label="Send message"
        className={`inline-flex h-12 w-12 min-h-[48px] min-w-[48px] shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] ${
          dark
            ? "bg-[var(--lime)] text-[var(--ink)] hover:bg-[var(--lime-hover)]"
            : "bg-[var(--lime)] text-[var(--ink)] hover:bg-[var(--lime-hover)]"
        }`}
      >
        <ArrowUp className="h-4 w-4" strokeWidth={2.25} />
      </button>
    </form>
  );
}
