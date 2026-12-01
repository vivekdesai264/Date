"use client";

import React from "react";

interface KpiCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  accent?: "teal" | "lilac" | "aqua" | "pink" | "peach";
}

const ACCENT_MAP: Record<NonNullable<KpiCardProps["accent"]>, string> = {
  teal: "bg-[var(--p-teal)]",
  lilac: "bg-[var(--p-lilac)]",
  aqua: "bg-[var(--p-aqua)]",
  pink: "bg-[var(--p-pink)]",
  peach: "bg-[var(--p-peach)]",
};

export function KpiCard({
  label,
  value,
  sublabel,
  accent = "teal",
}: KpiCardProps) {
  return (
    <div className="rounded-[16px] border border-[var(--p-sky-border)] bg-[var(--p-white)] p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-semibold text-[var(--p-slate)]">{label}</p>
        <span
          aria-hidden="true"
          className={`h-2.5 w-6 rounded-full ${ACCENT_MAP[accent]}`}
        />
      </div>
      <p className="mt-2 text-2xl font-bold tracking-tight text-[var(--p-ink)]">
        {value}
      </p>
      {sublabel && (
        <p className="mt-1 text-sm text-[var(--p-muted)]">{sublabel}</p>
      )}
    </div>
  );
}
