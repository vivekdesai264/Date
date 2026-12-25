"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AUTH_CONFIG } from "@/services/auth/endpoints";
import { AuthServiceError, authService } from "@/services/auth/authService";
import {
  USERNAME_MAX_LENGTH,
  USERNAME_MIN_LENGTH,
  normalizeUsername,
  validateConfirmPassword,
  validateEmail,
  validateStrongPassword,
  validateUsername,
} from "@/lib/validation/authValidation";
import { FormField } from "./FormField";
import { PasswordInput } from "./PasswordInput";
import { PasswordStrengthMeter } from "./PasswordStrengthMeter";
import { StatusBanner } from "./StatusBanner";
import { SubmitButton } from "./SubmitButton";

type UsernameAvailability =
  | { status: "idle" }
  | { status: "checking" }
  | { status: "available"; message: string }
  | { status: "taken"; message: string }
  | { status: "error"; message: string };

export function RegisterForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [usernameFocused, setUsernameFocused] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  const [errors, setErrors] = useState<{
    username?: string | null;
    email?: string | null;
    password?: string | null;
    confirmPassword?: string | null;
    terms?: string | null;
  }>({});
  const [availability, setAvailability] = useState<UsernameAvailability>({
    status: "idle",
  });
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const abortControllerRef = useRef<AbortController | null>(null);

  const runAvailabilityCheck = useCallback(async (rawUsername: string) => {
    const clean = normalizeUsername(rawUsername);
    const formatError = validateUsername(clean);

    abortControllerRef.current?.abort();

    if (!clean || formatError) {
      setAvailability({ status: "idle" });
      return;
    }

    setAvailability({ status: "checking" });
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const result = await authService.checkUsername(clean, controller.signal);
      if (controller.signal.aborted) return;

      if (result.available) {
        setAvailability({
          status: "available",
          message: "✓ Username available",
        });
      } else {
        setAvailability({
          status: "taken",
          message: "✗ Username already taken. Try another.",
        });
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") {
        return;
      }
      setAvailability({
        status: "error",
        message: "Network error checking handle. Tap retry.",
      });
    }
  }, []);

  useEffect(() => {
    const clean = normalizeUsername(username);
    const formatError = validateUsername(clean);

    abortControllerRef.current?.abort();

    if (!clean || formatError) {
      setAvailability({ status: "idle" });
      return;
    }

    setAvailability({ status: "checking" });
    const timer = setTimeout(() => {
      void runAvailabilityCheck(username);
    }, 350);

    return () => {
      clearTimeout(timer);
      abortControllerRef.current?.abort();
    };
  }, [username, runAvailabilityCheck]);

  const validateAll = (): boolean => {
    const usernameError = validateUsername(username);
    const emailError = validateEmail(email, "Email is required");
    const passwordError = validateStrongPassword(password);
    const confirmError = validateConfirmPassword(password, confirmPassword);
    const termsError = acceptedTerms
      ? null
      : "Please accept the Terms of Service & Affirming Guidelines.";

    setErrors({
      username: usernameError,
      email: emailError,
      password: passwordError,
      confirmPassword: confirmError,
      terms: termsError,
    });

    return (
      !usernameError &&
      !emailError &&
      !passwordError &&
      !confirmError &&
      !termsError
    );
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    setFormError(null);
    if (!validateAll()) {
      return;
    }

    const cleanUsername = normalizeUsername(username);
    const cleanEmail = email.trim().toLowerCase();

    if (availability.status === "taken") {
      setErrors((prev) => ({
        ...prev,
        username: availability.message,
      }));
      return;
    }

    setIsSubmitting(true);
    try {
      if (availability.status === "idle" || availability.status === "checking") {
        const check = await authService.checkUsername(cleanUsername);
        if (!check.available) {
          const takenMsg = "✗ Username already taken. Try another.";
          setAvailability({ status: "taken", message: takenMsg });
          setErrors((prev) => ({ ...prev, username: takenMsg }));
          setIsSubmitting(false);
          return;
        }
        setAvailability({
          status: "available",
          message: "✓ Username available",
        });
      }

      const result = await authService.register({
        username: cleanUsername,
        email: cleanEmail,
        password,
      });

      const targetEmail = encodeURIComponent(result.email || cleanEmail);
      router.push(`/verify-email?email=${targetEmail}&created=1`);
    } catch (err) {
      if (err instanceof AuthServiceError) {
        setFormError(err.message);
        if (err.fieldErrors) {
          setErrors((prev) => ({
            ...prev,
            username: err.fieldErrors?.username ?? prev.username,
            email: err.fieldErrors?.email ?? prev.email,
            password: err.fieldErrors?.password ?? prev.password,
          }));
        }
      } else {
        setFormError("Unable to create your account. Please try again.");
      }
      setIsSubmitting(false);
    }
  };

  const normalized = normalizeUsername(username);
  const showNormalizedPreview =
    username.trim().length > 0 && normalized !== username.trim();

  const renderUsernameAccessory = () => {
    if (errors.username) return null;

    if (availability.status === "checking") {
      return (
        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--muted)]">
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 animate-spin rounded-full border-2 border-[var(--blue)] border-t-transparent"
          />
          Checking availability...
        </span>
      );
    }

    if (availability.status === "available") {
      return (
        <span className="rounded-full bg-[var(--lime-soft)] px-2.5 py-0.5 text-xs font-bold text-[var(--ink)]">
          ✓ Username available
        </span>
      );
    }

    if (availability.status === "taken") {
      return (
        <span className="text-xs font-bold text-[var(--danger)]">Already taken</span>
      );
    }

    if (availability.status === "error") {
      return (
        <button
          type="button"
          onClick={() => void runAvailabilityCheck(username)}
          className="text-xs font-bold text-[var(--blue)] underline hover:opacity-80"
        >
          Retry
        </button>
      );
    }

    return null;
  };

  const usernameErrorText =
    errors.username ??
    (availability.status === "taken" ? availability.message : null);

  const showMockNotice =
    AUTH_CONFIG.mode === "mock" && process.env.NODE_ENV !== "production";

  const showUsernameHint =
    usernameFocused ||
    username.length > 0 ||
    availability.status === "error" ||
    Boolean(usernameErrorText);

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4 font-helvetica">
      {formError && <StatusBanner variant="error" message={formError} />}

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <FormField
          id="register-username"
          label="Username"
          required
          labelVariant="sentence"
          showRequiredMark={false}
          error={usernameErrorText}
          hint={
            availability.status === "error"
              ? availability.message
              : showUsernameHint
                ? `${USERNAME_MIN_LENGTH}–${USERNAME_MAX_LENGTH} chars: a–z, 0–9 & _`
                : undefined
          }
          rightAccessory={renderUsernameAccessory()}
        >
          <input
            id="register-username"
            name="username"
            type="text"
            autoComplete="username"
            placeholder="e.g. ananya_24"
            value={username}
            disabled={isSubmitting}
            aria-invalid={Boolean(usernameErrorText)}
            aria-describedby={
              usernameErrorText
                ? "register-username-error"
                : showUsernameHint
                  ? "register-username-hint"
                  : undefined
            }
            onFocus={() => setUsernameFocused(true)}
            onChange={(e) => {
              const next = e.target.value;
              setUsername(next);
              if (errors.username) {
                setErrors((prev) => ({
                  ...prev,
                  username: validateUsername(next),
                }));
              }
            }}
            onBlur={() => {
              setUsernameFocused(false);
              setErrors((prev) => ({
                ...prev,
                username: validateUsername(username),
              }));
            }}
            className={`date2-input-base ${
              usernameErrorText
                ? "border-[var(--danger)] focus:border-[var(--danger)] focus:ring-[var(--danger)]"
                : availability.status === "available"
                  ? "border-[var(--ink)]"
                  : ""
            }`}
          />

          {showNormalizedPreview && !usernameErrorText && (
            <p className="pt-1 text-xs font-bold text-[var(--blue)]">
              Normalized: @{normalized}
            </p>
          )}
        </FormField>

        <FormField
          id="register-email"
          label="Email"
          required
          labelVariant="sentence"
          showRequiredMark={false}
          error={errors.email}
        >
          <input
            id="register-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "register-email-error" : undefined}
            onChange={(e) => {
              const next = e.target.value;
              setEmail(next);
              if (errors.email) {
                setErrors((prev) => ({
                  ...prev,
                  email: validateEmail(next, "Email is required"),
                }));
              }
            }}
            onBlur={() =>
              setErrors((prev) => ({
                ...prev,
                email: validateEmail(email, "Email is required"),
              }))
            }
            className={`date2-input-base ${
              errors.email
                ? "border-[var(--danger)] focus:border-[var(--danger)] focus:ring-[var(--danger)]"
                : ""
            }`}
          />
        </FormField>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
        <FormField
          id="register-password"
          label="Password"
          required
          labelVariant="sentence"
          showRequiredMark={false}
          error={errors.password}
        >
          <PasswordInput
            id="register-password"
            name="password"
            value={password}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            disabled={isSubmitting}
            hasError={Boolean(errors.password)}
            describedBy={errors.password ? "register-password-error" : undefined}
            onChange={(next) => {
              setPassword(next);
              setErrors((prev) => ({
                ...prev,
                password: prev.password ? validateStrongPassword(next) : null,
                confirmPassword: confirmPassword
                  ? validateConfirmPassword(next, confirmPassword)
                  : prev.confirmPassword,
              }));
            }}
            onBlur={() =>
              setErrors((prev) => ({
                ...prev,
                password: validateStrongPassword(password),
              }))
            }
          />
        </FormField>

        <FormField
          id="register-confirm-password"
          label="Confirm password"
          required
          labelVariant="sentence"
          showRequiredMark={false}
          error={errors.confirmPassword}
        >
          <PasswordInput
            id="register-confirm-password"
            name="confirmPassword"
            value={confirmPassword}
            autoComplete="new-password"
            placeholder="Re-enter your password"
            disabled={isSubmitting}
            hasError={Boolean(errors.confirmPassword)}
            describedBy={
              errors.confirmPassword
                ? "register-confirm-password-error"
                : undefined
            }
            onChange={(next) => {
              setConfirmPassword(next);
              if (errors.confirmPassword || next.length > 0) {
                setErrors((prev) => ({
                  ...prev,
                  confirmPassword: validateConfirmPassword(password, next),
                }));
              }
            }}
            onBlur={() =>
              setErrors((prev) => ({
                ...prev,
                confirmPassword: validateConfirmPassword(
                  password,
                  confirmPassword
                ),
              }))
            }
          />
        </FormField>

        {password.length > 0 && (
          <div className="sm:col-span-2">
            <PasswordStrengthMeter password={password} />
          </div>
        )}
      </div>

      {/* Terms Acceptance Checkbox matching Flutter & Mockup */}
      <div className="space-y-1.5 pt-0.5">
        <label className="flex cursor-pointer items-center gap-2.5 text-xs leading-relaxed text-[var(--d2-muted)]">
          <input
            type="checkbox"
            checked={acceptedTerms}
            disabled={isSubmitting}
            onChange={(e) => {
              const checked = e.target.checked;
              setAcceptedTerms(checked);
              if (checked && errors.terms) {
                setErrors((prev) => ({ ...prev, terms: null }));
              }
            }}
            className="h-4 w-4 shrink-0 rounded border-[var(--d2-hairline)] accent-[var(--d2-ink)] focus:ring-[var(--d2-blue)]"
          />
          <span>
            By signing up, you agree to our{" "}
            <Link
              href="/terms"
              className="font-medium text-[var(--d2-ink)] underline underline-offset-2 hover:opacity-80"
            >
              Terms
            </Link>{" "}
            and{" "}
            <Link
              href="/privacy-policy"
              className="font-medium text-[var(--d2-ink)] underline underline-offset-2 hover:opacity-80"
            >
              Privacy Policy
            </Link>
            .
          </span>
        </label>
        {errors.terms && (
          <p role="alert" className="text-xs font-bold text-[var(--danger)]">
            {errors.terms}
          </p>
        )}
      </div>

      <div className="pt-1">
        <SubmitButton
          isLoading={isSubmitting}
          loadingText="Creating account..."
        >
          Create account
        </SubmitButton>
      </div>

      {showMockNotice && (
        <p className="text-center text-[11px] text-[var(--d2-muted)]">
          Frontend Demo Mode: Accounts use local browser auth until backend
          endpoints go live.
        </p>
      )}
    </form>
  );
}
