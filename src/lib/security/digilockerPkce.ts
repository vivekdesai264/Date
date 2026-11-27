import type { DigiLockerDocType } from "@/services/security/types";

const DIGILOCKER_TX_KEY = "date2_digilocker_oauth_tx";

export interface DigiLockerOAuthTransaction {
  state: string;
  codeVerifier: string;
  docType: DigiLockerDocType;
  createdAt: number;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export function generateDigiLockerState(): string {
  if (typeof window !== "undefined" && window.crypto?.getRandomValues) {
    const buf = new Uint8Array(16);
    window.crypto.getRandomValues(buf);
    return toBase64Url(buf);
  }
  return `dl-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export async function generatePkcePair(): Promise<{
  codeVerifier: string;
  codeChallenge: string;
}> {
  const randomBytes = new Uint8Array(32);
  if (typeof window !== "undefined" && window.crypto?.getRandomValues) {
    window.crypto.getRandomValues(randomBytes);
  } else {
    for (let i = 0; i < randomBytes.length; i += 1) {
      randomBytes[i] = Math.floor(Math.random() * 256);
    }
  }

  const codeVerifier = toBase64Url(randomBytes);

  if (typeof window !== "undefined" && window.crypto?.subtle) {
    const encoded = new TextEncoder().encode(codeVerifier);
    const digest = await window.crypto.subtle.digest("SHA-256", encoded);
    return {
      codeVerifier,
      codeChallenge: toBase64Url(new Uint8Array(digest)),
    };
  }

  return {
    codeVerifier,
    codeChallenge: codeVerifier,
  };
}

export function saveDigiLockerTransaction(tx: DigiLockerOAuthTransaction): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.setItem(DIGILOCKER_TX_KEY, JSON.stringify(tx));
  } catch {
    // Ignore storage errors
  }
}

export function readDigiLockerTransaction(): DigiLockerOAuthTransaction | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.sessionStorage.getItem(DIGILOCKER_TX_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as DigiLockerOAuthTransaction;
  } catch {
    return null;
  }
}

export function clearDigiLockerTransaction(): void {
  if (typeof window === "undefined") return;
  try {
    window.sessionStorage.removeItem(DIGILOCKER_TX_KEY);
  } catch {
    // Ignore storage errors
  }
}
