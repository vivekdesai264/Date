"use client";

import React from "react";

interface SubmitButtonProps {
  children: React.ReactNode;
  isLoading?: boolean;
  loadingText?: string;
  disabled?: boolean;
  type?: "submit" | "button";
  variant?: "primary" | "secondary";
  onClick?: () => void;
}

export function SubmitButton({
  children,
  isLoading = false,
  loadingText,
  disabled = false,
  type = "submit",
  variant = "primary",
  onClick,
}: SubmitButtonProps) {
  const isDisabled = disabled || isLoading;

  const baseStyles =
    "inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-[16px] px-5 py-3 text-center font-sans text-[15px] font-bold leading-snug transition-all duration-150 focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1A5FD9]/20 disabled:cursor-not-allowed";

  const variantStyles =
    variant === "primary"
      ? "bg-[#1A5FD9] text-white shadow-sm hover:bg-[#1552BF] active:scale-[0.99] disabled:bg-[#E5E0E5] disabled:text-[#6E6570]"
      : "bg-[#EFEAF0] text-[#1A5FD9] hover:bg-[#E5DFF0] disabled:bg-[#E5E0E5] disabled:text-[#6E6570]";

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={isLoading}
      onClick={onClick}
      className={`${baseStyles} ${variantStyles}`}
    >
      {isLoading && (
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          className="h-4 w-4 animate-spin"
        >
          <circle
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="3"
            className="opacity-25"
          />
          <path
            fill="currentColor"
            d="M4 12a8 8 0 0 1 8-8V1C5.925 1 1 5.925 1 12h3Z"
            className="opacity-90"
          />
        </svg>
      )}
      <span>{isLoading && loadingText ? loadingText : children}</span>
    </button>
  );
}
