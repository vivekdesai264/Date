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
  const styles: Record<NonNullable<CardProps["variant"]>, React.CSSProperties> = {
    paper: {
      backgroundColor: "var(--white)",
      border: "1px solid var(--sky-border)",
      color: "var(--ink)",
    },
    mist: {
      backgroundColor: "var(--mist)",
      border: "1px solid var(--sky-border)",
      color: "var(--ink)",
    },
    sky: {
      backgroundColor: "var(--sky)",
      border: "1px solid var(--sky-border)",
      color: "var(--ink)",
    },
    dark: {
      backgroundColor: "var(--ink-border)",
      border: "1px solid var(--slate)",
      color: "var(--white)",
    },
  };

  return (
    <div
      style={{
        borderRadius: "var(--radius-card)",
        padding: "var(--space-16)",
        fontFamily: "var(--font-v2)",
        ...styles[variant],
      }}
      className={`box-border w-full ${className}`}
    >
      {children}
    </div>
  );
}
