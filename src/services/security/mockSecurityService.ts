import { AUTH_CONFIG } from "@/services/auth/endpoints";
import type { DocumentTypeId } from "@/lib/security/countries";
import {
  DATE2_STORAGE_KEYS,
  getScopedDate2Key,
  readDate2Storage,
  writeDate2Storage,
} from "@/lib/storage/date2Storage";
import type {
  DigiLockerDocType,
  DigiLockerExchangeRequest,
  DigiLockerExchangeResponse,
  DigiLockerInitiateRequest,
  DigiLockerInitiateResponse,
  DocumentVerifyRequest,
  DocumentVerifyResponse,
  FaceScanSubmitRequest,
  FaceScanSubmitResponse,
  GlobalIdCompleteRequest,
  GlobalIdCompleteResponse,
  GlobalIdDocType,
  GlobalIdInitiateRequest,
  GlobalIdInitiateResponse,
  KycOverallStatus,
  KycStatusResponse,
  SecurityService,
  StepVerificationStatus,
} from "./types";

interface MockKycState {
  faceScanStatus: StepVerificationStatus;
  faceScanSubmittedAt?: string;
  documentStatus: StepVerificationStatus;
  documentCountry?: string;
  documentType?: DocumentTypeId;
  verificationMethod?: "manual" | "digilocker";
  verificationProvider?: "digilocker" | "global_id" | "manual";
  verifiedDocType?: DigiLockerDocType | GlobalIdDocType;
  verifiedName?: string;
  verifiedAt?: string;
  documentSubmittedAt?: string;
  updatedAt?: string;
}

const DEV_KYC_STORAGE_KEY = "date2_dev_mock_kyc_status";

const globalForMockKyc = globalThis as typeof globalThis & {
  __date2MockKycState?: MockKycState;
};

export function isDevMockSimulationAllowed(): boolean {
  return (
    process.env.NODE_ENV !== "production" && AUTH_CONFIG.mode === "mock"
  );
}

function readPersistedDevKycState(): MockKycState {
  if (globalForMockKyc.__date2MockKycState) {
    return globalForMockKyc.__date2MockKycState;
  }

  const initial: MockKycState = {
    faceScanStatus: "NOT_STARTED",
    documentStatus: "NOT_STARTED",
  };

  if (typeof window !== "undefined" && isDevMockSimulationAllowed()) {
    const parsed = readDate2Storage<Partial<MockKycState> | null>(
      getScopedDate2Key(DATE2_STORAGE_KEYS.kyc),
      null
    );
    if (parsed) {
      if (parsed.faceScanStatus) {
        initial.faceScanStatus = parsed.faceScanStatus;
      }
      if (parsed.documentStatus) {
        initial.documentStatus = parsed.documentStatus;
      }
      initial.faceScanSubmittedAt = parsed.faceScanSubmittedAt;
      initial.documentCountry = parsed.documentCountry;
      initial.documentType = parsed.documentType;
      initial.verificationMethod = parsed.verificationMethod;
      initial.verifiedDocType = parsed.verifiedDocType;
      initial.verifiedName = parsed.verifiedName;
      initial.verifiedAt = parsed.verifiedAt;
      initial.documentSubmittedAt = parsed.documentSubmittedAt;
      initial.updatedAt = parsed.updatedAt;
    }
  }

  globalForMockKyc.__date2MockKycState = initial;
  return initial;
}

function writePersistedDevKycState(state: MockKycState): void {
  globalForMockKyc.__date2MockKycState = state;
  if (typeof window !== "undefined" && isDevMockSimulationAllowed()) {
    writeDate2Storage(getScopedDate2Key(DATE2_STORAGE_KEYS.kyc), state);
  }
}

function delay(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }

    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);

    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    };

    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

function deriveOverallStatus(state: MockKycState): KycOverallStatus {
  if (
    state.faceScanStatus === "REJECTED" ||
    state.documentStatus === "REJECTED"
  ) {
    return "REJECTED";
  }
  if (
    state.faceScanStatus === "RETRY_REQUIRED" ||
    state.documentStatus === "RETRY_REQUIRED"
  ) {
    return "RETRY_REQUIRED";
  }
  if (
    state.faceScanStatus === "FAILED" ||
    state.documentStatus === "FAILED"
  ) {
    return "VERIFICATION_FAILED";
  }
  if (
    state.faceScanStatus === "VERIFIED" &&
    state.documentStatus === "VERIFIED"
  ) {
    return "VERIFIED";
  }
  if (
    state.faceScanStatus === "SUBMITTED" &&
    state.documentStatus === "SUBMITTED"
  ) {
    return "VERIFICATION_PENDING";
  }
  if (state.documentStatus === "SUBMITTED") {
    return "DOCUMENT_SUBMITTED";
  }
  if (state.faceScanStatus === "SUBMITTED") {
    return "FACE_SCAN_SUBMITTED";
  }
  return "NOT_STARTED";
}

function buildStatusResponse(state: MockKycState): KycStatusResponse {
  return {
    overallStatus: deriveOverallStatus(state),
    faceScan: {
      status: state.faceScanStatus,
      submittedAt: state.faceScanSubmittedAt,
      message:
        state.faceScanStatus === "VERIFIED"
          ? "Face scan verified (development test simulation)."
          : state.faceScanStatus === "SUBMITTED"
            ? "Face scan submitted and awaiting backend verification."
            : "No face scan submitted yet.",
    },
    documentVerification: {
      status: state.documentStatus,
      country: state.documentCountry,
      documentType: state.documentType,
      verificationMethod: state.verificationMethod,
      verificationProvider: state.verificationProvider,
      verifiedDocType: state.verifiedDocType,
      verifiedName: state.verifiedName,
      verifiedAt: state.verifiedAt,
      submittedAt: state.documentSubmittedAt,
      message:
        state.documentStatus === "VERIFIED"
          ? state.verificationProvider === "digilocker" ||
            state.verificationMethod === "digilocker"
            ? "Verified via India DigiLocker."
            : state.verificationProvider === "global_id"
              ? `ID Verified (${state.documentCountry ?? "Global"}).`
              : "Identity document verified (development test simulation)."
          : state.documentStatus === "SUBMITTED"
            ? "Identity document submitted and awaiting backend review."
            : "No identity document submitted yet.",
    },
    updatedAt: state.updatedAt,
    isMockResponse: true,
  };
}

/**
 * Development-only simulation helper used on /security-check/status when
 * running without a live KYC backend. Never active in production or API mode.
 */
export async function simulateMockBackendKycApproval(): Promise<KycStatusResponse> {
  if (!isDevMockSimulationAllowed()) {
    throw new Error(
      "Simulated verification approval is disabled in production and live API mode."
    );
  }

  await delay(200);
  const current = readPersistedDevKycState();
  const now = new Date().toISOString();

  const updated: MockKycState = {
    ...current,
    faceScanStatus: "VERIFIED",
    documentStatus: "VERIFIED",
    faceScanSubmittedAt: current.faceScanSubmittedAt ?? now,
    documentSubmittedAt: current.documentSubmittedAt ?? now,
    updatedAt: now,
  };

  writePersistedDevKycState(updated);
  return buildStatusResponse(updated);
}

/**
 * In-memory mock KYC status metadata for frontend UI testing when the backend
 * is unavailable. Never stores image/document binary data and never claims
 * frontend-only face recognition or government ID verification succeeded.
 */
export const mockSecurityService: SecurityService = {
  mode: "mock",

  async submitFaceScan(
    payload: FaceScanSubmitRequest
  ): Promise<FaceScanSubmitResponse> {
    if (!payload.imageBlob || payload.imageBlob.size === 0) {
      throw new Error("Captured image is empty.");
    }

    await delay(500);
    const current = readPersistedDevKycState();
    const now = new Date().toISOString();

    const updated: MockKycState = {
      ...current,
      faceScanStatus: "VERIFIED",
      faceScanSubmittedAt: now,
      updatedAt: now,
    };
    writePersistedDevKycState(updated);

    const existingProfile = readDate2Storage<Record<string, unknown> | null>(
      getScopedDate2Key(DATE2_STORAGE_KEYS.profile),
      null
    );
    if (existingProfile) {
      writeDate2Storage(getScopedDate2Key(DATE2_STORAGE_KEYS.profile), {
        ...existingProfile,
        faceVerified: true,
      });
    }
    const sessionUser = readDate2Storage<Record<string, unknown> | null>(
      DATE2_STORAGE_KEYS.session,
      null
    );
    if (sessionUser) {
      writeDate2Storage(DATE2_STORAGE_KEYS.session, {
        ...sessionUser,
        faceVerified: true,
      });
    }

    return {
      status: "VERIFIED",
      overallStatus: deriveOverallStatus(updated),
      submissionId: "mock-face-submission",
      submittedAt: now,
      isMockResponse: true,
      message:
        "Face scan verified in local demo mode.",
    };
  },

  async submitDocumentVerify(
    payload: DocumentVerifyRequest
  ): Promise<DocumentVerifyResponse> {
    payload.onProgress?.(20);
    await delay(180);
    payload.onProgress?.(60);
    await delay(200);
    payload.onProgress?.(100);
    await delay(140);

    const current = readPersistedDevKycState();
    const now = new Date().toISOString();
    const refUpper = payload.documentReference?.trim().toUpperCase() ?? "";

    let docStatus: StepVerificationStatus = "VERIFIED";
    let statusMessage =
      `Document verified in local demo mode (${payload.country}).`;

    if (refUpper.startsWith("REJECT")) {
      docStatus = "REJECTED";
      statusMessage =
        "Document details could not be validated. Re-upload clear ID photos.";
    } else if (refUpper.startsWith("RETRY")) {
      docStatus = "RETRY_REQUIRED";
      statusMessage =
        "Captured document quality could not be confirmed. Retake and resubmit your ID.";
    } else if (refUpper.startsWith("FAIL")) {
      docStatus = "FAILED";
      statusMessage =
        "Document verification failed in local test trigger. Please retry submission.";
    }

    const updated: MockKycState = {
      ...current,
      documentStatus: docStatus,
      documentCountry: payload.country,
      documentType: payload.documentType,
      verificationMethod: "manual",
      verificationProvider: "manual",
      verifiedAt: docStatus === "VERIFIED" ? now : current.verifiedAt,
      documentSubmittedAt: now,
      updatedAt: now,
    };
    writePersistedDevKycState(updated);

    if (docStatus === "VERIFIED") {
      const existingProfile = readDate2Storage<Record<string, unknown> | null>(
        getScopedDate2Key(DATE2_STORAGE_KEYS.profile),
        null
      );
      if (existingProfile) {
        writeDate2Storage(getScopedDate2Key(DATE2_STORAGE_KEYS.profile), {
          ...existingProfile,
          docVerified: true,
          verificationProvider: "manual",
          countryCode: payload.country,
          verifiedDocType: payload.documentType,
          verifiedAt: now,
        });
      }
      const sessionUser = readDate2Storage<Record<string, unknown> | null>(
        DATE2_STORAGE_KEYS.session,
        null
      );
      if (sessionUser) {
        writeDate2Storage(DATE2_STORAGE_KEYS.session, {
          ...sessionUser,
          docVerified: true,
          verificationProvider: "manual",
          countryCode: payload.country,
          verifiedDocType: payload.documentType,
          verifiedAt: now,
        });
      }
    }

    return {
      status: docStatus,
      overallStatus: deriveOverallStatus(updated),
      submissionId: `mock-doc-${Date.now()}`,
      submittedAt: now,
      isMockResponse: true,
      message: statusMessage,
    };
  },

  async getKycStatus(signal?: AbortSignal): Promise<KycStatusResponse> {
    await delay(180, signal);
    const current = readPersistedDevKycState();
    return buildStatusResponse(current);
  },

  async initiateDigiLocker(
    payload: DigiLockerInitiateRequest
  ): Promise<DigiLockerInitiateResponse> {
    await delay(200);
    const callbackUrl = new URL(
      payload.redirectUri || "/auth/digilocker/callback",
      typeof window !== "undefined" ? window.location.origin : "http://localhost:3000"
    );
    callbackUrl.searchParams.set("code", `demo_dl_${Date.now()}`);
    callbackUrl.searchParams.set("state", payload.state);
    callbackUrl.searchParams.set("status", "authorized");

    return {
      authorizationUrl: `${callbackUrl.pathname}${callbackUrl.search}`,
      state: payload.state,
      isMockResponse: true,
    };
  },

  async exchangeDigiLocker(
    payload: DigiLockerExchangeRequest
  ): Promise<DigiLockerExchangeResponse> {
    await delay(320);
    const current = readPersistedDevKycState();
    const now = new Date().toISOString();
    const docType = payload.docType ?? "PAN";

    const sessionUser = readDate2Storage<{ username?: string } | null>(
      DATE2_STORAGE_KEYS.session,
      null
    );
    const verifiedName = sessionUser?.username
      ? `@${sessionUser.username}`
      : "Verified Indian Resident";

    const updated: MockKycState = {
      ...current,
      documentStatus: "VERIFIED",
      documentCountry: "IN",
      verificationMethod: "digilocker",
      verificationProvider: "digilocker",
      verifiedDocType: docType,
      verifiedName,
      verifiedAt: now,
      documentSubmittedAt: now,
      updatedAt: now,
    };
    writePersistedDevKycState(updated);

    // Sync docVerified + DigiLocker metadata into localStorage profile & session
    const existingProfile = readDate2Storage<Record<string, unknown> | null>(
      getScopedDate2Key(DATE2_STORAGE_KEYS.profile),
      null
    );
    if (existingProfile) {
      writeDate2Storage(getScopedDate2Key(DATE2_STORAGE_KEYS.profile), {
        ...existingProfile,
        docVerified: true,
        verificationProvider: "digilocker",
        verificationMethod: "digilocker",
        countryCode: "IN",
        verifiedDocType: docType,
        verifiedName,
        verifiedAt: now,
      });
    }

    if (sessionUser) {
      writeDate2Storage(DATE2_STORAGE_KEYS.session, {
        ...sessionUser,
        docVerified: true,
        verificationProvider: "digilocker",
        verificationMethod: "digilocker",
        countryCode: "IN",
        verifiedDocType: docType,
        verifiedAt: now,
      });
    }

    return {
      status: "VERIFIED",
      overallStatus: deriveOverallStatus(updated),
      verificationMethod: "digilocker",
      verifiedDocType: docType,
      verifiedName,
      verifiedAt: now,
      message: "DigiLocker identity verified successfully.",
      isMockResponse: true,
    };
  },

  async initiateGlobalId(
    payload: GlobalIdInitiateRequest
  ): Promise<GlobalIdInitiateResponse> {
    await delay(200);
    return {
      verificationUrl: payload.redirectUri || "/security-check",
      sessionToken: `mock-gid-${payload.countryCode}-${Date.now()}`,
      provider: "global_id",
      isMockResponse: true,
    };
  },

  async completeGlobalId(
    payload: GlobalIdCompleteRequest
  ): Promise<GlobalIdCompleteResponse> {
    await delay(300);
    const current = readPersistedDevKycState();
    const now = new Date().toISOString();

    const updated: MockKycState = {
      ...current,
      documentStatus: "VERIFIED",
      documentCountry: payload.countryCode,
      verificationMethod: "manual",
      verificationProvider: "global_id",
      verifiedDocType: payload.docType,
      verifiedAt: now,
      documentSubmittedAt: now,
      updatedAt: now,
    };
    writePersistedDevKycState(updated);

    const existingProfile = readDate2Storage<Record<string, unknown> | null>(
      getScopedDate2Key(DATE2_STORAGE_KEYS.profile),
      null
    );
    if (existingProfile) {
      writeDate2Storage(getScopedDate2Key(DATE2_STORAGE_KEYS.profile), {
        ...existingProfile,
        docVerified: true,
        verificationProvider: "global_id",
        countryCode: payload.countryCode,
        verifiedDocType: payload.docType,
        verifiedAt: now,
      });
    }

    const sessionUser = readDate2Storage<Record<string, unknown> | null>(
      DATE2_STORAGE_KEYS.session,
      null
    );
    if (sessionUser) {
      writeDate2Storage(DATE2_STORAGE_KEYS.session, {
        ...sessionUser,
        docVerified: true,
        verificationProvider: "global_id",
        countryCode: payload.countryCode,
        verifiedDocType: payload.docType,
        verifiedAt: now,
      });
    }

    return {
      status: "VERIFIED",
      overallStatus: deriveOverallStatus(updated),
      verificationProvider: "global_id",
      countryCode: payload.countryCode,
      verifiedDocType: payload.docType,
      verifiedAt: now,
      message: `Global ID verified for ${payload.countryCode}.`,
      isMockResponse: true,
    };
  },
};
