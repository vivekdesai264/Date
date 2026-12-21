"use client";

import React, { useEffect, useMemo, useState } from "react";
import { StatusBanner } from "@/components/auth/StatusBanner";
import { COUNTRIES } from "@/lib/security/countries";
import {
  SecurityServiceError,
  securityService,
  type DigiLockerDocType,
  type GlobalIdDocType,
  type VerificationProvider,
} from "@/services/security/securityService";
import { CountrySelect } from "./CountrySelect";
import { DigiLockerVerifyCard } from "./DigiLockerVerifyCard";

interface CountryVerificationRouterProps {
  initialCountry?: string;
  isVerified?: boolean;
  verificationProvider?: VerificationProvider;
  verifiedDocType?: DigiLockerDocType | GlobalIdDocType;
  verifiedAt?: string;
  onVerifiedSuccess?: () => void;
}

const GLOBAL_ID_DOC_OPTIONS: {
  id: GlobalIdDocType;
  label: string;
  description: string;
}[] = [
  {
    id: "PASSPORT",
    label: "Passport",
    description: "International biometric or machine-readable passport",
  },
  {
    id: "NATIONAL_ID",
    label: "National ID Card",
    description: "Government-issued national identity or eID card",
  },
  {
    id: "DRIVERS_LICENSE",
    label: "Driver's License",
    description: "Official state or regional driving permit",
  },
];

export function CountryVerificationRouter({
  initialCountry = "IN",
  isVerified = false,
  verificationProvider,
  verifiedDocType,
  verifiedAt,
  onVerifiedSuccess,
}: CountryVerificationRouterProps) {
  const [countryCode, setCountryCode] = useState(initialCountry || "IN");
  const [globalDocType, setGlobalDocType] = useState<GlobalIdDocType>("PASSPORT");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [demoVerifiedCountry, setDemoVerifiedCountry] = useState<string | null>(
    null
  );

  useEffect(() => {
    if (initialCountry) {
      setCountryCode(initialCountry);
    }
  }, [initialCountry]);

  const selectedCountry = useMemo(
    () => COUNTRIES.find((c) => c.code === countryCode),
    [countryCode]
  );
  const countryName = selectedCountry?.name ?? countryCode;

  const handleStartGlobalId = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);

    try {
      const redirectUri = `${window.location.origin}/security-check`;
      const initiated = await securityService.initiateGlobalId({
        countryCode,
        docType: globalDocType,
        redirectUri,
      });

      if (initiated.isMockResponse) {
        await securityService.completeGlobalId({
          countryCode,
          docType: globalDocType,
          sessionToken: initiated.sessionToken,
        });
        setDemoVerifiedCountry(countryCode);
        onVerifiedSuccess?.();
      } else {
        window.location.assign(initiated.verificationUrl);
      }
    } catch (err) {
      setError(
        err instanceof SecurityServiceError
          ? err.message
          : "Unable to start Global ID verification. Please try again."
      );
    } finally {
      setBusy(false);
    }
  };

  const handleSimulateGlobalId = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);

    try {
      await securityService.completeGlobalId({
        countryCode,
        docType: globalDocType,
        sessionToken: `demo-gid-${Date.now()}`,
      });
      setDemoVerifiedCountry(countryCode);
      onVerifiedSuccess?.();
    } catch (err) {
      setError(
        err instanceof SecurityServiceError
          ? err.message
          : "Could not simulate Global ID verification."
      );
    } finally {
      setBusy(false);
    }
  };

  const isIndia = countryCode === "IN";
  const isIndiaVerified =
    isVerified &&
    (verificationProvider === "digilocker" || initialCountry === "IN");
  const isGlobalVerified =
    (isVerified && !isIndia && verificationProvider === "global_id") ||
    demoVerifiedCountry === countryCode;

  return (
    <div className="space-y-4 font-helvetica">
      <div className="rounded-[22px] border border-[var(--line)] bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-md">
            <p className="text-[11px] font-bold uppercase tracking-[0.11em] text-[var(--muted)]">
              Country-Aware Document Verification
            </p>
            <h3 className="mt-1 text-base font-bold text-[var(--ink)]">
              Choose your issuing country
            </h3>
            <p className="mt-0.5 text-xs text-[var(--muted)]">
              India uses DigiLocker OAuth consent; all other countries use our unified Global ID flow.
            </p>
          </div>
          <div className="w-full sm:w-64">
            <label
              htmlFor="security-country-router"
              className="mb-1.5 block text-xs font-bold text-[var(--ink)]"
            >
              Issuing Country
            </label>
            <CountrySelect
              id="security-country-router"
              value={countryCode}
              onChange={(next) => {
                setCountryCode(next);
                setError(null);
              }}
            />
          </div>
        </div>
      </div>

      {isIndia ? (
        <DigiLockerVerifyCard
          isVerified={isIndiaVerified}
          verifiedDocType={
            verifiedDocType === "PAN" ||
            verifiedDocType === "DRIVING_LICENCE" ||
            verifiedDocType === "DIGILOCKER_ID"
              ? verifiedDocType
              : undefined
          }
          verifiedAt={verifiedAt}
          onVerifiedSuccess={onVerifiedSuccess}
        />
      ) : (
        <div className="rounded-[22px] border border-[var(--line)] bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--sage)] px-3 py-1 text-[11px] font-bold text-[var(--ink)]">
                <span>🌍</span>
                <span>Global ID Verification • {countryName}</span>
              </span>
              <h3 className="mt-2.5 text-lg font-bold text-[var(--ink)]">
                Verify with Global ID ({countryName})
              </h3>
              <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
                Guided identity check supporting international passports, national eIDs, and driver&apos;s licenses.
              </p>
            </div>

            {isGlobalVerified && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--lime)] px-3 py-1 text-xs font-bold text-[var(--ink)]">
                <span aria-hidden="true">✓</span>
                <span>ID Verified • {countryName}</span>
              </span>
            )}
          </div>

          {error && (
            <div className="mt-4">
              <StatusBanner variant="error" message={error} />
            </div>
          )}

          {isGlobalVerified ? (
            <div className="mt-4 rounded-2xl border border-[var(--line)] bg-[var(--sage)] p-4 text-xs text-[var(--ink)]">
              <p className="font-bold">
                Document verified:{" "}
                {GLOBAL_ID_DOC_OPTIONS.find((d) => d.id === globalDocType)?.label ??
                  "Government ID"}{" "}
                ({countryName})
              </p>
              {verifiedAt && (
                <p className="mt-1 text-[var(--muted)]">
                  Verified on {new Date(verifiedAt).toLocaleString()}
                </p>
              )}
            </div>
          ) : (
            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                {GLOBAL_ID_DOC_OPTIONS.map((opt) => {
                  const active = globalDocType === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={busy}
                      onClick={() => setGlobalDocType(opt.id)}
                      className={`rounded-2xl border p-3 text-left transition-colors ${
                        active
                          ? "border-[var(--ink)] bg-[var(--sage)]"
                          : "border-[var(--line)] bg-[var(--sage)] hover:bg-[var(--sage)]"
                      }`}
                    >
                      <p className="text-xs font-bold text-[var(--ink)]">
                        {opt.label}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--muted)]">
                        {opt.description}
                      </p>
                    </button>
                  );
                })}
              </div>

              <div className="rounded-2xl border border-[var(--line)] bg-[var(--sage)] px-4 py-3 text-xs leading-relaxed text-[var(--ink)]">
                <strong className="font-bold">Regional Digital ID Ready:</strong>{" "}
                Compatible with hosted Global KYC sessions (Sumsub, Veriff, Persona,
                Onfido, or Stripe Identity) and regional eIDs in {countryName}.
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleStartGlobalId()}
                  className="min-h-[48px] flex-1 rounded-[10px] bg-[var(--lime)] px-4 py-2.5 text-sm font-bold text-[var(--ink)] transition-colors hover:bg-[var(--lime-hover)] disabled:bg-[var(--sage)] disabled:text-[var(--muted)]"
                >
                  {busy ? "Starting..." : "Start Global ID Verification"}
                </button>

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleSimulateGlobalId()}
                  className="min-h-[44px] rounded-xl border border-[var(--line)] bg-[var(--sage)] px-4 py-2.5 text-xs font-bold text-[var(--ink)] transition-colors hover:bg-[var(--line)] disabled:opacity-50"
                >
                  Local Demo Mode: Simulate Global ID Check
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
