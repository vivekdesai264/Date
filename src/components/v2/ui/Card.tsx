"use client";

import React from "react";

interface CardProps {
  variant?: "paper" | "mist" | "sky" | "dark";
  className?: string;
  children: React.ReactNode;
}

export function Card({
  variant = "paper",
  className = "",
  children,
}: CardProps) {
  const styles: Record<NonNullable<CardProps["variant"]>, string> = {
    paper:
      "bg-[var(--white)] border border-[var(--line)] text-[var(--ink)]",
    mist:
      "bg-[var(--sage)] border border-[var(--line)] text-[var(--ink)]",
    sky:
      "bg-[var(--lime-soft)] border border-[var(--line)] text-[var(--ink)]",
    dark:
      "bg-[var(--ink-hover)] border border-[var(--ink-border)] text-[var(--white)]",
  };

  return (
    <div
      className={`box-border w-full rounded-[16px] p-4 ${styles[variant]} ${className}`}
    >
      {children}
    </div>
  );
}
