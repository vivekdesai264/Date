"use client";

import {
  DATE2_STORAGE_KEYS,
  readDate2Storage,
  removeDate2Storage,
  resetInMemoryUserCaches,
  writeDate2Storage,
} from "@/lib/storage/date2Storage";
import {
  DEFAULT_V2_APP_STATE,
  V2_STATE_KEY,
  writeV2State,
} from "@/lib/v2/v2AppState";
import type { AuthUser } from "@/services/auth/types";

export const LOCAL_STORAGE_KEYS = {
  verification: "date2_local_v1_verification",
  onboarding: "date2_local_v1_onboarding",
} as const;

export function isLocalModeEnabled(): boolean {
  const flag = process.env.NEXT_PUBLIC_USE_LOCAL?.trim().toLowerCase();
  if (flag === "false") return false;
  return true;
}

export type LocalVerificationStep =
  | "scan-front"
  | "scan-back"
  | "review-scans"
  | "in-review"
  | "retake-id"
  | "verified";

export type LocalVerificationStatus =
  | "unverified"
  | "in_review"
  | "retake"
  | "verified";

export interface LocalScanAsset {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  previewUrl?: string; // Data URL for images; undefined for PDFs
  isPdf: boolean;
}

export interface LocalVerificationRecord {
  version: 1;
  userId: string;
  step: LocalVerificationStep;
  status: LocalVerificationStatus;
  frontScan: LocalScanAsset | null;
  backScan: LocalScanAsset | null;
  updatedAt: string;
}

export interface LocalOnboardingRecord {
  version: 1;
  userId: string;
  step1Complete: boolean;
  step2Complete: boolean;
  step3Complete: boolean;
  completed: boolean;
}

export function getActiveSessionUser(): AuthUser | null {
  const fromLocal = readDate2Storage<AuthUser | null>(
    DATE2_STORAGE_KEYS.session,
    null
  );
  if (fromLocal?.id) return fromLocal;
  if (typeof window !== "undefined") {
    try {
      const raw = window.sessionStorage.getItem("date2_dev_mock_session_user");
      if (raw) {
        const parsed = JSON.parse(raw) as AuthUser;
        if (parsed?.id) return parsed;
      }
    } catch {
      // Ignore corrupted sessionStorage
    }
  }
  return null;
}

function scopedKey(base: string, userId?: string): string {
  const id = userId || getActiveSessionUser()?.id || "guest";
  return `${base}_${id}`;
}

export function readLocalVerification(userId?: string): LocalVerificationRecord {
  const resolvedId = userId || getActiveSessionUser()?.id || "guest";
  const fallback: LocalVerificationRecord = {
    version: 1,
    userId: resolvedId,
    step: "scan-front",
    status: "unverified",
    frontScan: null,
    backScan: null,
    updatedAt: new Date(0).toISOString(),
  };

  const parsed = readDate2Storage<Partial<LocalVerificationRecord> | null>(
    scopedKey(LOCAL_STORAGE_KEYS.verification, resolvedId),
    null
  );
  if (!parsed || parsed.version !== 1) return fallback;

  return {
    ...fallback,
    ...parsed,
    userId: resolvedId,
  };
}

export function writeLocalVerification(
  record: LocalVerificationRecord,
  userId?: string
): void {
  const resolvedId = userId || record.userId || getActiveSessionUser()?.id || "guest";
  writeDate2Storage(scopedKey(LOCAL_STORAGE_KEYS.verification, resolvedId), {
    ...record,
    version: 1,
    userId: resolvedId,
    updatedAt: new Date().toISOString(),
  });
}

export function readLocalOnboarding(userId?: string): LocalOnboardingRecord {
  const resolvedId = userId || getActiveSessionUser()?.id || "guest";
  const fallback: LocalOnboardingRecord = {
    version: 1,
    userId: resolvedId,
    step1Complete: false,
    step2Complete: false,
    step3Complete: false,
    completed: false,
  };

  const parsed = readDate2Storage<Partial<LocalOnboardingRecord> | null>(
    scopedKey(LOCAL_STORAGE_KEYS.onboarding, resolvedId),
    null
  );
  if (!parsed || parsed.version !== 1) return fallback;

  return {
    ...fallback,
    ...parsed,
    userId: resolvedId,
  };
}

export function writeLocalOnboarding(
  patch: Partial<LocalOnboardingRecord>,
  userId?: string
): LocalOnboardingRecord {
  const resolvedId = userId || getActiveSessionUser()?.id || "guest";
  const current = readLocalOnboarding(resolvedId);
  const next: LocalOnboardingRecord = {
    ...current,
    ...patch,
    version: 1,
    userId: resolvedId,
  };
  writeDate2Storage(scopedKey(LOCAL_STORAGE_KEYS.onboarding, resolvedId), next);
  return next;
}

export const DEMO_USER_ID = "demo-user-local";

export function signInWithDemoAccount(): AuthUser {
  const demoUser: AuthUser = {
    id: DEMO_USER_ID,
    username: "sam_demo",
    email: "demo@date2.app",
    emailVerified: true,
  };

  // Demo-only local account record (no real backend credentials)
  const existingUsers = readDate2Storage<
    { id: string; username: string; email: string; password: string; emailVerified: boolean }[]
  >(DATE2_STORAGE_KEYS.users, []);

  if (!existingUsers.some((u) => u.id === DEMO_USER_ID)) {
    writeDate2Storage(DATE2_STORAGE_KEYS.users, [
      ...existingUsers,
      {
        id: DEMO_USER_ID,
        username: demoUser.username,
        email: demoUser.email,
        password: "demo-only-local-password",
        emailVerified: true,
      },
    ]);
  }

  writeDate2Storage(DATE2_STORAGE_KEYS.session, demoUser);
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.setItem(
        "date2_dev_mock_session_user",
        JSON.stringify(demoUser)
      );
    } catch {}
  }

  // Mark verification & onboarding complete for instant demo exploration
  writeLocalVerification(
    {
      version: 1,
      userId: DEMO_USER_ID,
      step: "verified",
      status: "verified",
      frontScan: {
        fileName: "demo-id-front.jpg",
        mimeType: "image/jpeg",
        sizeBytes: 124_000,
        isPdf: false,
      },
      backScan: {
        fileName: "demo-id-back.jpg",
        mimeType: "image/jpeg",
        sizeBytes: 118_000,
        isPdf: false,
      },
      updatedAt: new Date().toISOString(),
    },
    DEMO_USER_ID
  );

  writeLocalOnboarding(
    {
      step1Complete: true,
      step2Complete: true,
      step3Complete: true,
      completed: true,
    },
    DEMO_USER_ID
  );

  // Seed rich demo V2 state
  const existingV2 = readDate2Storage<typeof DEFAULT_V2_APP_STATE | null>(
    V2_STATE_KEY,
    null
  );
  if (!existingV2) {
    writeV2State(DEFAULT_V2_APP_STATE);
  }

  return demoUser;
}

export function clearLocalSessionOnly(): void {
  removeDate2Storage(DATE2_STORAGE_KEYS.session);
  if (typeof window !== "undefined") {
    try {
      window.sessionStorage.removeItem("date2_dev_mock_session_user");
    } catch {}
  }
  resetInMemoryUserCaches();
}

export function validateLocalScanFile(file: File): string | null {
  const allowedTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
    "application/pdf",
  ];
  const maxBytes = 10 * 1024 * 1024; // 10 MB

  const isPdfByExt = file.name.toLowerCase().endsWith(".pdf");
  const isImageByExt = /\.(jpe?g|png|webp)$/i.test(file.name);

  if (!allowedTypes.includes(file.type) && !isPdfByExt && !isImageByExt) {
    return "Please upload a JPG, PNG, WebP image or a PDF document.";
  }

  if (file.size <= 0) {
    return "The selected file appears empty. Please choose another file.";
  }

  if (file.size > maxBytes) {
    return "File is larger than 10 MB. Please choose a smaller image or PDF.";
  }

  return null;
}

export async function fileToLocalScanAsset(file: File): Promise<LocalScanAsset> {
  const isPdf =
    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");

  if (isPdf) {
    return {
      fileName: file.name,
      mimeType: file.type || "application/pdf",
      sizeBytes: file.size,
      isPdf: true,
    };
  }

  const previewUrl = await new Promise<string | undefined>((resolve) => {
    const reader = new FileReader();
    reader.onload = () => {
      resolve(typeof reader.result === "string" ? reader.result : undefined);
    };
    reader.onerror = () => resolve(undefined);
    reader.readAsDataURL(file);
  });

  return {
    fileName: file.name,
    mimeType: file.type || "image/jpeg",
    sizeBytes: file.size,
    previewUrl,
    isPdf: false,
  };
}
