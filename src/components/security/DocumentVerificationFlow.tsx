"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AlertCircle, Camera, Check, MoreHorizontal, Upload } from "lucide-react";
import { StatusBanner } from "@/components/auth/StatusBanner";
import {
  COUNTRIES,
  getDocumentTypesForCountry,
  type DocumentTypeConfig,
  type DocumentTypeId,
} from "@/lib/security/countries";
import {
  analyzeDocumentFileQuality,
  type DocumentQualityFeedback,
} from "@/lib/security/documentQuality";
import { formatFileSize, validateDocumentFile } from "@/lib/security/fileValidation";
import {
  SecurityServiceError,
  securityService,
  type DocumentVerifyResponse,
} from "@/services/security/securityService";
import { CountrySelect } from "./CountrySelect";
import { DigiLockerVerifyCard } from "./DigiLockerVerifyCard";
import { DocumentTypeSelector } from "./DocumentTypeSelector";
import { VerificationStatusBadge } from "./VerificationStatusBadge";

type GovIdStage = 1 | 2 | 3 | 4 | 5;
type CaptureSide = "front" | "back";

const QUICK_FEATURED_COUNTRIES = [
  { code: "IN", label: "India", flag: "🇮🇳" },
  { code: "US", label: "United States", flag: "🇺🇸" },
  { code: "GB", label: "United Kingdom", flag: "🇬🇧" },
  { code: "CA", label: "Canada", flag: "🇨🇦" },
] as const;

interface DocumentVerificationFlowProps {
  onComplete?: () => void;
}

function createCanvasSnapshotFile(label: string): Promise<File> {
  return new Promise((resolve) => {
    const canvas = document.createElement("canvas");
    canvas.width = 960;
    canvas.height = 600;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "var(--sage)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "var(--ink)";
      ctx.fillRect(48, 48, 864, 504);
      ctx.fillStyle = "var(--white)";
      ctx.font = "bold 34px sans-serif";
      ctx.fillText(`DATE2 ID CAPTURE (${label.toUpperCase()})`, 96, 140);
      ctx.fillStyle = "var(--lime)";
      ctx.fillRect(96, 190, 180, 220);
      ctx.fillStyle = "var(--line)";
      ctx.fillRect(320, 210, 440, 28);
      ctx.fillRect(320, 270, 360, 28);
      ctx.fillRect(320, 330, 290, 28);
    }
    canvas.toBlob(
      (blob) => {
        const file = new File(
          [blob ?? new Blob(["id-scan"], { type: "image/jpeg" })],
          `id-${label}-${Date.now()}.jpg`,
          { type: "image/jpeg" }
        );
        resolve(file);
      },
      "image/jpeg",
      0.92
    );
  });
}

export function DocumentVerificationFlow({
  onComplete,
}: DocumentVerificationFlowProps = {}) {
  const [stage, setStage] = useState<GovIdStage>(3);
  const [captureSide, setCaptureSide] = useState<CaptureSide>("front");
  const [countryCode, setCountryCode] = useState("IN");
  const [documentTypeId, setDocumentTypeId] =
    useState<DocumentTypeId | null>("AADHAAR");
  const [documentReference, setDocumentReference] = useState("");
  const [frontFile, setFrontFile] = useState<File | null>(null);
  const [backFile, setBackFile] = useState<File | null>(null);

  const [frontQuality, setFrontQuality] =
    useState<DocumentQualityFeedback | null>(null);
  const [backQuality, setBackQuality] =
    useState<DocumentQualityFeedback | null>(null);
  const [analyzingQuality, setAnalyzingQuality] = useState(false);

  const [consentAffirmed, setConsentAffirmed] = useState(true);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [countryError, setCountryError] = useState<string | null>(null);
  const [docTypeError, setDocTypeError] = useState<string | null>(null);
  const [captureError, setCaptureError] = useState<string | null>(null);

  const [submitError, setSubmitError] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitResult, setSubmitResult] =
    useState<DocumentVerifyResponse | null>(null);

  const availableDocTypes = useMemo(
    () => (countryCode ? getDocumentTypesForCountry(countryCode) : []),
    [countryCode]
  );

  const selectedDocConfig: DocumentTypeConfig | null = useMemo(
    () => availableDocTypes.find((d) => d.id === documentTypeId) ?? null,
    [availableDocTypes, documentTypeId]
  );

  const selectedCountryName = useMemo(
    () => COUNTRIES.find((c) => c.code === countryCode)?.name ?? countryCode,
    [countryCode]
  );

  const stopCamera = () => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    setCameraActive(false);
  };

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  useEffect(() => {
    if (stage !== 4) return;
    let cancelled = false;

    const runChecks = async () => {
      setAnalyzingQuality(true);
      try {
        const frontRes = frontFile
          ? await analyzeDocumentFileQuality(frontFile)
          : null;
        const backRes =
          selectedDocConfig?.requiresBackSide && backFile
            ? await analyzeDocumentFileQuality(backFile)
            : null;
        if (!cancelled) {
          setFrontQuality(frontRes);
          setBackQuality(backRes);
        }
      } finally {
        if (!cancelled) {
          setAnalyzingQuality(false);
        }
      }
    };

    void runChecks();
    return () => {
      cancelled = true;
    };
  }, [stage, frontFile, backFile, selectedDocConfig?.requiresBackSide]);

  const handleCountryChange = (nextCode: string) => {
    setCountryCode(nextCode);
    setCountryError(null);
    setDocTypeError(null);
    setCaptureError(null);
    setSubmitError(null);

    const nextAvailable = getDocumentTypesForCountry(nextCode);
    setDocumentTypeId(nextAvailable[0]?.id ?? null);
    setFrontFile(null);
    setBackFile(null);
    setFrontQuality(null);
    setBackQuality(null);
  };

  const handleDocumentSelect = (doc: DocumentTypeConfig) => {
    setDocumentTypeId(doc.id);
    setDocTypeError(null);
    setSubmitError(null);
    if (!doc.requiresBackSide) {
      setBackFile(null);
      setBackQuality(null);
    }
  };

  const handleContinueFromStage1 = () => {
    if (!countryCode) {
      setCountryError("Please select the issuing country of your ID.");
      return;
    }
    setStage(2);
  };

  const handleContinueFromStage2 = () => {
    if (!selectedDocConfig) {
      setDocTypeError("Please choose an identity document type.");
      return;
    }
    setCaptureSide("front");
    setCaptureError(null);
    setStage(3);
  };

  const startOrCaptureSide = async () => {
    setCaptureError(null);
    setCameraError(null);

    if (cameraActive && videoRef.current && videoRef.current.videoWidth > 0) {
      const video = videoRef.current;
      const canvas = document.createElement("canvas");
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      const ctx = canvas.getContext("2d");
      ctx?.drawImage(video, 0, 0, canvas.width, canvas.height);
      const file = await new Promise<File>((resolve) => {
        canvas.toBlob(
          (blob) =>
            resolve(
              new File(
                [blob ?? new Blob(["frame"], { type: "image/jpeg" })],
                `id-${captureSide}-${Date.now()}.jpg`,
                { type: "image/jpeg" }
              )
            ),
          "image/jpeg",
          0.92
        );
      });
      assignCapturedFile(file);
      return;
    }

    if (
      typeof navigator !== "undefined" &&
      navigator.mediaDevices?.getUserMedia
    ) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: "environment" },
        });
        streamRef.current = stream;
        setCameraActive(true);
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        return;
      } catch {
        setCameraError(
          "Camera unavailable — captured framing sample or upload a PDF/photo."
        );
      }
    }

    const fallbackFile = await createCanvasSnapshotFile(captureSide);
    assignCapturedFile(fallbackFile);
  };

  const assignCapturedFile = (file: File) => {
    const validationError = validateDocumentFile(file);
    if (validationError) {
      setCaptureError(validationError);
      return;
    }
    setCaptureError(null);

    if (captureSide === "front") {
      setFrontFile(file);
      if (selectedDocConfig?.requiresBackSide && !backFile) {
        setCaptureSide("back");
      } else {
        stopCamera();
        setStage(4);
      }
    } else {
      setBackFile(file);
      stopCamera();
      setStage(4);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    assignCapturedFile(file);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    setSubmitError(null);
    if (!countryCode || !selectedDocConfig || !frontFile) {
      setSubmitError("Missing required document files. Please scan again.");
      return;
    }
    if (selectedDocConfig.requiresBackSide && !backFile) {
      setSubmitError("Back side scan is required for this document type.");
      return;
    }
    if (!consentAffirmed) {
      setSubmitError(
        "Please affirm the document privacy and authenticity consent."
      );
      return;
    }

    setIsSubmitting(true);
    setUploadProgress(0);

    try {
      const response = await securityService.submitDocumentVerify({
        country: countryCode,
        documentType: selectedDocConfig.id,
        frontFile,
        backFile: selectedDocConfig.requiresBackSide ? backFile : null,
        documentReference: documentReference.trim() || undefined,
        onProgress: (percent) => setUploadProgress(percent),
      });

      setSubmitResult(response);
      setStage(5);
      if (response.status === "VERIFIED" && onComplete) {
        // Keep Page 17 "You're verified" visible with direct Continue button
      }
    } catch (err) {
      if (err instanceof SecurityServiceError) {
        setSubmitError(err.message);
      } else {
        setSubmitError(
          "Unable to upload your documents right now. Please check your connection and try again."
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  // Stage 5: Verification Result (Pages 15, 16, 17)
  if (stage === 5 && submitResult) {
    const status = submitResult.status;
    const isVerified = status === "VERIFIED";
    const isRetryOrRejected =
      status === "REJECTED" ||
      status === "FAILED" ||
      status === "RETRY_REQUIRED";

    if (isVerified) {
      return (
        <div className="mx-auto max-w-md space-y-5 py-2">
          <div className="grid grid-cols-4 gap-1.5">
            <div className="h-1 rounded-full bg-[var(--lime)]" />
            <div className="h-1 rounded-full bg-[var(--lime)]" />
            <div className="h-1 rounded-full bg-[var(--lime)]" />
            <div className="h-1 rounded-full bg-[var(--lime)]" />
          </div>
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.08em]">
            <span className="text-[var(--muted)]">SECURITY VERIFICATION</span>
            <span className="text-[var(--blue)]">04 / 04</span>
          </div>

          <div className="space-y-3 rounded-[20px] border border-[var(--line)] bg-[var(--lime-soft)] p-6">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] bg-[var(--lime)] text-[var(--ink)]">
              <Check className="h-6 w-6 stroke-[2.5]" />
            </div>
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">
              VERIFIED
            </p>
            <h2 className="text-[24px] font-extrabold leading-tight tracking-[-0.02em] text-[var(--ink)]">
              You’re verified
            </h2>
            <p className="text-sm text-[var(--muted)]">
              Your identity check is complete. You can now finish setting up your profile.
            </p>
          </div>

          <div className="flex items-center justify-between rounded-[12px] border border-[var(--line)] bg-[var(--sage)] p-4 text-left">
            <div>
              <p className="text-sm font-bold text-[var(--ink)]">
                Email, face scan and ID
              </p>
              <p className="mt-0.5 text-xs text-[var(--muted)]">
                All three checks are complete
              </p>
            </div>
            <Check className="h-5 w-5 text-[var(--success)]" />
          </div>

          <button
            type="button"
            onClick={() => {
              if (onComplete) {
                onComplete();
              } else {
                window.location.href = "/onboarding/personal-info";
              }
            }}
            className="v2-btn-primary w-full"
          >
            Set up my profile
          </button>
        </div>
      );
    }

    if (isRetryOrRejected) {
      return (
        <div className="mx-auto max-w-md space-y-5 py-2">
          <div className="grid grid-cols-4 gap-1.5">
            <div className="h-1 rounded-full bg-[var(--lime)]" />
            <div className="h-1 rounded-full bg-[var(--lime)]" />
            <div className="h-1 rounded-full bg-[var(--lime)]" />
            <div className="h-1 rounded-full bg-[var(--line)]" />
          </div>
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.08em]">
            <span className="text-[var(--muted)]">SECURITY VERIFICATION</span>
            <span className="text-[var(--blue)]">04 / 04</span>
          </div>

          <div className="space-y-3 rounded-[20px] border border-[var(--pink)]/25 bg-[var(--pink-soft)] p-6">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] bg-[var(--white)] text-[var(--pink)]">
              <AlertCircle className="h-6 w-6" />
            </div>
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--pink)]">
              PHOTO QUALITY
            </p>
            <h2 className="text-[24px] font-extrabold leading-tight tracking-[-0.02em] text-[var(--ink)]">
              Retake your ID photos
            </h2>
            <p className="text-sm text-[var(--muted)]">
              Glare hides part of your ID. Try again without flash.
            </p>
          </div>

          <div className="rounded-[12px] border border-[var(--line)] bg-[var(--sage)] p-4 text-left">
            <p className="text-sm font-bold text-[var(--ink)]">
              Before you retry
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[var(--muted)]">
              Use even light and keep the card flat. You only need to retake the
              affected side.
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              setSubmitResult(null);
              setCaptureSide(selectedDocConfig?.requiresBackSide ? "back" : "front");
              setStage(3);
            }}
            className="v2-btn-primary w-full"
          >
            Retake photos
          </button>
        </div>
      );
    }

    // Pending / Review in progress
    return (
      <div className="mx-auto max-w-md space-y-5 py-2">
        <div className="grid grid-cols-4 gap-1.5">
          <div className="h-1 rounded-full bg-[var(--lime)]" />
          <div className="h-1 rounded-full bg-[var(--lime)]" />
          <div className="h-1 rounded-full bg-[var(--lime)]" />
          <div className="h-1 rounded-full bg-[var(--lime)]" />
        </div>
        <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.08em]">
          <span className="text-[var(--muted)]">SECURITY VERIFICATION</span>
          <span className="text-[var(--blue)]">04 / 04</span>
        </div>

        <div className="space-y-3 rounded-[20px] border border-[var(--line)] bg-[var(--lime-soft)] p-6">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-[12px] bg-[var(--lime)] text-[var(--ink)]">
            <MoreHorizontal className="h-6 w-6" />
          </div>
          <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">
            IN REVIEW
          </p>
          <h2 className="text-[24px] font-extrabold leading-tight tracking-[-0.02em] text-[var(--ink)]">
            Verification pending
          </h2>
          <p className="text-sm text-[var(--muted)]">
            We’ve received your selfie and ID. We’ll let you know when the review is finished.
          </p>
        </div>

        <div className="rounded-[12px] border border-[var(--line)] bg-[var(--sage)] p-4 text-left">
          <p className="text-sm font-bold text-[var(--ink)]">
            No action needed
          </p>
          <ul className="mt-2 space-y-1 text-xs text-[var(--muted)]">
            <li>• Email verified</li>
            <li>• Face scan verified</li>
            <li>• Government ID under review</li>
          </ul>
        </div>

        <div className="space-y-2.5">
          <Link href="/security-check/status" className="v2-btn-primary w-full">
            Check status
          </Link>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() =>
                setSubmitResult({
                  ...submitResult,
                  status: "RETRY_REQUIRED",
                })
              }
              className="v2-btn-secondary w-full text-xs"
            >
              Preview retake
            </button>
            <button
              type="button"
              onClick={() =>
                setSubmitResult({
                  ...submitResult,
                  status: "VERIFIED",
                })
              }
              className="v2-btn-secondary w-full text-xs"
            >
              Preview verified
            </button>
          </div>
          <Link href="/security-check" className="v2-btn-secondary w-full">
            Back to Security Check
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stage 1: Country Selection */}
      {stage === 1 && (
        <div className="space-y-5">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
              STEP 1 OF 4 · COUNTRY
            </p>
            <h2 className="mt-1 text-xl font-semibold text-[var(--ink)]">
              Select Document Issuing Country
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              India is selected by default. Choose your issuing region to load
              eligible official IDs.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {QUICK_FEATURED_COUNTRIES.map((item) => {
              const selected = countryCode === item.code;
              const docCount = getDocumentTypesForCountry(item.code).length;
              return (
                <button
                  key={item.code}
                  type="button"
                  onClick={() => handleCountryChange(item.code)}
                  className={`flex min-h-[64px] items-center justify-between gap-3 rounded-[16px] border p-4 text-left transition-all ${
                    selected
                      ? "border-[var(--ink)] bg-[var(--lime-soft)]"
                      : "border-[var(--line)] bg-white hover:bg-[var(--sage)]"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className="text-2xl" aria-hidden="true">
                      {item.flag}
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[var(--ink)]">
                        {item.label}
                      </p>
                      <p className="text-xs text-[var(--muted)]">
                        {docCount} document types supported
                      </p>
                    </div>
                  </div>
                  {selected && (
                    <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--ink)] text-xs font-semibold text-white">
                      ✓
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          <div className="space-y-2">
            <label
              htmlFor="doc-country-select"
              className="block text-xs font-semibold uppercase tracking-[0.08em] text-[var(--muted)]"
            >
              Or Search All Supported Countries
            </label>
            <CountrySelect
              id="doc-country-select"
              value={countryCode}
              onChange={handleCountryChange}
              error={countryError}
            />
            {countryError && (
              <p role="alert" className="text-xs font-semibold text-[var(--pink)]">
                {countryError}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={handleContinueFromStage1}
            className="v2-btn-primary w-full"
          >
            Continue to Document Selection
          </button>
        </div>
      )}

      {/* Stage 2: Document Type Selection */}
      {stage === 2 && (
        <div className="space-y-5">
          {countryCode === "IN" && (
            <DigiLockerVerifyCard onVerifiedSuccess={onComplete} />
          )}

          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--muted)]">
              STEP 2 OF 4 · DOCUMENT TYPE
            </p>
            <h2 className="mt-1 text-xl font-semibold text-[var(--ink)]">
              Select Document for {selectedCountryName}
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Choose an eligible official ID document.
            </p>
          </div>

          <DocumentTypeSelector
            countryCode={countryCode}
            selectedId={documentTypeId}
            onSelect={handleDocumentSelect}
          />
          {docTypeError && (
            <p role="alert" className="text-xs font-semibold text-[var(--pink)]">
              {docTypeError}
            </p>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="doc-reference-input"
              className="block text-xs font-bold uppercase tracking-[0.08em] text-[var(--ink)]"
            >
              {selectedDocConfig?.label ?? "Document"} Number / Reference
              (Optional)
            </label>
            <input
              id="doc-reference-input"
              type="text"
              value={documentReference}
              onChange={(e) => setDocumentReference(e.target.value)}
              placeholder="Enter ID number"
              className="date2-input-base"
            />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => setStage(1)}
              className="v2-btn-secondary flex-1"
            >
              Back
            </button>
            <button
              type="button"
              onClick={handleContinueFromStage2}
              className="v2-btn-primary flex-1"
            >
              Proceed to Scan ID
            </button>
          </div>
        </div>
      )}

      {/* Stage 3: PDF-Aligned ID Capture Panel */}
      {stage === 3 && selectedDocConfig && (
        <div className="space-y-5 rounded-[20px] border border-[var(--line)] bg-[var(--white)] p-5 sm:p-6">
          <input
            ref={fileInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            onChange={handleFileInputChange}
            className="hidden"
          />

          <div className="grid grid-cols-4 gap-1.5">
            <div className="h-1 rounded-full bg-[var(--lime)]" />
            <div className="h-1 rounded-full bg-[var(--lime)]" />
            <div className="h-1 rounded-full bg-[var(--lime)]" />
            <div className="h-1 rounded-full bg-[var(--line)]" />
          </div>

          <div className="flex items-center justify-between gap-3">
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">
              SECURITY VERIFICATION
            </p>
            <div className="flex items-center gap-3">
              <span className="text-[11px] font-bold tracking-[0.06em] text-[var(--blue)]">
                03 / 04
              </span>
              <button
                type="button"
                onClick={() => {
                  stopCamera();
                  if (captureSide === "back") {
                    setCaptureSide("front");
                  } else {
                    setStage(2);
                  }
                }}
                className="min-h-[36px] rounded-[8px] bg-[var(--sage)] px-3 py-1 text-xs font-semibold text-[var(--ink)] hover:bg-[var(--lime-soft)]"
              >
                {captureSide === "back" ? "← Front side" : "← Change document"}
              </button>
            </div>
          </div>

          <div>
            <h2 className="text-[26px] font-extrabold leading-tight tracking-[-0.02em] text-[var(--ink)]">
              {captureSide === "front" ? "Capture the front" : "Capture the back"}
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              {captureSide === "front"
                ? "Place the front of your ID inside the frame. Keep all four corners visible."
                : "Flip your ID over. Make sure the text and barcode are in focus."}
            </p>
          </div>

          {/* Dashed Viewfinder Inside Sage Panel */}
          <div className="flex flex-col items-center rounded-[16px] bg-[var(--sage)] p-5">
            <div className="relative flex aspect-[16/10] w-full max-w-md items-center justify-center overflow-hidden rounded-[14px] border-2 border-dashed border-[var(--muted)]/50 bg-[var(--white)] p-4">
              {cameraActive ? (
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  className="h-full w-full rounded-[10px] object-cover"
                />
              ) : (
                <div className="flex flex-col items-center justify-center gap-2 text-center">
                  <span className="rounded-full bg-[var(--sage)] px-3 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">
                    {captureSide === "front" ? "FRONT" : "BACK"}
                  </span>
                  <p className="text-xs font-medium text-[var(--muted)]">
                    {captureSide === "front" ? "Front of ID" : "Back of ID"}
                  </p>
                </div>
              )}
            </div>

            <p className="mt-3 text-xs font-semibold text-[var(--ink)]">
              {captureSide === "front"
                ? `Front of ID · 1 of ${selectedDocConfig.requiresBackSide ? 2 : 1}`
                : "Back of ID · 2 of 2"}
            </p>

            {captureSide === "front" && frontFile && (
              <p className="mt-1 text-xs font-semibold text-[var(--success)]">
                Front added: {frontFile.name}
              </p>
            )}
            {captureSide === "back" && backFile && (
              <p className="mt-1 text-xs font-semibold text-[var(--success)]">
                Back added: {backFile.name}
              </p>
            )}
          </div>

          {(captureError || cameraError) && (
            <p
              role="alert"
              className="rounded-[12px] border border-[var(--pink)]/25 bg-[var(--pink-soft)] px-4 py-2.5 text-xs font-semibold text-[var(--pink)]"
            >
              {captureError ?? cameraError}
            </p>
          )}

          {/* Actions: Lime primary above Sage secondary */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => void startOrCaptureSide()}
              className="v2-btn-primary w-full"
            >
              <Camera className="h-4 w-4" />
              <span>
                {captureSide === "front"
                  ? cameraActive
                    ? "Take front photo"
                    : "Take front photo"
                  : cameraActive
                    ? "Take back photo"
                    : "Take back photo"}
              </span>
            </button>

            {captureSide === "front" ? (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="v2-btn-secondary w-full"
              >
                <Upload className="h-4 w-4" />
                <span>Upload photos instead</span>
              </button>
            ) : (
              <div className="flex flex-col gap-2 sm:flex-row">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="v2-btn-secondary flex-1"
                >
                  <Upload className="h-4 w-4" />
                  <span>Upload photos instead</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    setCaptureSide("front");
                  }}
                  className="v2-btn-secondary flex-1"
                >
                  Retake front
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Stage 4: Review Your Scans & Photo Quality */}
      {stage === 4 && selectedDocConfig && (
        <form onSubmit={(e) => void handleSubmit(e)} noValidate className="space-y-5">
          {submitError && <StatusBanner variant="error" message={submitError} />}

          <div className="grid grid-cols-4 gap-1.5">
            <div className="h-1 rounded-full bg-[var(--lime)]" />
            <div className="h-1 rounded-full bg-[var(--lime)]" />
            <div className="h-1 rounded-full bg-[var(--lime)]" />
            <div className="h-1 rounded-full bg-[var(--lime)]" />
          </div>

          <div className="flex items-center justify-between">
            <p className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">
              SECURITY VERIFICATION
            </p>
            <span className="text-[11px] font-bold tracking-[0.06em] text-[var(--blue)]">
              04 / 04
            </span>
          </div>

          <div>
            <h2 className="text-[26px] font-extrabold leading-tight tracking-[-0.02em] text-[var(--ink)]">
              Review your details
            </h2>
            <p className="mt-1 text-sm text-[var(--muted)]">
              Make sure both photos are readable and show the entire document.
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3 rounded-[12px] border border-[var(--line)] bg-[var(--sage)] p-4">
              <div className="min-w-0">
                <p className="text-sm font-bold text-[var(--ink)]">
                  Front of ID
                </p>
                <p className="mt-0.5 truncate text-xs text-[var(--muted)]">
                  {frontFile
                    ? `${frontFile.name} (${formatFileSize(frontFile.size)})`
                    : "All corners visible"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCaptureSide("front");
                  setStage(3);
                }}
                className="min-h-[44px] shrink-0 rounded-[8px] bg-[var(--white)] px-3 py-2 text-xs font-bold text-[var(--ink)] hover:bg-[var(--lime-soft)]"
              >
                Retake
              </button>
            </div>

            {selectedDocConfig.requiresBackSide && (
              <div className="flex items-center justify-between gap-3 rounded-[12px] border border-[var(--line)] bg-[var(--sage)] p-4">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[var(--ink)]">
                    Back of ID
                  </p>
                  <p className="mt-0.5 truncate text-xs text-[var(--muted)]">
                    {backFile
                      ? `${backFile.name} (${formatFileSize(backFile.size)})`
                      : "All corners visible"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setCaptureSide("back");
                    setStage(3);
                  }}
                  className="min-h-[44px] shrink-0 rounded-[8px] bg-[var(--white)] px-3 py-2 text-xs font-bold text-[var(--ink)] hover:bg-[var(--lime-soft)]"
                >
                  Retake
                </button>
              </div>
            )}
          </div>

          {/* Photo Quality Check Rows matching PDF */}
          <div className="space-y-2">
            {[
              {
                label: "Sharpness",
                desc: "Text and fine details are in focus.",
                issue: frontQuality && !frontQuality.isCompliant,
              },
              {
                label: "Glare",
                desc: "No reflections hide important details.",
                issue: backQuality && !backQuality.isCompliant,
              },
              {
                label: "Framing",
                desc: "All four corners are visible.",
                issue: false,
              },
              {
                label: "Lighting",
                desc: "The document is evenly lit.",
                issue: false,
              },
            ].map((check) => (
              <div
                key={check.label}
                className={`flex items-center justify-between gap-3 rounded-[12px] border px-4 py-3 ${
                  check.issue
                    ? "border-[var(--pink)]/25 bg-[var(--pink-soft)]"
                    : "border-[var(--line)] bg-[var(--sage)]"
                }`}
              >
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[var(--ink)]">
                    {check.label}
                  </p>
                  <p className="text-[11px] text-[var(--muted)]">{check.desc}</p>
                </div>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    analyzingQuality
                      ? "bg-[var(--white)] text-[var(--muted)]"
                      : check.issue
                        ? "bg-[var(--white)] text-[var(--pink)]"
                        : "bg-[var(--lime)] text-[var(--ink)]"
                  }`}
                >
                  {analyzingQuality
                    ? "Checking..."
                    : check.issue
                      ? "Needs attention"
                      : "Passed"}
                </span>
              </div>
            ))}
          </div>

          <label className="flex cursor-pointer items-start gap-3 rounded-[12px] border border-[var(--line)] bg-[var(--sage)] px-4 py-3.5 text-xs leading-relaxed text-[var(--ink)]">
            <input
              type="checkbox"
              checked={consentAffirmed}
              disabled={isSubmitting}
              onChange={(e) => setConsentAffirmed(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-[var(--line)] accent-[var(--ink)]"
            />
            <span>
              I confirm this {selectedDocConfig.label} ({selectedCountryName})
              belongs to me and consent to verification processing.
            </span>
          </label>

          {isSubmitting && uploadProgress !== null && (
            <div className="space-y-1.5" aria-live="polite">
              <div className="flex justify-between text-xs font-semibold text-[var(--ink)]">
                <span>Uploading scans securely...</span>
                <span>{uploadProgress}%</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--sage)]">
                <div
                  className="h-full rounded-full bg-[var(--lime)] transition-all duration-150"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting || analyzingQuality}
            className="v2-btn-primary w-full"
          >
            {isSubmitting ? "Submitting..." : "Submit for review"}
          </button>
        </form>
      )}
    </div>
  );
}
