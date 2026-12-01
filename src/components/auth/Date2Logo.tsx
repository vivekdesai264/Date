"use client";

import React from "react";

interface Date2LogoProps {
  /** Pixel height scale for the free-standing wordmark. */
  height?: number;
  /** Kept for API compatibility; never renders a dark box around the logo. */
  showContainer?: boolean;
  /** Kept for API compatibility. */
  flat?: boolean;
  /** Force white wordmark text when placed on dark surfaces. */
  inverted?: boolean;
  className?: string;
}

/**
 * Official free-standing DaTe² typographic wordmark:
 * "DaTe" in Glanceable Encre (#1C2134 or white in dark mode)
 * followed by superscript "²" in Mineral Deep Teal (#2ED8C8).
 * Never wrapped in a dark rounded rectangle, container box, or pill.
 */
export function Date2Logo({
  height = 28,
  inverted = false,
  className = "",
}: Date2LogoProps) {
  const fontSize = Math.max(18, Math.round(height * 0.92));

  return (
    <span
      className={`inline-flex items-baseline font-sans font-extrabold leading-none tracking-[-0.03em] select-none ${
        inverted ? "text-white" : "text-[#1C2134] dark:text-white"
      } ${className}`}
      style={{ fontSize }}
      aria-label="DaTe²"
    >
      <span>DaTe</span>
      <sup
        className={`ml-0.5 font-extrabold ${
          inverted ? "text-white" : "text-[#1C2134] dark:text-white"
        }`}
        style={{ fontSize: Math.round(fontSize * 0.62) }}
      >
        2
      </sup>
    </span>
  );
}
