"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { AtSign, MailCheck } from "lucide-react";
import { FRAME_TOKENS } from "@/lib/auth/frameTokens";
import { AuthServiceError, authService } from "@/services/auth/authService";
import { validateEmail } from "@/lib/validation/authValidation";
import { FormField } from "./FormField";
import { StatusBanner } from "./StatusBanner";

export function ForgotPasswordForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [emailError, setEmailError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    setFormError(null);
    const err = validateEmail(email, "Please enter your registered email");
    setEmailError(err);
    if (err) return;

    const cleanEmail = email.trim().toLowerCase();
    setIsSubmitting(true);
    try {
      await authService.forgotPassword({ email: cleanEmail });
      router.push(
        `/verify-email?mode=reset&email=${encodeURIComponent(cleanEmail)}`
      );
    } catch (error) {
      if (error instanceof AuthServiceError) {
        setFormError(error.message);
      } else {
        setFormError("Unable to dispatch code. Verify email or try again.");
      }
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4 font-sans">
      {formError && <StatusBanner variant="error" message={formError} />}

      <FormField
        id="forgot-email"
        label="EMAIL ADDRESS"
        required
        error={emailError}
      >
        <div className="relative">
          <AtSign className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#1A5FD9]" />
          <input
            id="forgot-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="maya.rose@email.com"
            value={email}
            disabled={isSubmitting}
            aria-invalid={Boolean(emailError)}
            aria-describedby={emailError ? "forgot-email-error" : undefined}
            onChange={(e) => {
              const next = e.target.value;
              setEmail(next);
              if (emailError) {
                setEmailError(
                  validateEmail(next, "Please enter your registered email")
                );
              }
            }}
            onBlur={() =>
              setEmailError(
                validateEmail(email, "Please enter your registered email")
              )
            }
            className={`${FRAME_TOKENS.layout.inputClass} !pl-11 ${
              emailError
                ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15"
                : ""
            }`}
          />
        </div>
      </FormField>

      <div
        className="rounded-[16px] p-4 text-[13px] leading-relaxed text-[#2A2230]"
        style={{ backgroundColor: FRAME_TOKENS.colors.lavenderCard }}
      >
        <p className="font-semibold">Check your inbox</p>
        <p className="mt-0.5 text-[#6E6570]">
          If an account exists for this email, you&apos;ll receive a code. It may take a moment to arrive.
        </p>
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className={FRAME_TOKENS.layout.pillButtonClass}
      >
        <MailCheck className="h-4 w-4" />
        <span>
          {isSubmitting ? "Sending code..." : "Send Verification Code"}
        </span>
      </button>
    </form>
  );
}
