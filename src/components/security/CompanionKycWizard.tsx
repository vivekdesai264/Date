"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  CheckCircle2,
  IdCard,
  Shield,
  ShieldCheck,
  Smile,
  Upload,
} from "lucide-react";
import { SecurityLayout } from "@/components/security/SecurityLayout";
import {
  pushNotificationV2,
  readCompanionKycStatusV2,
  writeCompanionKycStatusV2,
  type CompanionKycStatusV2,
} from "@/lib/v2/date2V2State";

const ID_TYPES_BY_COUNTRY: Record<string, string[]> = {
  India: ["Aadhaar Card", "Passport", "PAN Card", "Driver License"],
  "United States": ["State ID", "Passport", "Driver License"],
  "United Kingdom": ["Passport", "Driver License", "BRP Card"],
  Other: ["National ID", "Passport"],
};

export function CompanionKycWizard() {
  const [step, setStep] = useState<0 | 1 | 2 | 3>(0);
  const [kycStatus, setKycStatus] = useState<CompanionKycStatusV2>({
    status: "not_started",
  });

  const [country, setCountry] = useState<string>("India");
  const [idType, setIdType] = useState<string>("Aadhaar Card");
  const [fullName, setFullName] = useState("");
  const [docNumber, setDocNumber] = useState("");
  const [docCapturedName, setDocCapturedName] = useState<string | null>(null);
  const [docError, setDocError] = useState<string | null>(null);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [selfieVerified, setSelfieVerified] = useState(false);
  const [clearanceChecked, setClearanceChecked] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const stopCamera = () => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraOpen(false);
  };

  useEffect(() => {
    setKycStatus(readCompanionKycStatusV2());
    return () => {
      stopCamera();
    };
  }, []);

  useEffect(() => {
    if (step !== 2) {
      stopCamera();
    }
  }, [step]);

  const handleOpenCameraOnTap = async () => {
    setCameraError(null);
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setCameraError(
        "Camera preview is unavailable in this browser. Confirm Demo liveness below."
      );
      return;
    }
    try {
      stopCamera();
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user" },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          void videoRef.current.play();
        }
      }, 40);
    } catch {
      stopCamera();
      setCameraError(
        "Camera permission denied or no camera detected. You can still test the Demo review status."
      );
    }
  };

  const handleIdFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDocCapturedName(file.name);
    setDocError(null);
    e.target.value = "";
  };

  const handleNextFromDoc = () => {
    if (!fullName.trim()) {
      setDocError("Enter your legal full name.");
      return;
    }
    if (docNumber.trim().length < 4) {
      setDocError("Enter at least the last 4 characters of your document ID.");
      return;
    }
    if (!docCapturedName) {
      setDocError("Upload or capture a document file before continuing.");
      return;
    }
    setDocError(null);
    setStep(2);
  };

  const handleSubmitDemoReview = () => {
    if (!clearanceChecked) return;
    const referenceId = `CKYC-${Date.now().toString().slice(-6)}`;
    const next: CompanionKycStatusV2 = {
      status: "demo_review",
      referenceId,
      country,
      idType,
      submittedAt: new Date().toISOString(),
    };
    writeCompanionKycStatusV2(next);
    // Wipe volatile doc inputs immediately; never persist raw ID numbers or images
    setDocNumber("");
    setDocCapturedName(null);
    stopCamera();
    setKycStatus(next);
    pushNotificationV2({
      id: `notif-ckyc-${referenceId}`,
      title: "Companion KYC set to Demo review",
      message: `Reference ${referenceId} (${country} · ${idType}). ID numbers and images were discarded safely.`,
      category: "safety",
      href: "/security-check/companion-kyc",
    });
    setStep(3);
  };

  return (
    <SecurityLayout
      backHref="/companions"
      title="Companion KYC Verification"
      subtitle="Independent Trust & Safety verification (Demo review — ID images & numbers are never stored)."
    >
      <div className="space-y-6">
        <div className="space-y-2">
          <div className="grid grid-cols-4 gap-1.5">
            {[0, 1, 2, 3].map((idx) => (
              <div
                key={idx}
                className={`h-1 rounded-full ${
                  step >= idx ? "bg-[var(--lime)]" : "bg-[var(--line)]"
                }`}
              />
            ))}
          </div>
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.08em]">
            <span className="text-[var(--muted)]">
              COMPANION KYC · DEMO REVIEW
            </span>
            <span className="text-[var(--blue)]">0{step + 1} / 04</span>
          </div>
        </div>

        {kycStatus.status === "demo_review" && step === 0 && (
          <div className="rounded-[16px] border border-[var(--line)] bg-[var(--lime-soft)] p-4 text-xs">
            <p className="font-bold text-[var(--ink)]">
              Current Status: Demo review ({kycStatus.referenceId})
            </p>
            <p className="mt-1 text-[var(--muted)]">
              {kycStatus.country} · {kycStatus.idType}. You can re-run the Demo flow below anytime.
            </p>
          </div>
        )}

        {step === 0 && (
          <div className="space-y-5">
            <div className="rounded-[20px] border border-[var(--line)] bg-[var(--lime-soft)] p-5 text-[var(--ink)]">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[var(--lime)] text-[var(--ink)]">
                  <Shield className="h-5 w-5" />
                </div>
                <h2 className="text-lg font-extrabold text-[var(--ink)]">
                  Trust &amp; Safety Escrow KYC
                </h2>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-[var(--muted)]">
                ID numbers and document images remain in browser memory only during this session and are discarded immediately on submit. Only status metadata is stored locally.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              {[
                {
                  title: "1. Country & ID",
                  description: "Select ID type and capture or upload locally.",
                  icon: IdCard,
                },
                {
                  title: "2. On-Tap Selfie",
                  description: "Camera turns on only when you tap.",
                  icon: Smile,
                },
                {
                  title: "3. Demo Review",
                  description: "Affirm safety conduct; status marked Demo review.",
                  icon: ShieldCheck,
                },
              ].map((item) => {
                const Icon = item.icon;
                return (
                  <div
                    key={item.title}
                    className="rounded-[12px] border border-[var(--line)] bg-[var(--sage)] p-4"
                  >
                    <Icon className="h-5 w-5 text-[var(--ink)]" />
                    <p className="mt-2 text-sm font-bold text-[var(--ink)]">
                      {item.title}
                    </p>
                    <p className="mt-1 text-xs text-[var(--muted)]">
                      {item.description}
                    </p>
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setStep(1)}
              className="v2-btn-primary w-full"
            >
              <span>Start Companion KYC (Demo)</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="ckyc-country"
                  className="mb-1 block text-xs font-bold uppercase tracking-[0.06em] text-[var(--muted)]"
                >
                  Country
                </label>
                <select
                  id="ckyc-country"
                  value={country}
                  onChange={(e) => {
                    const nextCountry = e.target.value;
                    setCountry(nextCountry);
                    setIdType(ID_TYPES_BY_COUNTRY[nextCountry]?.[0] ?? "Passport");
                  }}
                  className="date2-input-base"
                >
                  {Object.keys(ID_TYPES_BY_COUNTRY).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label
                  htmlFor="ckyc-idtype"
                  className="mb-1 block text-xs font-bold uppercase tracking-[0.06em] text-[var(--muted)]"
                >
                  Document Type
                </label>
                <select
                  id="ckyc-idtype"
                  value={idType}
                  onChange={(e) => setIdType(e.target.value)}
                  className="date2-input-base"
                >
                  {(ID_TYPES_BY_COUNTRY[country] ?? ["Passport"]).map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <input
              type="text"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Full name as on ID"
              className="date2-input-base"
            />
            <input
              type="password"
              autoComplete="off"
              value={docNumber}
              onChange={(e) => setDocNumber(e.target.value)}
              placeholder="Document number (validated in memory, never stored)"
              className="date2-input-base"
            />

            <label className="flex min-h-[56px] cursor-pointer items-center justify-between gap-3 rounded-[14px] border border-dashed border-[var(--line)] bg-[var(--sage)] px-4 py-3 text-xs font-semibold text-[var(--ink)]">
              <span className="flex items-center gap-2">
                <Upload className="h-4 w-4 text-[var(--blue)]" />
                {docCapturedName
                  ? `Selected (in memory only): ${docCapturedName}`
                  : "Upload ID photo or PDF (not persisted)"}
              </span>
              <input
                type="file"
                accept="image/*,.pdf"
                onChange={handleIdFileSelect}
                className="sr-only"
              />
            </label>

            {docError && (
              <p className="text-xs font-semibold text-[var(--danger)]">
                {docError}
              </p>
            )}

            <div className="flex gap-2.5">
              <button
                type="button"
                onClick={() => setStep(0)}
                className="v2-btn-secondary flex-1"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </button>
              <button
                type="button"
                onClick={handleNextFromDoc}
                className="v2-btn-primary flex-1"
              >
                Continue
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="overflow-hidden rounded-[18px] border border-[var(--line)] bg-[var(--d2-dark-surface)] p-4 text-center text-[var(--d2-on-dark)]">
              {cameraOpen ? (
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="mx-auto aspect-video max-h-60 w-full rounded-[12px] object-cover"
                />
              ) : (
                <div className="py-10">
                  <Camera className="mx-auto h-10 w-10 text-[var(--lime)]" />
                  <p className="mt-2 text-sm font-semibold">
                    Camera stays off until you tap
                  </p>
                </div>
              )}
            </div>

            {cameraError && (
              <p className="text-xs font-semibold text-[var(--warning)]">
                {cameraError}
              </p>
            )}

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => void handleOpenCameraOnTap()}
                className="v2-btn-secondary flex-1"
              >
                <Camera className="h-4 w-4" />
                {cameraOpen ? "Restart Camera" : "Turn On Camera"}
              </button>
              <button
                type="button"
                onClick={() => {
                  stopCamera();
                  setSelfieVerified(true);
                }}
                className="v2-btn-primary flex-1"
              >
                <CheckCircle2 className="h-4 w-4" />
                Complete Liveness Check (Demo)
              </button>
            </div>

            {selfieVerified && (
              <div className="space-y-3 rounded-[14px] bg-[var(--lime-soft)] p-4">
                <label className="flex cursor-pointer items-start gap-2.5 text-xs font-medium text-[var(--ink)]">
                  <input
                    type="checkbox"
                    checked={clearanceChecked}
                    onChange={(e) => setClearanceChecked(e.target.checked)}
                    className="mt-0.5 h-4 w-4"
                  />
                  <span>
                    I affirm public-venue safety conduct and consent to Demo review status logging (no ID documents saved).
                  </span>
                </label>

                <button
                  type="button"
                  disabled={!clearanceChecked}
                  onClick={handleSubmitDemoReview}
                  className="v2-btn-primary w-full disabled:cursor-not-allowed disabled:opacity-50"
                >
                  Submit for Demo Review
                </button>
              </div>
            )}
          </div>
        )}

        {step === 3 && (
          <div className="space-y-5 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-[var(--lime-soft)] text-[var(--blue)]">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--blue)]">
                DEMO REVIEW SAVED
              </p>
              <h2 className="mt-1 text-xl font-bold text-[var(--ink)]">
                Companion KYC under Demo review
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[var(--muted)]">
                Reference: {kycStatus.referenceId ?? "CKYC-DEMO"}. Document numbers and photos were wiped from memory cleanly.
              </p>
            </div>
            <Link href="/companions" className="v2-btn-primary w-full">
              Return to Companions Marketplace
            </Link>
          </div>
        )}
      </div>
    </SecurityLayout>
  );
}
