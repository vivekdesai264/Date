"use client";

import React from "react";
import { Date2Logo } from "@/components/auth/Date2Logo";

interface LogoProps {
  height?: number;
  inverted?: boolean;
  className?: string;
}

export function Logo({
  height = 24,
  inverted = false,
  className = "",
}: LogoProps) {
  return (
    <Date2Logo height={height} inverted={inverted} className={className} />
  );
}
