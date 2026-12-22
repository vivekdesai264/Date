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

const INTRINSIC_WIDTH = 183;
const INTRINSIC_HEIGHT = 90;

/**
 * Official free-standing date² wordmark image across all Date² surfaces.
 */
export function Date2Logo({
  height = 28,
  inverted = false,
  className = "",
}: Date2LogoProps) {
  const renderedHeight = Math.max(14, height);
  const renderedWidth = Math.round(
    (renderedHeight * INTRINSIC_WIDTH) / INTRINSIC_HEIGHT
  );

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src="/images/date2-script-logo.png"
      alt="date²"
      width={renderedWidth}
      height={renderedHeight}
      decoding="async"
      style={{ height: renderedHeight, width: "auto", maxWidth: "100%" }}
      className={`shrink-0 object-contain select-none ${
        inverted ? "brightness-0 invert" : ""
      } ${className}`}
    />
  );
}
