"use client";

import React, { useRef, useState } from "react";
import { Button } from "@/components/v2/ui/Button";
import { Header } from "@/components/v2/ui/Header";
import {
  fileToLocalScanAsset,
  validateLocalScanFile,
  type LocalScanAsset,
} from "@/lib/local/localDataLayer";
import { IdCameraFrame, useIdCamera } from "./IdCameraFrame";

interface ScanBackScreenProps {
  onCaptureBack: (asset: LocalScanAsset) => void;
  onRetakeFront: () => void;
}

export function ScanBackScreen({
  onCaptureBack,
  onRetakeFront,
}: ScanBackScreenProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [fileError, setFileError] = useState<string | null>(null);
  const { videoRef, status, errorMessage, requestCamera, captureFrame } =
    useIdCamera();

  const handleCapture = async () => {
    setFileError(null);
    if (status === "ready") {
      const dataUrl = captureFrame();
      onCaptureBack({
        fileName: "camera-back.jpg",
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

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const validationErr = validateLocalScanFile(file);
    if (validationErr) {
      setFileError(validationErr);
      e.target.value = "";
      return;
    }
    setFileError(null);
    const asset = await fileToLocalScanAsset(file);
    onCaptureBack(asset);
  };

  const handleDemoSnapshot = () => {
    setFileError(null);
    onCaptureBack({
      fileName: "demo-id-back.jpg",
      mimeType: "image/jpeg",
      sizeBytes: 42_000,
      isPdf: false,
    });
  };

  return (
    <div className="flex flex-1 flex-col justify-between gap-[24px]">
      <Header
        stepCurrent={3}
        stepTotal={4}
        stepLabel="03 / 04"
        eyebrow="SECURITY VERIFICATION"
        title="Capture the back"
        subtitle="Flip your ID over. Make sure the text and barcode are in focus."
        onBack={onRetakeFront}
      />

      <IdCameraFrame
        side="back"
        label="Back of ID · 2 of 2"
        videoRef={videoRef}
        status={status}
        errorMessage={fileError ?? errorMessage}
      />

      <div className="space-y-2.5">
        <Button
          variant="primary"
          onClick={handleCapture}
          disabled={status === "requesting"}
        >
          {status === "requesting" ? "Starting camera…" : "Take back photo"}
        </Button>

        <Button
          variant="secondary"
          onClick={() => fileInputRef.current?.click()}
        >
          Upload photos instead
        </Button>

        <Button variant="secondary" onClick={onRetakeFront}>
          Retake front
        </Button>

        <div className="flex justify-end pt-1 text-[13px]">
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
