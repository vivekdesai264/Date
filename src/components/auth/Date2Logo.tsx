"use client";

import React from "react";

interface Date2LogoProps {
  /** Pixel height scale for the free-standing wordmark. */
  height?: number;
  /** Kept for API compatibility. */
  showContainer?: boolean;
  /** Kept for API compatibility. */
  flat?: boolean;
  /** Force white wordmark when placed on dark surfaces. */
  inverted?: boolean;
  className?: string;
}

/**
 * Official free-standing date² wordmark image across all Date² surfaces.
 */
export function Date2Logo({
  height = 28,
  inverted = false,
  className = "",
}: Date2LogoProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/images/date2-script-logo.png"
      alt="date²"
      style={{ height: Math.max(20, height) }}
      className={`w-auto object-contain select-none ${
        inverted ? "brightness-0 invert" : ""
      } ${className}`}
    />
  );
}
