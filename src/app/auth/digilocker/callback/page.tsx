"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { StatusBanner } from "@/components/auth/StatusBanner";
import { SecurityLayout } from "@/components/security/SecurityLayout";
import {
  clearDigiLockerTransaction,
  readDigiLockerTransaction,
} from "@/lib/security/digilockerPkce";
import {
  SecurityServiceError,
  securityService,
  type DigiLockerExchangeResponse,
} from "@/services/security/securityService";

function DigiLockerCallbackContent() {
  const searchParams = useSearchParams();
  const [status, setStatus] = useState<"loading" | "verified" | "error">(
    "loading"
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<DigiLockerExchangeResponse | null>(null);

  useEffect(() => {
    let active = true;

    async function handleCallback() {
      const code = searchParams.get("code");
      const state = searchParams.get("state");
      const error = searchParams.get("error");
      const callbackStatus = searchParams.get("status");

      if (error || callbackStatus === "cancelled" || !code || !state) {
        clearDigiLockerTransaction();
        if (active) {
          setStatus("error");
          setErrorMessage(
            "Authorization cancelled or timed out. Please try again."
          );
        }
        return;
      }

      const storedTx = readDigiLockerTransaction();
      if (!storedTx || storedTx.state !== state) {
        clearDigiLockerTransaction();
        if (active) {
          setStatus("error");
          setErrorMessage(
            "Security state mismatch (CSRF check failed). Please restart DigiLocker verification."
          );
        }
        return;
      }

      try {
        const exchange = await securityService.exchangeDigiLocker({
          code,
          state,
          codeVerifier: storedTx.codeVerifier,
          docType: storedTx.docType,
        });
        clearDigiLockerTransaction();
        if (active) {
          setResult(exchange);
          setStatus("verified");
        }
      } catch (err) {
        clearDigiLockerTransaction();
        if (active) {
          setStatus("error");
          setErrorMessage(
            err instanceof SecurityServiceError
              ? err.message
              : "Authorization cancelled or timed out. Please try again."
          );
        }
      }
    }

    void handleCallback();
    return () => {
      active = false;
    };
  }, [searchParams]);

  return (
    <SecurityLayout
      title="DigiLocker Verification"
      subtitle="Completing your India DigiLocker consent authorization."
      backHref="/security-check"
    >
      {status === "loading" && (
        <div className="space-y-4 rounded-[22px] border border-[var(--line)] bg-white p-6 text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-[var(--line)] border-t-[var(--ink)]" />
          <p className="text-sm font-bold text-[var(--ink)]">
            Verifying DigiLocker authorization...
          </p>
          <p className="text-xs text-[var(--muted)]">
            Validating CSRF state and exchanging consent code.
          </p>
        </div>
      )}

      {status === "error" && (
        <div className="space-y-5">
          <StatusBanner
            variant="error"
            title="DigiLocker Authorization Incomplete"
            message={
              errorMessage ??
              "Authorization cancelled or timed out. Please try again."
            }
          />
          <Link
            href="/security-check"
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-[var(--ink)] px-5 py-2.5 text-sm font-bold text-white hover:bg-[var(--ink)]"
          >
            Return to Security Check
          </Link>
        </div>
      )}

      {status === "verified" && result && (
        <div className="space-y-5">
          <div className="rounded-[22px] border border-emerald-200 bg-emerald-50 p-5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-bold text-emerald-800 shadow-sm">
              <span aria-hidden="true">✓</span>
              <span>DigiLocker Verified</span>
            </span>
            <h2 className="mt-3 text-lg font-bold text-[var(--ink)]">
              Identity Verified via DigiLocker
            </h2>
            <p className="mt-1 text-xs text-[var(--muted)]">{result.message}</p>
            <dl className="mt-4 space-y-1.5 text-xs text-[var(--ink)]">
              <div className="flex justify-between">
                <dt className="text-[var(--muted)]">Document</dt>
                <dd className="font-bold">{result.verifiedDocType}</dd>
              </div>
              {result.verifiedName && (
                <div className="flex justify-between">
                  <dt className="text-[var(--muted)]">Account</dt>
                  <dd className="font-bold">{result.verifiedName}</dd>
                </div>
              )}
              <div className="flex justify-between">
                <dt className="text-[var(--muted)]">Verified At</dt>
                <dd className="font-bold">
                  {new Date(result.verifiedAt).toLocaleString()}
                </dd>
              </div>
            </dl>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href="/security-check"
              className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl border border-[var(--line)] bg-[var(--sage)] px-4 py-2.5 text-sm font-bold text-[var(--ink)] hover:bg-[var(--line)]"
            >
              Security Check Overview
            </Link>
            <Link
              href="/onboarding/personal-info"
              className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-xl bg-[var(--ink)] px-4 py-2.5 text-sm font-bold text-white hover:bg-[var(--ink)]"
            >
              Continue to Onboarding
            </Link>
          </div>
        </div>
      )}
    </SecurityLayout>
  );
}

export default function DigiLockerCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[100dvh] items-center justify-center bg-[var(--sage)] p-6 text-sm font-bold text-[var(--ink)]">
          Loading DigiLocker verification...
        </div>
      }
    >
      <DigiLockerCallbackContent />
    </Suspense>
  );
}
