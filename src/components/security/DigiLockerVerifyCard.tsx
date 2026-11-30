"use client";

import React, { useState } from "react";
import { StatusBanner } from "@/components/auth/StatusBanner";
import {
  generateDigiLockerState,
  generatePkcePair,
  saveDigiLockerTransaction,
} from "@/lib/security/digilockerPkce";
import {
  SecurityServiceError,
  securityService,
  type DigiLockerDocType,
} from "@/services/security/securityService";

interface DigiLockerVerifyCardProps {
  isVerified?: boolean;
  verifiedDocType?: DigiLockerDocType;
  verifiedAt?: string;
  onVerifiedSuccess?: () => void;
}

const DIGILOCKER_DOC_OPTIONS: {
  id: DigiLockerDocType;
  label: string;
  description: string;
}[] = [
  {
    id: "PAN",
    label: "PAN Card",
    description: "Income Tax Department verified PAN record",
  },
  {
    id: "DRIVING_LICENCE",
    label: "Driving Licence",
    description: "Ministry of Road Transport & Highways record",
  },
  {
    id: "DIGILOCKER_ID",
    label: "DigiLocker Verified Identity",
    description: "Official DigiLocker KYC profile assertion",
  },
];

export function DigiLockerVerifyCard({
  isVerified = false,
  verifiedDocType,
  verifiedAt,
  onVerifiedSuccess,
}: DigiLockerVerifyCardProps) {
  const [selectedDoc, setSelectedDoc] = useState<DigiLockerDocType>(
    verifiedDocType ?? "PAN"
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [demoVerified, setDemoVerified] = useState(isVerified);

  const handleConnectDigiLocker = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);

    try {
      const state = generateDigiLockerState();
      const { codeVerifier, codeChallenge } = await generatePkcePair();
      saveDigiLockerTransaction({
        state,
        codeVerifier,
        docType: selectedDoc,
        createdAt: Date.now(),
      });

      const redirectUri = `${window.location.origin}/auth/digilocker/callback`;
      const res = await securityService.initiateDigiLocker({
        docType: selectedDoc,
        redirectUri,
        codeChallenge,
        state,
      });

      window.location.assign(res.authorizationUrl);
    } catch (err) {
      setError(
        err instanceof SecurityServiceError
          ? err.message
          : "Unable to initiate DigiLocker authorization. Please try again."
      );
      setBusy(false);
    }
  };

  const handleDemoSimulate = async () => {
    if (busy) return;
    setBusy(true);
    setError(null);

    try {
      const state = generateDigiLockerState();
      const { codeVerifier } = await generatePkcePair();
      await securityService.exchangeDigiLocker({
        code: `demo_consent_${Date.now()}`,
        state,
        codeVerifier,
        docType: selectedDoc,
      });
      setDemoVerified(true);
      onVerifiedSuccess?.();
    } catch (err) {
      setError(
        err instanceof SecurityServiceError
          ? err.message
          : "Could not simulate DigiLocker verification."
      );
    } finally {
      setBusy(false);
    }
  };

  const verifiedState = isVerified || demoVerified;

  return (
    <div className="rounded-[22px] border border-[#E5E4DF] bg-white p-5 font-helvetica shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E5F0F8] px-3 py-1 text-[11px] font-bold text-[#18191B]">
            <span>🇮🇳</span>
            <span>Official India Verification</span>
          </span>
          <h3 className="mt-2.5 text-lg font-bold text-[#18191B]">
            Verify with DigiLocker (India)
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#5C6066]">
            Fast, paperless identity verification via DigiLocker OAuth 2.0 consent.
          </p>
        </div>

        {verifiedState && (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-bold text-emerald-800">
            <span aria-hidden="true">✓</span>
            <span>DigiLocker Verified</span>
          </span>
        )}
      </div>

      {error && (
        <div className="mt-4">
          <StatusBanner variant="error" message={error} />
        </div>
      )}

      {verifiedState ? (
        <div className="mt-4 rounded-2xl border border-[#E5E4DF] bg-[#F5F4F0] p-4 text-xs text-[#18191B]">
          <p className="font-bold">
            Document verified:{" "}
            {DIGILOCKER_DOC_OPTIONS.find((d) => d.id === (verifiedDocType ?? selectedDoc))
              ?.label ?? "DigiLocker ID"}
          </p>
          {verifiedAt && (
            <p className="mt-1 text-[#5C6066]">
              Verified on {new Date(verifiedAt).toLocaleString()}
            </p>
          )}
        </div>
      ) : (
        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {DIGILOCKER_DOC_OPTIONS.map((opt) => {
              const active = selectedDoc === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={busy}
                  onClick={() => setSelectedDoc(opt.id)}
                  className={`flex flex-col justify-between rounded-[16px] border p-4 text-left transition-colors ${
                    active
                      ? "border-[#1A5FD9] bg-[#E6EFF5]"
                      : "border-[#E5E0E5] bg-[#F8F8F3] hover:border-[#1A5FD9]/50"
                  }`}
                >
                  <p className="text-[13px] font-bold text-[#2A2230]">{opt.label}</p>
                  <p className="mt-1 text-[12px] leading-relaxed text-[#6E6570]">
                    {opt.description}
                  </p>
                </button>
              );
            })}
          </div>

          <div className="rounded-[16px] border border-[#CFE0EC] bg-[#E6EFF5] px-4 py-3 text-[12px] leading-relaxed text-[#2A2230]">
            <strong className="font-bold">Consent Notice:</strong> You will authorize
            sharing only your selected verification document on DigiLocker. Date² never
            receives your DigiLocker password, and you can revoke access anytime.
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleConnectDigiLocker()}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full bg-[#1A5FD9] px-5 py-2.5 text-center text-[14px] font-bold leading-snug text-white transition-colors hover:bg-[#1552BF] disabled:opacity-50"
            >
              {busy ? "Connecting..." : "Connect DigiLocker"}
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() => void handleDemoSimulate()}
              className="inline-flex min-h-[44px] flex-1 items-center justify-center rounded-full border border-[#E5E0E5] bg-[#F8F8F3] px-5 py-2.5 text-center text-[13px] font-bold leading-snug text-[#2A2230] transition-colors hover:bg-[#EFEAF0] disabled:opacity-50"
            >
              Local Demo Mode: Simulate DigiLocker Consent
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
