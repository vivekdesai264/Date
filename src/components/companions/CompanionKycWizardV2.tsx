"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  Camera,
  CheckCircle2,
  IdCard,
  ShieldCheck,
  Upload,
} from "lucide-react";
import { OnboardingGuard } from "@/components/guards/OnboardingGuard";
import { AppShellV2 } from "@/components/v2/AppShellV2";
import {
  COUNTRIES,
  getDocumentTypesForCountry,
} from "@/lib/security/countries";
import {
  readCompanionKycStatusV2,
  submitCompanionKycDemoV2,
  type CompanionKycStatusRecordV2,
} from "@/services/companions/companionService";

export function CompanionKycWizardV2() {
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [countryCode, setCountryCode] = useState("IN");
  const [docType, setDocType] = useState("Aadhaar Card");
  const [legalName, setLegalName] = useState("");
  const [docNumber, setDocNumber] = useState("");
  const [frontFileName, setFrontFileName] = useState<string | null>(null);
  const [selfieCaptured, setSelfieCaptured] = useState(false);
  const [safetyAffirmed, setSafetyAffirmed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [kycStatus, setKycStatus] = useState<CompanionKycStatusRecordV2>({
    status: "not_started",
  });

  // Camera state — only opened when user explicitly taps
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      for (const t of streamRef.current.getTracks()) {
        t.stop();
      }
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    setKycStatus(readCompanionKycStatusV2());
    return () => {
      stopCamera();
    };
  }, []);

  const countryName =
    COUNTRIES.find((c) => c.code === countryCode)?.name ?? countryCode;
  const docTypes = getDocumentTypesForCountry(countryCode);

  const startSelfieCamera = async () => {
    setCameraError(null);
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setCameraError(
        "Camera access unavailable in this browser. You can use Demo Selfie Confirmation below."
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch {
      setCameraError(
        "Camera permission denied or unavailable. No images were saved."
      );
    }
  };

  const handleSubmit = () => {
    if (!safetyAffirmed) {
      setError("Please affirm background and safety standards before submitting.");
      return;
    }
    setError(null);
    // Security guarantee: do NOT store ID numbers or images in localStorage — store status/ref only.
    const saved = submitCompanionKycDemoV2({
      countryName,
      idType: docType,
    });
    setDocNumber("");
    setKycStatus(saved);
    setStep(4);
  };

  return (
    <OnboardingGuard requiredStage="completed">
      <AppShellV2
        activeNav="companions"
        topBarTitle="Companion KYC"
        eyebrow="COMPANION VERIFICATION · DEMO REVIEW"
        title="Companion KYC wizard"
        subtitle="Status is stored locally as Demo review. ID numbers and images are never saved."
        backHref="/companions"
      >
        <div className="mx-auto max-w-2xl space-y-5">
          {kycStatus.status !== "not_started" && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] border border-[var(--d2-hairline)] bg-[var(--d2-pale-lime)] px-4 py-3 text-xs text-[var(--d2-pale-lime-ink)]">
              <span>
                <strong>Demo review status:</strong> {kycStatus.status} (
                {kycStatus.referenceId ?? "ref pending"})
              </span>
              <span className="font-semibold">
                {kycStatus.countryName} · {kycStatus.idType}
              </span>
            </div>
          )}

          {error && (
            <div className="rounded-[12px] border border-[var(--d2-danger)] bg-[var(--d2-danger-soft)] px-4 py-2.5 text-xs font-semibold text-[var(--d2-danger)]">
              {error}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4 rounded-[22px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-6">
              <div className="flex items-center gap-3">
                <IdCard className="h-6 w-6 text-[var(--d2-blue)]" />
                <h2 className="text-lg font-bold text-[var(--d2-ink)]">
                  Step 1: Companion Eligibility
                </h2>
              </div>
              <p className="text-xs leading-relaxed text-[var(--d2-muted)]">
                To list yourself on the Platonic Companion Marketplace, provide an
                ID type, capture a quick selfie preview, and affirm public-venue
                safety standards. In Demo mode, ID images and numbers stay in
                memory only and are cleared on submit.
              </p>
              <button
                type="button"
                onClick={() => setStep(2)}
                className="flex min-h-[46px] w-full items-center justify-center rounded-[12px] bg-[var(--d2-lime)] text-xs font-bold text-[var(--d2-ink-on-lime)]"
              >
                Start KYC (Demo review)
              </button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-4 rounded-[22px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-6">
              <h2 className="text-lg font-bold text-[var(--d2-ink)]">
                Step 2: Government ID Details
              </h2>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Country
                  </label>
                  <select
                    value={countryCode}
                    onChange={(e) => {
                      const code = e.target.value;
                      setCountryCode(code);
                      const firstDoc = getDocumentTypesForCountry(code)[0];
                      if (firstDoc) setDocType(firstDoc.label);
                    }}
                    className="date2-input-base"
                  >
                    {COUNTRIES.slice(0, 12).map((c) => (
                      <option key={c.code} value={c.code}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    Document Type
                  </label>
                  <select
                    value={docType}
                    onChange={(e) => setDocType(e.target.value)}
                    className="date2-input-base"
                  >
                    {docTypes.map((d) => (
                      <option key={d.id} value={d.label}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <input
                type="text"
                value={legalName}
                onChange={(e) => setLegalName(e.target.value)}
                placeholder="Legal Full Name (not saved to localStorage)"
                className="date2-input-base"
              />
              <input
                type="text"
                value={docNumber}
                onChange={(e) => setDocNumber(e.target.value)}
                placeholder="Document reference / number (volatile only, never persisted)"
                className="date2-input-base"
              />

              <label className="flex min-h-[48px] cursor-pointer items-center justify-center gap-2 rounded-[12px] border border-dashed border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-4 text-xs font-semibold text-[var(--d2-ink)]">
                <Upload className="h-4 w-4" />
                <span>
                  {frontFileName
                    ? `Selected (volatile): ${frontFileName}`
                    : "Choose ID photo or PDF (optional in demo)"}
                </span>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    setFrontFileName(f ? f.name : null);
                  }}
                />
              </label>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="v2-btn-secondary flex-1"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (!legalName.trim() || docNumber.trim().length < 4) {
                      setError(
                        "Enter legal name and at least 4 characters for document validation."
                      );
                      return;
                    }
                    setError(null);
                    setStep(3);
                  }}
                  className="flex min-h-[46px] flex-1 items-center justify-center rounded-[12px] bg-[var(--d2-lime)] text-xs font-bold text-[var(--d2-ink-on-lime)]"
                >
                  Continue to Live Selfie
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-4 rounded-[22px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-6">
              <h2 className="text-lg font-bold text-[var(--d2-ink)]">
                Step 3: Liveness Selfie &amp; Safety Affirmation
              </h2>
              <div className="overflow-hidden rounded-[16px] bg-[var(--d2-dark-surface)] p-4 text-center text-[var(--d2-on-dark)]">
                {cameraActive ? (
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="mx-auto max-h-60 rounded-[12px] object-cover"
                  />
                ) : (
                  <p className="py-8 text-xs opacity-80">
                    Camera stays off until you tap Start Camera.
                  </p>
                )}
              </div>
              {cameraError && (
                <p className="text-xs font-semibold text-[var(--d2-warning)]">
                  {cameraError}
                </p>
              )}

              <div className="flex flex-wrap gap-2">
                {!cameraActive ? (
                  <button
                    type="button"
                    onClick={() => void startSelfieCamera()}
                    className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-[10px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] px-3 text-xs font-semibold"
                  >
                    <Camera className="h-4 w-4" />
                    <span>Start Camera</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      stopCamera();
                      setSelfieCaptured(true);
                    }}
                    className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-[10px] bg-[var(--d2-lime)] px-3 text-xs font-bold text-[var(--d2-ink-on-lime)]"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Capture &amp; Stop Camera</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    setSelfieCaptured(true);
                  }}
                  className="min-h-[42px] rounded-[10px] border border-[var(--d2-hairline)] px-3 text-xs font-semibold"
                >
                  {selfieCaptured ? "Selfie Ready ✓" : "Complete Demo Selfie"}
                </button>
              </div>

              <label className="flex cursor-pointer items-start gap-2.5 rounded-[12px] border border-[var(--d2-hairline)] bg-[var(--d2-muted-fill)] p-3.5 text-xs">
                <input
                  type="checkbox"
                  checked={safetyAffirmed}
                  onChange={(e) => setSafetyAffirmed(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-[var(--d2-ink)]"
                />
                <span>
                  I affirm that Companion listings are strictly platonic, limited
                  to public venues, and follow Date² safety guidelines.
                </span>
              </label>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    setStep(2);
                  }}
                  className="v2-btn-secondary flex-1"
                >
                  Back
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  className="flex min-h-[46px] flex-1 items-center justify-center gap-1.5 rounded-[12px] bg-[var(--d2-lime)] text-xs font-bold text-[var(--d2-ink-on-lime)]"
                >
                  <ShieldCheck className="h-4 w-4" />
                  <span>Submit for Demo review</span>
                </button>
              </div>
            </div>
          )}

          {step === 4 && (
            <div className="space-y-4 rounded-[22px] border border-[var(--d2-hairline)] bg-[var(--d2-card)] p-6 text-center">
              <CheckCircle2 className="mx-auto h-10 w-10 text-[var(--d2-blue)]" />
              <h2 className="text-lg font-bold text-[var(--d2-ink)]">
                Submitted · Demo review
              </h2>
              <p className="text-xs text-[var(--d2-muted)]">
                Reference <strong>{kycStatus.referenceId}</strong> saved locally.
                ID numbers and uploaded media were discarded from memory and never
                written to storage.
              </p>
              <Link href="/companions" className="v2-btn-primary inline-flex">
                Return to Companion Marketplace
              </Link>
            </div>
          )}
        </div>
      </AppShellV2>
    </OnboardingGuard>
  );
}
