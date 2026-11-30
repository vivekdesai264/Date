"use client";

import React, { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

interface PasswordInputProps {
  id: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  placeholder?: string;
  autoComplete?: string;
  disabled?: boolean;
  hasError?: boolean;
  describedBy?: string;
  leftIcon?: React.ReactNode;
  useEyeIcon?: boolean;
  inputClassName?: string;
}

export function PasswordInput({
  id,
  name,
  value,
  onChange,
  onBlur,
  placeholder = "Enter your password",
  autoComplete = "current-password",
  disabled = false,
  hasError = false,
  describedBy,
  leftIcon,
  useEyeIcon = false,
  inputClassName = "",
}: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      {leftIcon && (
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-[#6E6570]">
          {leftIcon}
        </span>
      )}

      <input
        id={id}
        name={name}
        type={visible ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onBlur={onBlur}
        placeholder={placeholder}
        autoComplete={autoComplete}
        disabled={disabled}
        aria-invalid={hasError}
        aria-describedby={describedBy}
        className={`date2-input-base ${leftIcon ? "!pl-11" : ""} pr-14 ${
          hasError
            ? "border-[#F4A6C1] focus:border-[#F087A8] focus:ring-[#F4A6C1]/25"
            : ""
        } ${inputClassName}`}
      />

      <button
        type="button"
        onClick={() => setVisible((prev) => !prev)}
        disabled={disabled}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 flex min-w-[48px] items-center justify-center rounded-r-[16px] px-3.5 text-[13px] font-semibold text-[#6E6570] transition-colors hover:text-[#1A5FD9] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1A5FD9] disabled:pointer-events-none disabled:opacity-50 cursor-pointer"
      >
        {useEyeIcon ? (
          visible ? (
            <Eye className="h-4 w-4" />
          ) : (
            <EyeOff className="h-4 w-4" />
          )
        ) : (
          <span>{visible ? "Hide" : "Show"}</span>
        )}
      </button>
    </div>
  );
}
