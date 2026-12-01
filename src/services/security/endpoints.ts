export const SECURITY_ENDPOINTS = {
  faceScan: "/v1/security/face-scan",
  documentVerify: "/v1/security/document-verify",
  kycStatus: "/v1/security/kyc-status",
  digilockerInitiate: "/v1/security/digilocker/initiate",
  digilockerExchange: "/v1/security/digilocker/exchange",
  globalIdInitiate: "/v1/security/global-id/initiate",
  globalIdComplete: "/v1/security/global-id/complete",
} as const;
