"use client";

import React from "react";

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?:
  | "primary"
  | "secondary"
  | "sky"
  | "mist"
  | "danger"
  | "darkPrimary"
  | "darkSecondary"
  | "darkGhost";
  children: React.ReactNode;
}

export function Button({
  variant = "primary",
  className = "",
  children,
  type = "button",
  ...rest
}: ButtonProps) {
  const variantStyles: Record<NonNullable<ButtonProps["variant"]>, React.CSSProperties> = {
    primary: {
      backgroundColor: "var(--btn-primary-bg)",
      color: "var(--btn-primary-text)",
      borderRadius: "var(--radius-card)",
    },
    secondary: {
      backgroundColor: "var(--highlight-soft)",
      color: "var(--ink)",
      border: "1px solid var(--sky-border)",
      borderRadius: "var(--radius-card)",
    },
    sky: {
      backgroundColor: "var(--btn-sky-bg)",
      color: "var(--btn-sky-text)",
      border: "1.5px solid var(--btn-sky-border)",
      boxShadow: "var(--btn-sky-shadow)",
      borderRadius: "var(--radius-card)",
    },
    mist: {
      backgroundColor: "var(--mist)",
      color: "var(--btn-mist-text)",
      borderRadius: "var(--radius-card)",
    },
    danger: {
      backgroundColor: "var(--btn-danger-bg)",
      color: "var(--btn-danger-text)",
      borderRadius: "var(--radius-card)",
    },
    darkPrimary: {
      backgroundColor: "var(--white)",
      color: "var(--ink)",
      borderRadius: "var(--radius-control)",
    },
    darkSecondary: {
      backgroundColor: "var(--ink-border)",
      color: "var(--white)",
      border: "1px solid var(--ink-border)",
      borderRadius: "var(--radius-card)",
    },
    darkGhost: {
      backgroundColor: "transparent",
      color: "var(--white)",
      borderRadius: "var(--radius-card)",
    },
  };

  return (
    <button
      type={type}
      style={{
        minHeight: "var(--h-control)",
        fontFamily: "var(--font-v2)",
        ...variantStyles[variant],
      }}
      className={`box-border inline-flex w-full shrink-0 cursor-pointer items-center justify-center gap-2 px-4 py-3 text-center text-[0.875rem] font-semibold leading-[1.25rem] transition-opacity hover:opacity-90 focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--sky-border)] focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
