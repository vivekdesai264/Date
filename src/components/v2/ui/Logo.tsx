"use client";

import React from "react";

interface LogoProps {
  height?: number;
  inverted?: boolean;
  className?: string;
}

/**
 * TODO: Replace placeholder public/images/date2-wordmark.png with the new
 * lowercase `date2` logo asset once supplied.
 */
export function Logo({
  height = 24,
  inverted = false,
  className = "",
}: LogoProps) {
  return (
    <span
      aria-label="date2"
      style={{
        fontSize: `${Math.max(16, Math.round(height * 0.85))}px`,
        lineHeight: 1,
        color: inverted ? "var(--white)" : "var(--accent-purple)",
      }}
      className={`inline-flex shrink-0 select-none items-center font-extrabold tracking-[-0.03em] ${className}`}
    >
      date2
    </span>
  );
}
