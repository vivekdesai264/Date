"use client";

import React from "react";

interface Date2LogoProps {
  height?: number;
  showContainer?: boolean;
  flat?: boolean;
  inverted?: boolean;
  variant?: "default" | "gallery";
  className?: string;
}

/**
 * Official free-standing black DaTe² wordmark.
 */
export function Date2Logo({
  height = 28,
  inverted = false,
  className = "",
}: Date2LogoProps) {
  return (
    /* eslint-disable-next-line @next/next/no-img-element */
    <img
      src="/images/date2-wordmark.png"
      alt="DaTe²"
      style={{ height }}
      className={`w-auto shrink-0 select-none object-contain antialiased ${
        inverted ? "brightness-0 invert" : "mix-blend-multiply contrast-125"
      } ${className}`}
    />
  );
}
