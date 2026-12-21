"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/v2/ui/Button";
import { Header } from "@/components/v2/ui/Header";
import {
  fileToLocalScanAsset,
  validateLocalScanFile,
  type LocalScanAsset,
} from "@/lib/local/localDataLayer";
import { IdCameraFrame, useIdCamera } from "./IdCameraFrame";

const COUNTRIES = ["India", "United States", "United Kingdom", "Canada", "Singapore"] as const;
const ID_TYPES = ["Passport", "National ID", "Driver's License"] as const;

interface ScanFrontScreenProps {
  onCaptureFront: (asset: LocalScanAsset) => void;
  onBack?: () => void;
}

export function ScanFrontScreen({
  onCaptureFront,
  onBack,
}: ScanFrontScreenProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const [country, setCountry] = useState<string>("India");
  const [idType, setIdType] = useState<string>("National ID");
  const [dragActive, setDragActive] = useState(false);
  const { videoRef, status, errorMessage, requestCamera, captureFrame } =
    useIdCamera();

  const handleCapture = async () => {
    setFileError(null);
    if (status === "ready") {
      const dataUrl = captureFrame();
      onCaptureFront({
        fileName: `${country.toLowerCase().replace(/\s+/g, "-")}-${idType.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-front.jpg`,
        mimeType: "image/jpeg",
        sizeBytes: dataUrl ? Math.round((dataUrl.length * 3) / 4) : 48_000,
        previewUrl: dataUrl ?? undefined,
        isPdf: false,
      });
      return;
    }
    const granted = await requestCamera();
    if (!granted) {
      fileInputRef.current?.focus();
    }
  };

  const handleDemoSnapshot = () => {
    setFileError(null);
    onCaptureFront({
      fileName: `demo-${country.toLowerCase().replace(/\s+/g, "-")}-${idType.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-front.jpg`,
      mimeType: "image/jpeg",
      sizeBytes: 42_000,
      isPdf: false,
    });
  };

  const processSelectedFile = async (file: File) => {
    const validationErr = validateLocalScanFile(file);
    if (validationErr) {
      setFileError(validationErr);
      return;
    }
    setFileError(null);
    const asset = await fileToLocalScanAsset(file);
    onCaptureFront(asset);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    await processSelectedFile(file);
    e.target.value = "";
  };

  return (
    <div className="flex flex-1 flex-col justify-between gap-[24px]">
      <Header
        stepCurrent={3}
        stepTotal={4}
        stepLabel="03 / 04"
        eyebrow="SECURITY VERIFICATION"
        title="Capture the front"
        subtitle="Place the front of your ID inside the frame. Keep all four corners visible."
        onBack={onBack}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <label className="block space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">
            Country
          </span>
          <select
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            className="date2-input-base"
          >
            {COUNTRIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-1">
          <span className="text-[11px] font-bold uppercase tracking-[0.08em] text-[var(--muted)]">
            ID Type
          </span>
          <select
            value={idType}
            onChange={(e) => setIdType(e.target.value)}
            className="date2-input-base"
          >
            {ID_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          const file = e.dataTransfer.files?.[0];
          if (file) void processSelectedFile(file);
        }}
        className={`rounded-[18px] transition-all ${
          dragActive ? "ring-2 ring-[var(--lime)]" : ""
        }`}
      >
        <IdCameraFrame
          side="front"
          label={`${country} · ${idType} (Front 1 of 2)`}
          videoRef={videoRef}
          status={status}
          errorMessage={fileError ?? errorMessage}
        />
      </div>

      <div className="space-y-2.5">
        <Button
          variant="primary"
          onClick={handleCapture}
          disabled={status === "requesting"}
        >
          {status === "requesting" ? "Starting camera…" : "Take front photo"}
        </Button>

        <Button
          variant="secondary"
          onClick={() => fileInputRef.current?.click()}
        >
          Upload photos instead
        </Button>

        {status === "unavailable" && (
          <Button variant="secondary" onClick={handleDemoSnapshot}>
            Use demo front snapshot
          </Button>
        )}

        <div className="flex items-center justify-between pt-1 text-[13px]">
          <Link
            href="/security-check/face-scan"
            className="text-[var(--muted)] underline-offset-2 hover:text-[var(--ink)] hover:underline"
          >
            Run Face Scan first
          </Link>
          <button
            type="button"
            onClick={handleDemoSnapshot}
            className="cursor-pointer font-semibold text-[var(--blue)] underline-offset-2 hover:underline"
          >
            Quick demo snapshot →
          </button>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp,.pdf,application/pdf"
          className="hidden"
          onChange={handleFileChange}
        />
      </div>
    </div>
  );
}
