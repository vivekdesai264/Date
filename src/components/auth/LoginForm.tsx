"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, LogIn, Shield, User } from "lucide-react";
import { FRAME_TOKENS } from "@/lib/auth/frameTokens";
import {
  AuthServiceError,
  authService,
} from "@/services/auth/authService";
import {
  readLocalOnboarding,
  readLocalVerification,
  signInWithDemoAccount,
} from "@/lib/local/localDataLayer";
import {
  validateLoginIdentifier,
  validateLoginPassword,
} from "@/lib/validation/authValidation";
import { FormField } from "./FormField";
import { PasswordInput } from "./PasswordInput";
import { StatusBanner } from "./StatusBanner";
import { SubmitButton } from "./SubmitButton";

interface LoginFormProps {
  verifiedNotice?: boolean;
  postSignupNotice?: boolean;
  prefilledIdentifier?: string;
}

export function LoginForm({
  verifiedNotice = false,
  postSignupNotice = false,
  prefilledIdentifier = "",
}: LoginFormProps) {
  const router = useRouter();
  const [identifier, setIdentifier] = useState(prefilledIdentifier);
  const [password, setPassword] = useState("");
  const [errors, setErrors] = useState<{
    identifier?: string | null;
    password?: string | null;
  }>({});
  const [formError, setFormError] = useState<{
    message: string;
    code?: string;
    resolvedEmail?: string;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateAll = (): boolean => {
    const identifierError = validateLoginIdentifier(identifier);
    const passwordError = validateLoginPassword(password);

    setErrors({
      identifier: identifierError,
      password: passwordError,
    });

    return !identifierError && !passwordError;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    setFormError(null);
    if (!validateAll()) {
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await authService.login({ identifier, password });
      const userId = result.user?.id;
      const ver = readLocalVerification(userId);
      const onb = readLocalOnboarding(userId);

      if (ver.status !== "verified") {
        router.push("/security-check/document-verification");
      } else if (!onb.completed) {
        router.push("/onboarding/personal-info");
      } else {
        router.push("/home");
      }
    } catch (err) {
      if (err instanceof AuthServiceError) {
        if (err.code === "EMAIL_NOT_VERIFIED") {
          const targetEmail =
            err.fieldErrors?.resolvedEmail ??
            (identifier.includes("@") ? identifier.trim().toLowerCase() : "");
          if (targetEmail) {
            router.push(
              `/verify-email?email=${encodeURIComponent(targetEmail)}`
            );
            return;
          }
        }

        setFormError({
          message: err.message,
          code: err.code,
          resolvedEmail: err.fieldErrors?.resolvedEmail,
        });
        if (err.fieldErrors) {
          setErrors((prev) => ({
            ...prev,
            identifier: err.fieldErrors?.identifier ?? prev.identifier,
            password: err.fieldErrors?.password ?? prev.password,
          }));
        }
      } else {
        setFormError({
          message: "Unable to sign in right now. Please try again.",
        });
      }
      setIsSubmitting(false);
    }
  };

  const verifyEmailHref = identifier.includes("@")
    ? `/verify-email?email=${encodeURIComponent(identifier.trim())}`
    : "/verify-email";

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5 font-helvetica">
      {postSignupNotice && (
        <StatusBanner
          variant="info"
          message="Account created! Log in with your credentials to trigger your 6-digit Email OTP verification."
        />
      )}

      {verifiedNotice && (
        <StatusBanner
          variant="success"
          message="Your email has been verified. Sign in to continue."
        />
      )}

      {formError && (
        <StatusBanner
          variant="error"
          message={formError.message}
          action={
            formError.code === "EMAIL_NOT_VERIFIED" ? (
              <Link
                href={
                  formError.resolvedEmail
                    ? `/verify-email?email=${encodeURIComponent(
                        formError.resolvedEmail
                      )}`
                    : verifyEmailHref
                }
                className="inline-flex text-xs font-bold text-rose-900 underline underline-offset-2 hover:text-rose-700"
              >
                Verify your email →
              </Link>
            ) : undefined
          }
        />
      )}

      <FormField
        id="login-identifier"
        label="USERNAME OR EMAIL"
        required
        error={errors.identifier}
      >
        <div className="relative">
          <User className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6E6570]" />
          <input
            id="login-identifier"
            name="identifier"
            type="text"
            autoComplete="username"
            placeholder="e.g. ananya_24 or name@example.com"
            value={identifier}
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.identifier)}
            aria-describedby={
              errors.identifier ? "login-identifier-error" : undefined
            }
            onChange={(e) => {
              const next = e.target.value;
              setIdentifier(next);
              if (errors.identifier) {
                setErrors((prev) => ({
                  ...prev,
                  identifier: validateLoginIdentifier(next),
                }));
              }
            }}
            onBlur={() =>
              setErrors((prev) => ({
                ...prev,
                identifier: validateLoginIdentifier(identifier),
              }))
            }
            className={`${FRAME_TOKENS.layout.inputClass} !pl-11 ${
              errors.identifier
                ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/15"
                : ""
            }`}
          />
        </div>
      </FormField>

      <FormField
        id="login-password"
        label="PASSWORD"
        required
        error={errors.password}
      >
        <PasswordInput
          id="login-password"
          name="password"
          value={password}
          autoComplete="current-password"
          placeholder="Enter your password"
          disabled={isSubmitting}
          hasError={Boolean(errors.password)}
          describedBy={errors.password ? "login-password-error" : undefined}
          leftIcon={<Lock className="h-4 w-4" />}
          useEyeIcon
          inputClassName="!h-[52px] !min-h-[52px] !rounded-[16px]"
          onChange={(next) => {
            setPassword(next);
            if (errors.password) {
              setErrors((prev) => ({
                ...prev,
                password: validateLoginPassword(next),
              }));
            }
          }}
          onBlur={() =>
            setErrors((prev) => ({
              ...prev,
              password: validateLoginPassword(password),
            }))
          }
        />
      </FormField>

      <div className="flex justify-end">
        <Link
          href="/forgot-password"
          className="text-[13px] font-bold text-[#1A5FD9] hover:underline"
        >
          Forgot Password?
        </Link>
      </div>

      <div
        className="flex items-start gap-2.5 rounded-[16px] px-4 py-3 text-[13px] leading-relaxed text-[#2A2230]"
        style={{ backgroundColor: FRAME_TOKENS.colors.lavenderCard }}
      >
        <Shield className="mt-0.5 h-4 w-4 shrink-0 text-[#1A5FD9]" />
        <p className="font-normal">
          A space for genuine connection. Your details stay private.
        </p>
      </div>

      <button
        type="submit"
        disabled={isSubmitting}
        className={FRAME_TOKENS.layout.pillButtonClass}
      >
        <LogIn className="h-4 w-4" />
        <span>{isSubmitting ? "Signing in..." : "Log In"}</span>
      </button>

      <button
        type="button"
        onClick={() => {
          signInWithDemoAccount();
          router.push("/home");
        }}
        className="flex min-h-[48px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#B8DDF0] bg-[#E8F4F8] px-5 py-3 text-[14px] font-semibold text-[#1C2134] transition-colors hover:bg-[#D6EEF8] focus:outline-none focus-visible:ring-4 focus-visible:ring-[#1A5FD9]/20"
      >
        <User className="h-4 w-4" />
        <span>Continue with demo account</span>
      </button>

      {/* QA Demo Accounts Helper Chips (Frame 04) */}
      <div
        className="rounded-[16px] p-3.5 space-y-2.5"
        style={{ backgroundColor: FRAME_TOKENS.colors.infoBox }}
      >
        <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#2A2230]">
          QA DEMO ACCOUNTS (FRONTEND MOCK)
        </p>
        <div className="flex flex-wrap gap-2">
          {[
            { label: "Needs OTP", id: "demo.otp@date2.app" },
            { label: "Needs Face", id: "demo.face@date2.app" },
            { label: "Needs ID", id: "demo.id@date2.app" },
            { label: "Verified", id: "demo.verified@date2.app" },
          ].map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => {
                setIdentifier(preset.id);
                setPassword("Date2@Demo123");
                setErrors({});
                setFormError(null);
              }}
              className="min-h-[36px] inline-flex items-center gap-1.5 rounded-full border border-[#D7E3F4] bg-white px-3 py-1 text-[12px] font-semibold text-[#2A2230] hover:border-[#1A5FD9] hover:text-[#1A5FD9] transition-colors cursor-pointer"
            >
              <User className="h-3 w-3 text-[#6E6570]" />
              {preset.label}
            </button>
          ))}
        </div>
      </div>
    </form>
  );
}
