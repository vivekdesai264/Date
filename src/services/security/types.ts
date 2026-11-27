import type { AuthMode } from "@/services/auth/types";
import type { DocumentTypeId } from "@/lib/security/countries";

export type KycOverallStatus =
  | "NOT_STARTED"
  | "CAMERA_PERMISSION_REQUIRED"
  | "FACE_SCAN_SUBMITTED"
  | "DOCUMENT_SUBMITTED"
  | "VERIFICATION_PENDING"
  | "VERIFIED"
  | "VERIFICATION_FAILED"
  | "REJECTED"
  | "RETRY_REQUIRED";

export type StepVerificationStatus =
  | "NOT_STARTED"
  | "SUBMITTED"
  | "PENDING"
  | "VERIFIED"
  | "FAILED"
  | "REJECTED"
  | "RETRY_REQUIRED";

export interface FaceScanSubmitRequest {
  imageBlob: Blob;
  filename?: string;
}

export interface FaceScanSubmitResponse {
  status: StepVerificationStatus;
  overallStatus: KycOverallStatus;
  submissionId?: string;
  message: string;
  submittedAt?: string;
  isMockResponse?: boolean;
}

export interface DocumentVerifyRequest {
  country: string;
  documentType: DocumentTypeId;
  frontFile: File;
  backFile?: File | null;
  documentReference?: string;
  onProgress?: (percent: number) => void;
}

export interface DocumentVerifyResponse {
  status: StepVerificationStatus;
  overallStatus: KycOverallStatus;
  submissionId?: string;
  message: string;
  submittedAt?: string;
  isMockResponse?: boolean;
}

export type DigiLockerDocType = "PAN" | "DRIVING_LICENCE" | "DIGILOCKER_ID";
export type GlobalIdDocType = "PASSPORT" | "NATIONAL_ID" | "DRIVERS_LICENSE";
export type VerificationProvider = "digilocker" | "global_id" | "manual";

export interface GlobalIdInitiateRequest {
  countryCode: string;
  docType: GlobalIdDocType;
  redirectUri: string;
}

export interface GlobalIdInitiateResponse {
  verificationUrl: string;
  sessionToken: string;
  provider: string;
  isMockResponse?: boolean;
}

export interface GlobalIdCompleteRequest {
  countryCode: string;
  docType: GlobalIdDocType;
  sessionToken: string;
}

export interface GlobalIdCompleteResponse {
  status: StepVerificationStatus;
  overallStatus: KycOverallStatus;
  verificationProvider: "global_id";
  countryCode: string;
  verifiedDocType: GlobalIdDocType;
  verifiedAt: string;
  message: string;
  isMockResponse?: boolean;
}

export interface DigiLockerInitiateRequest {
  docType: DigiLockerDocType;
  redirectUri: string;
  codeChallenge: string;
  state: string;
}

export interface DigiLockerInitiateResponse {
  authorizationUrl: string;
  state: string;
  isMockResponse?: boolean;
}

export interface DigiLockerExchangeRequest {
  code: string;
  state: string;
  codeVerifier: string;
  docType?: DigiLockerDocType;
}

export interface DigiLockerExchangeResponse {
  status: StepVerificationStatus;
  overallStatus: KycOverallStatus;
  verificationMethod: "digilocker";
  verifiedDocType: DigiLockerDocType;
  verifiedName?: string;
  verifiedAt: string;
  message: string;
  isMockResponse?: boolean;
}

export interface KycStatusResponse {
  overallStatus: KycOverallStatus;
  faceScan: {
    status: StepVerificationStatus;
    submittedAt?: string;
    message?: string;
  };
  documentVerification: {
    status: StepVerificationStatus;
    country?: string;
    documentType?: DocumentTypeId;
    verificationMethod?: "manual" | "digilocker";
    verificationProvider?: VerificationProvider;
    verifiedDocType?: DigiLockerDocType | GlobalIdDocType;
    verifiedName?: string;
    verifiedAt?: string;
    submittedAt?: string;
    message?: string;
  };
  failureReason?: string;
  updatedAt?: string;
  isMockResponse?: boolean;
}

export class SecurityServiceError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(
    message: string,
    options?: {
      status?: number;
      code?: string;
    }
  ) {
    super(message);
    this.name = "SecurityServiceError";
    this.status = options?.status ?? 400;
    this.code = options?.code ?? "SECURITY_ERROR";
  }
}

export interface SecurityService {
  readonly mode: AuthMode;
  submitFaceScan(
    payload: FaceScanSubmitRequest
  ): Promise<FaceScanSubmitResponse>;
  submitDocumentVerify(
    payload: DocumentVerifyRequest
  ): Promise<DocumentVerifyResponse>;
  getKycStatus(signal?: AbortSignal): Promise<KycStatusResponse>;
  initiateDigiLocker(
    payload: DigiLockerInitiateRequest
  ): Promise<DigiLockerInitiateResponse>;
  exchangeDigiLocker(
    payload: DigiLockerExchangeRequest
  ): Promise<DigiLockerExchangeResponse>;
  initiateGlobalId(
    payload: GlobalIdInitiateRequest
  ): Promise<GlobalIdInitiateResponse>;
  completeGlobalId(
    payload: GlobalIdCompleteRequest
  ): Promise<GlobalIdCompleteResponse>;
}
