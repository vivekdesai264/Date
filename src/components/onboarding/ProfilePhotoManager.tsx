"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";

const MAX_PHOTOS = 6;
const MAX_FILE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

interface ProfilePhotoManagerProps {
  photos: string[];
  onChange: (nextPhotos: string[]) => void;
  disabled?: boolean;
}

interface CropState {
  index: number;
  src: string;
  zoom: number;
  rotation: number;
  offsetX: number;
  offsetY: number;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Could not read image file."));
      }
    };
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.readAsDataURL(file);
  });
}

function renderCroppedDataUrl(crop: CropState): Promise<string> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const size = 720;
      const canvas = document.createElement("canvas");
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        reject(new Error("Canvas context unavailable."));
        return;
      }

      ctx.fillStyle = "var(--ink)";
      ctx.fillRect(0, 0, size, size);

      ctx.save();
      ctx.translate(
        size / 2 + (crop.offsetX / 100) * (size * 0.4),
        size / 2 + (crop.offsetY / 100) * (size * 0.4)
      );
      ctx.rotate((crop.rotation * Math.PI) / 180);

      const baseScale = Math.max(size / img.width, size / img.height);
      const scale = baseScale * crop.zoom;
      const drawW = img.width * scale;
      const drawH = img.height * scale;
      ctx.drawImage(img, -drawW / 2, -drawH / 2, drawW, drawH);
      ctx.restore();

      resolve(canvas.toDataURL("image/webp", 0.9));
    };
    img.onerror = () => reject(new Error("Failed to load image for cropping."));
    img.src = crop.src;
  });
}

export function ProfilePhotoManager({
  photos,
  onChange,
  disabled = false,
}: ProfilePhotoManagerProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [error, setError] = useState<string | null>(null);
  const [dragOverSlot, setDragOverSlot] = useState<number | null>(null);
  const [lastDeleted, setLastDeleted] = useState<{
    photo: string;
    index: number;
  } | null>(null);

  // Camera modal state
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraReady, setCameraReady] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);

  // Crop / Adjust modal state
  const [cropState, setCropState] = useState<CropState | null>(null);
  const [savingCrop, setSavingCrop] = useState(false);
  const panDragRef = useRef<{
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraReady(false);
  }, []);

  useEffect(() => {
    if (!cameraOpen) {
      stopCameraStream();
      return;
    }

    let cancelled = false;
    setCameraError(null);
    setCameraReady(false);

    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError("Camera capture is not supported in this browser.");
      return;
    }

    navigator.mediaDevices
      .getUserMedia({ video: { facingMode: "user" } })
      .then((stream) => {
        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
        setCameraReady(true);
      })
      .catch(() => {
        if (!cancelled) {
          setCameraError(
            "Camera permission denied or unavailable. You can still upload a photo."
          );
        }
      });

    return () => {
      cancelled = true;
      stopCameraStream();
    };
  }, [cameraOpen, stopCameraStream]);

  const captureSnapshot = useCallback(() => {
    const video = videoRef.current;
    if (!video || video.readyState < 2) return;

    const width = video.videoWidth || 720;
    const height = video.videoHeight || 720;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Mirror horizontally to match front-camera preview
    ctx.translate(width, 0);
    ctx.scale(-1, 1);
    ctx.drawImage(video, 0, 0, width, height);

    const dataUrl = canvas.toDataURL("image/webp", 0.9);
    if (photos.length < MAX_PHOTOS) {
      onChange([...photos, dataUrl]);
      setError(null);
      setLastDeleted(null);
    }
    setCameraOpen(false);
    setCountdown(null);
  }, [onChange, photos]);

  useEffect(() => {
    if (countdown === null) return;
    if (countdown <= 0) {
      captureSnapshot();
      return;
    }
    const timer = window.setTimeout(() => {
      setCountdown((prev) => (prev === null ? null : prev - 1));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [countdown, captureSnapshot]);

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0 || disabled) return;
    setError(null);

    const remaining = MAX_PHOTOS - photos.length;
    if (remaining <= 0) {
      setError(`You can upload up to ${MAX_PHOTOS} profile photos.`);
      return;
    }

    const nextAdditions: string[] = [];
    for (const file of Array.from(files).slice(0, remaining)) {
      if (!ALLOWED_TYPES.has(file.type)) {
        setError("Please upload JPG, PNG, or WebP images only.");
        continue;
      }
      if (file.size > MAX_FILE_BYTES) {
        setError(`"${file.name}" exceeds the 5 MB file size limit.`);
        continue;
      }
      try {
        const dataUrl = await readFileAsDataUrl(file);
        nextAdditions.push(dataUrl);
      } catch {
        setError(`Could not load "${file.name}".`);
      }
    }

    if (nextAdditions.length > 0) {
      onChange([...photos, ...nextAdditions]);
      setLastDeleted(null);
    }
  };

  const handleSetMain = (index: number) => {
    if (index <= 0 || index >= photos.length || disabled) return;
    const next = [...photos];
    const [picked] = next.splice(index, 1);
    next.unshift(picked);
    onChange(next);
  };

  const handleMove = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= photos.length || disabled) return;
    const next = [...photos];
    const temp = next[index];
    next[index] = next[target];
    next[target] = temp;
    onChange(next);
  };

  const handleDelete = (index: number) => {
    if (disabled) return;
    const removed = photos[index];
    const next = photos.filter((_, idx) => idx !== index);
    onChange(next);
    setLastDeleted({ photo: removed, index });
  };

  const handleUndoDelete = () => {
    if (!lastDeleted || photos.length >= MAX_PHOTOS) return;
    const next = [...photos];
    next.splice(Math.min(lastDeleted.index, next.length), 0, lastDeleted.photo);
    onChange(next);
    setLastDeleted(null);
  };

  const handleSaveCrop = async () => {
    if (!cropState) return;
    setSavingCrop(true);
    try {
      const croppedUrl = await renderCroppedDataUrl(cropState);
      const next = [...photos];
      next[cropState.index] = croppedUrl;
      onChange(next);
      setCropState(null);
    } catch {
      setError("Could not apply crop changes.");
    } finally {
      setSavingCrop(false);
    }
  };

  const slots = Array.from({ length: MAX_PHOTOS }, (_, idx) => photos[idx] ?? null);

  return (
    <section aria-labelledby="profile-photos-heading" className="space-y-4 font-helvetica">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2
            id="profile-photos-heading"
            className="text-xl font-extrabold tracking-tight text-[var(--ink)] sm:text-2xl"
          >
            Profile Photos
          </h2>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Add up to 6 photos. Slot 1 is your Primary Match Photo.
          </p>
        </div>
        <span className="rounded-full bg-[var(--lime-soft)] px-3 py-1 text-xs font-bold text-[var(--ink)]">
          {photos.length} / {MAX_PHOTOS} added
        </span>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-[12px] border border-[var(--pink)]/25 bg-[var(--pink-soft)] px-4 py-3 text-xs font-bold text-[var(--pink)]"
        >
          {error}
        </div>
      )}

      {lastDeleted && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[var(--line)] bg-[var(--lime-soft)] px-4 py-2.5 text-xs font-bold text-[var(--ink)]"
        >
          <span>Photo removed. Remaining photos shifted forward.</span>
          <button
            type="button"
            onClick={handleUndoDelete}
            className="min-h-[36px] rounded-[8px] bg-[var(--lime)] px-3 py-1 text-xs font-bold text-[var(--ink)] hover:bg-[var(--lime-hover)]"
          >
            Undo
          </button>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        multiple
        className="hidden"
        onChange={(e) => {
          void handleFiles(e.target.files);
          e.target.value = "";
        }}
      />

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {slots.map((photoUrl, index) => {
          if (photoUrl) {
            return (
              <div
                key={`photo-slot-${index}`}
                className="group relative flex flex-col overflow-hidden rounded-[16px] border border-[var(--line)] bg-[var(--white)]"
              >
                <div className="relative aspect-[4/5] w-full overflow-hidden bg-[var(--sage)]">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photoUrl}
                    alt={`Profile photo ${index + 1}`}
                    className="h-full w-full object-cover"
                  />

                  {index === 0 ? (
                    <span className="absolute left-2 top-2 rounded-full bg-[var(--lime)] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-[var(--ink)]">
                      Main Photo
                    </span>
                  ) : (
                    <span className="absolute left-2 top-2 rounded-full bg-[var(--ink)]/75 px-2 py-0.5 text-[10px] font-bold text-[var(--white)]">
                      #{index + 1}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--line)] bg-[var(--sage)] p-2">
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() =>
                      setCropState({
                        index,
                        src: photoUrl,
                        zoom: 1,
                        rotation: 0,
                        offsetX: 0,
                        offsetY: 0,
                      })
                    }
                    className="min-h-[36px] flex-1 rounded-[8px] border border-[var(--line)] bg-[var(--white)] px-2 text-[11px] font-bold text-[var(--ink)] transition-colors hover:bg-[var(--lime-soft)]"
                  >
                    Edit
                  </button>

                  {index > 0 && (
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => handleSetMain(index)}
                      className="min-h-[36px] rounded-[8px] bg-[var(--lime-soft)] px-2 text-[11px] font-bold text-[var(--ink)] transition-colors hover:bg-[var(--lime)]"
                    >
                      Set Main
                    </button>
                  )}

                  {index > 0 && (
                    <button
                      type="button"
                      aria-label={`Move photo ${index + 1} left`}
                      disabled={disabled}
                      onClick={() => handleMove(index, -1)}
                      className="min-h-[36px] rounded-[8px] border border-[var(--line)] bg-[var(--white)] px-2 text-[11px] font-bold text-[var(--muted)] hover:text-[var(--ink)]"
                    >
                      ←
                    </button>
                  )}

                  {index < photos.length - 1 && (
                    <button
                      type="button"
                      aria-label={`Move photo ${index + 1} right`}
                      disabled={disabled}
                      onClick={() => handleMove(index, 1)}
                      className="min-h-[36px] rounded-[8px] border border-[var(--line)] bg-[var(--white)] px-2 text-[11px] font-bold text-[var(--muted)] hover:text-[var(--ink)]"
                    >
                      →
                    </button>
                  )}

                  <button
                    type="button"
                    aria-label={`Delete photo ${index + 1}`}
                    disabled={disabled}
                    onClick={() => handleDelete(index)}
                    className="min-h-[36px] rounded-[8px] bg-[var(--pink-soft)] px-2 text-[11px] font-bold text-[var(--pink)] transition-opacity hover:opacity-90"
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          }

          return (
            <div
              key={`empty-slot-${index}`}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverSlot(index);
              }}
              onDragLeave={() => setDragOverSlot(null)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverSlot(null);
                void handleFiles(e.dataTransfer.files);
              }}
              className={`flex aspect-[4/5] flex-col items-center justify-center gap-2 rounded-[16px] border-2 border-dashed p-3 text-center transition-colors ${
                dragOverSlot === index
                  ? "border-[var(--ink)] bg-[var(--lime-soft)]"
                  : "border-[var(--line)] bg-[var(--sage)]"
              }`}
            >
              <span className="text-xs font-bold text-[var(--ink)]">
                {index === 0 ? "Main Photo" : `Slot ${index + 1}`}
              </span>
              <p className="text-[11px] text-[var(--muted)]">
                JPG, PNG, WebP (≤ 5MB)
              </p>

              <div className="mt-1 flex w-full flex-col gap-1.5">
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => fileInputRef.current?.click()}
                  className="min-h-[36px] w-full rounded-[10px] bg-[var(--lime)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--ink)] transition-colors hover:bg-[var(--lime-hover)]"
                >
                  Upload Photo
                </button>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => setCameraOpen(true)}
                  className="min-h-[36px] w-full rounded-[10px] border border-[var(--line)] bg-[var(--white)] px-2.5 py-1.5 text-[11px] font-bold text-[var(--ink)] transition-colors hover:bg-[var(--lime-soft)]"
                >
                  Take Photo
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Live Camera Capture Modal */}
      {cameraOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Take profile photo"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--scrim)] p-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
        >
          <div className="w-full max-w-md overflow-hidden rounded-[20px] border border-[var(--line)] bg-[var(--white)] p-5">
            <div className="flex items-center justify-between gap-2 pb-3">
              <h3 className="text-base font-bold text-[var(--ink)]">
                Take Profile Photo
              </h3>
              <button
                type="button"
                onClick={() => {
                  setCountdown(null);
                  setCameraOpen(false);
                }}
                className="min-h-[36px] rounded-[8px] px-2.5 text-xs font-bold text-[var(--muted)] hover:bg-[var(--sage)]"
              >
                Close
              </button>
            </div>

            {cameraError ? (
              <div className="rounded-[12px] border border-[var(--pink)]/25 bg-[var(--pink-soft)] p-4 text-xs font-bold text-[var(--pink)]">
                {cameraError}
              </div>
            ) : (
              <div className="relative aspect-[3/4] w-full overflow-hidden rounded-[16px] bg-[var(--ink)]">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className="h-full w-full -scale-x-100 object-cover"
                />
                {countdown !== null && countdown > 0 && (
                  <div className="absolute inset-0 flex items-center justify-center bg-[var(--ink)]/40">
                    <span className="text-5xl font-bold text-[var(--white)]">
                      {countdown}
                    </span>
                  </div>
                )}
              </div>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={!cameraReady || countdown !== null}
                onClick={captureSnapshot}
                className="min-h-[44px] flex-1 rounded-[10px] bg-[var(--lime)] px-4 text-sm font-bold text-[var(--ink)] hover:bg-[var(--lime-hover)] disabled:opacity-50"
              >
                Capture Now
              </button>
              <button
                type="button"
                disabled={!cameraReady || countdown !== null}
                onClick={() => setCountdown(3)}
                className="min-h-[44px] rounded-[10px] border border-[var(--line)] bg-[var(--sage)] px-4 text-sm font-bold text-[var(--ink)] hover:bg-[var(--lime-soft)] disabled:opacity-50"
              >
                3s Timer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Crop / Adjust Modal */}
      {cropState && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Crop and adjust photo"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--scrim)] p-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
        >
          <div className="w-full max-w-md overflow-hidden rounded-[20px] border border-[var(--line)] bg-[var(--white)] p-5">
            <div className="flex items-center justify-between gap-2 pb-3">
              <h3 className="text-base font-bold text-[var(--ink)]">
                Crop &amp; Adjust Photo
              </h3>
              <button
                type="button"
                onClick={() => setCropState(null)}
                className="min-h-[36px] rounded-[8px] px-2.5 text-xs font-bold text-[var(--muted)] hover:bg-[var(--sage)]"
              >
                Cancel
              </button>
            </div>

            <div
              onPointerDown={(e) => {
                panDragRef.current = {
                  startX: e.clientX,
                  startY: e.clientY,
                  origX: cropState.offsetX,
                  origY: cropState.offsetY,
                };
              }}
              onPointerMove={(e) => {
                if (!panDragRef.current) return;
                const dx = e.clientX - panDragRef.current.startX;
                const dy = e.clientY - panDragRef.current.startY;
                setCropState((prev) =>
                  prev
                    ? {
                        ...prev,
                        offsetX: Math.max(-50, Math.min(50, panDragRef.current!.origX + dx * 0.35)),
                        offsetY: Math.max(-50, Math.min(50, panDragRef.current!.origY + dy * 0.35)),
                      }
                    : null
                );
              }}
              onPointerUp={() => {
                panDragRef.current = null;
              }}
              onPointerCancel={() => {
                panDragRef.current = null;
              }}
              className="relative mx-auto aspect-square w-full max-w-[280px] cursor-grab overflow-hidden rounded-[16px] border border-[var(--line)] bg-[var(--ink)] touch-none active:cursor-grabbing"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={cropState.src}
                alt="Crop preview"
                style={{
                  transform: `translate(${cropState.offsetX * 0.4}%, ${cropState.offsetY * 0.4}%) rotate(${cropState.rotation}deg) scale(${cropState.zoom})`,
                }}
                className="pointer-events-none h-full w-full object-cover transition-transform duration-75"
              />
            </div>

            <div className="mt-4 space-y-3">
              <label className="block text-xs font-bold text-[var(--ink)]">
                Zoom ({cropState.zoom.toFixed(1)}x)
                <input
                  type="range"
                  min={1}
                  max={2.5}
                  step={0.1}
                  value={cropState.zoom}
                  onChange={(e) =>
                    setCropState((prev) =>
                      prev ? { ...prev, zoom: Number(e.target.value) } : null
                    )
                  }
                  className="mt-1 w-full accent-[var(--ink)]"
                />
              </label>

              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setCropState((prev) =>
                      prev ? { ...prev, rotation: (prev.rotation + 90) % 360 } : null
                    )
                  }
                  className="min-h-[36px] rounded-[10px] border border-[var(--line)] bg-[var(--sage)] px-3 text-xs font-bold text-[var(--ink)] hover:bg-[var(--lime-soft)]"
                >
                  Rotate 90°
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setCropState((prev) =>
                      prev ? { ...prev, zoom: 1, rotation: 0, offsetX: 0, offsetY: 0 } : null
                    )
                  }
                  className="min-h-[36px] rounded-[10px] px-3 text-xs font-bold text-[var(--muted)] hover:bg-[var(--sage)]"
                >
                  Reset
                </button>
              </div>
            </div>

            <button
              type="button"
              disabled={savingCrop}
              onClick={() => void handleSaveCrop()}
              className="mt-4 min-h-[44px] w-full rounded-[10px] bg-[var(--lime)] px-4 text-sm font-bold text-[var(--ink)] hover:bg-[var(--lime-hover)] disabled:opacity-50"
            >
              {savingCrop ? "Saving Crop..." : "Save Crop"}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
