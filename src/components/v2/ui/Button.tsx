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
  disabled,
  ...rest
}: ButtonProps) {
  const variantClasses: Record<
    NonNullable<ButtonProps["variant"]>,
    string
  > = {
    primary: disabled
      ? "bg-[var(--sage)] text-[var(--muted)] border border-transparent"
      : "bg-[var(--lime)] text-[var(--ink)] border border-transparent hover:bg-[var(--lime-hover)]",
    secondary:
      "bg-[var(--sage)] text-[var(--ink)] border border-[var(--line)] hover:bg-[var(--lime-soft)]",
    sky: disabled
      ? "bg-[var(--sage)] text-[var(--muted)] border border-transparent"
      : "bg-[var(--lime)] text-[var(--ink)] border border-transparent hover:bg-[var(--lime-hover)]",
    mist:
      "bg-[var(--sage)] text-[var(--ink)] border border-[var(--line)] hover:bg-[var(--lime-soft)]",
    danger:
      "bg-[var(--pink-soft)] text-[var(--pink)] border border-[var(--pink)]/25 hover:opacity-90",
    darkPrimary:
      "bg-[var(--white)] text-[var(--ink)] border border-transparent hover:bg-[var(--sage)]",
    darkSecondary:
      "bg-[var(--ink-hover)] text-[var(--white)] border border-[var(--ink-border)] hover:opacity-90",
    darkGhost:
      "bg-transparent text-[var(--white)] border border-transparent hover:bg-[var(--ink-hover)]",
  };

  return (
    <button
      type={type}
      disabled={disabled}
      className={`box-border inline-flex min-h-[48px] w-full shrink-0 cursor-pointer items-center justify-center gap-2 rounded-[10px] px-4 py-3 text-center text-sm font-semibold leading-5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--blue)] focus-visible:ring-offset-2 disabled:cursor-not-allowed ${variantClasses[variant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
