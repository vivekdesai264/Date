import {
  canFreezeEscrow,
  canPublishTaxonomy,
  canReviewAppeals,
  canReviewKyc,
  canTriggerRefund,
  type AdminRole,
} from "@/lib/roles";
import { SEX_OPTIONS } from "@/lib/profile/personalInfoConfig";
import { COMMON_GROUND_TAGS } from "@/lib/app/coreAppData";
import {
  DATE2_STORAGE_KEYS,
  readDate2Storage,
} from "@/lib/storage/date2Storage";

const API_BASE =
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8080";

const ADMIN_STORE_KEY = "date2_pod02_admin_mock_store_v1";

async function adminFetch<T>(
  path: string,
  options?: RequestInit
): Promise<T | null> {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(options?.headers ?? {}),
      },
      credentials: "include",
    });
    if (!res.ok) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

/* -------------------------------------------------------------------------- */
/* 1. Taxonomy Manager                                                        */
/* -------------------------------------------------------------------------- */

export type TaxonomyCategory =
  | "gender_identity"
  | "custom_pronoun"
  | "sexual_orientation"
  | "interest_tag";

export interface TaxonomyItem {
  id: string;
  category: TaxonomyCategory;
  label: string;
  slug: string;
  sortOrder: number;
  active: boolean;
  localeEn?: string;
  localeHi?: string;
  description?: string;
}

const CLIENT_DERIVED_GENDER_ITEMS: TaxonomyItem[] = SEX_OPTIONS.map(
  (opt, index) => ({
    id: `tax-client-sex-${opt.id.toLowerCase()}`,
    category: "gender_identity" as const,
    label: opt.label,
    slug: opt.id.toLowerCase(),
    sortOrder: index + 1,
    active: true,
    localeEn: opt.label,
    localeHi: opt.label,
    description: `Synced from client SEX_OPTIONS (${opt.id})`,
  })
);

const CLIENT_DERIVED_INTEREST_ITEMS: TaxonomyItem[] = COMMON_GROUND_TAGS.map(
  (tag, index) => ({
    id: `tax-client-tag-${index + 1}`,
    category: "interest_tag" as const,
    label: tag,
    slug: tag
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, ""),
    sortOrder: index + 1,
    active: true,
    localeEn: tag,
    description: "Synced from client COMMON_GROUND_TAGS",
  })
);

export const INITIAL_TAXONOMY_ITEMS: TaxonomyItem[] = [
  ...CLIENT_DERIVED_GENDER_ITEMS,
  {
    id: "tax-1",
    category: "gender_identity",
    label: "Non-binary",
    slug: "non-binary",
    sortOrder: CLIENT_DERIVED_GENDER_ITEMS.length + 1,
    active: true,
    localeEn: "Non-binary",
    localeHi: "नॉन-बाइनरी",
    description: "Inclusive non-binary gender identity",
  },
  {
    id: "tax-4",
    category: "gender_identity",
    label: "Genderqueer",
    slug: "genderqueer",
    sortOrder: CLIENT_DERIVED_GENDER_ITEMS.length + 2,
    active: true,
    localeEn: "Genderqueer",
  },
  {
    id: "tax-5",
    category: "custom_pronoun",
    label: "they/them",
    slug: "they-them",
    sortOrder: 1,
    active: true,
    localeEn: "they/them",
  },
  {
    id: "tax-6",
    category: "custom_pronoun",
    label: "she/they",
    slug: "she-they",
    sortOrder: 2,
    active: true,
    localeEn: "she/they",
  },
  {
    id: "tax-7",
    category: "custom_pronoun",
    label: "he/they",
    slug: "he-they",
    sortOrder: 3,
    active: true,
    localeEn: "he/they",
  },
  {
    id: "tax-8",
    category: "sexual_orientation",
    label: "Queer",
    slug: "queer",
    sortOrder: 1,
    active: true,
    localeEn: "Queer",
  },
  {
    id: "tax-9",
    category: "sexual_orientation",
    label: "Demisexual",
    slug: "demisexual",
    sortOrder: 2,
    active: true,
    localeEn: "Demisexual",
  },
  {
    id: "tax-10",
    category: "sexual_orientation",
    label: "Pansexual",
    slug: "pansexual",
    sortOrder: 3,
    active: true,
    localeEn: "Pansexual",
  },
  ...CLIENT_DERIVED_INTEREST_ITEMS,
  {
    id: "tax-13",
    category: "interest_tag",
    label: "Vinyl collecting",
    slug: "vinyl-collecting",
    sortOrder: CLIENT_DERIVED_INTEREST_ITEMS.length + 1,
    active: false,
    localeEn: "Vinyl collecting",
  },
];

/* -------------------------------------------------------------------------- */
/* 2. Moderation Incident Feed & Appeals                                      */
/* -------------------------------------------------------------------------- */

export type TriggerSource = "NLP" | "TFLite NSFW";
export type IncidentStatus =
  | "AUTO_BANNED"
  | "APPEAL_PENDING"
  | "UPHELD"
  | "REINSTATED";

export interface ModerationIncident {
  id: string;
  subjectHash: string;
  triggerSource: TriggerSource;
  violationCategory: string;
  confidenceScore: number;
  autoBanTimestamp: string;
  status: IncidentStatus;
  excerptRedacted: string;
  appealStatement?: string;
}

export const INITIAL_MODERATION_INCIDENTS: ModerationIncident[] = [
  {
    id: "INC-9042",
    subjectHash: "usr_hash_7f3a91c2",
    triggerSource: "NLP",
    violationCategory: "Harassment / Coercive language",
    confidenceScore: 94.6,
    autoBanTimestamp: "2026-11-29 14:18 IST",
    status: "APPEAL_PENDING",
    excerptRedacted:
      "[Redacted chat snippet flagged for repeated boundary-violating phrasing]",
    appealStatement:
      "I was quoting a movie line in context and did not intend any harm. Requesting human review.",
  },
  {
    id: "INC-9041",
    subjectHash: "usr_hash_3b8e10d4",
    triggerSource: "TFLite NSFW",
    violationCategory: "Explicit media threshold exceeded",
    confidenceScore: 98.2,
    autoBanTimestamp: "2026-11-29 13:52 IST",
    status: "AUTO_BANNED",
    excerptRedacted: "[On-device TFLite frame hash blocked prior to upload]",
  },
  {
    id: "INC-9039",
    subjectHash: "usr_hash_9c12f4a0",
    triggerSource: "TFLite NSFW",
    violationCategory: "Swimwear false-positive candidate",
    confidenceScore: 76.4,
    autoBanTimestamp: "2026-11-29 11:09 IST",
    status: "APPEAL_PENDING",
    excerptRedacted:
      "[Beach portrait flagged by edge classifier — no nudity reported]",
    appealStatement: "Photo was taken at Goa beach in normal swimwear.",
  },
  {
    id: "INC-9037",
    subjectHash: "usr_hash_2d40aa19",
    triggerSource: "NLP",
    violationCategory: "Hate speech / Deadnaming slur",
    confidenceScore: 96.1,
    autoBanTimestamp: "2026-11-29 09:30 IST",
    status: "AUTO_BANNED",
    excerptRedacted: "[Redacted message blocked by inclusive-safety NLP model]",
  },
  {
    id: "INC-9035",
    subjectHash: "usr_hash_51d0e8b9",
    triggerSource: "NLP",
    violationCategory: "Off-platform financial solicitation",
    confidenceScore: 91.8,
    autoBanTimestamp: "2026-11-28 22:41 IST",
    status: "UPHELD",
    excerptRedacted:
      "[Redacted message requesting UPI transfer prior to meeting]",
  },
];

/* -------------------------------------------------------------------------- */
/* 3. Financial Reconciliation Dashboard                                      */
/* -------------------------------------------------------------------------- */

export type LedgerPlanType =
  | "UPI_AUTOPAY_50"
  | "UPI_AUTOPAY_100"
  | "PAY_PER_PLAN_29"
  | "PAY_PER_PLAN_49"
  | "DATE_ESCROW_80_20";

export type SettlementStatus =
  | "SETTLED"
  | "PENDING_SETTLEMENT"
  | "GRACE_PERIOD"
  | "REFUNDED"
  | "DISPUTE_FROZEN";

export interface PaymentTransaction {
  id: string;
  ledgerRef: string;
  createdAt: string;
  userHash: string;
  planType: LedgerPlanType;
  grossInr: number;
  platformSplitInr: number;
  partnerEscrowInr: number;
  razorpayPaymentId: string;
  settlementStatus: SettlementStatus;
  mandateGraceEndsAt?: string;
}

export const INITIAL_PAYMENT_TRANSACTIONS: PaymentTransaction[] = [
  {
    id: "TXN-5501",
    ledgerRef: "DE-20261129-01",
    createdAt: "2026-11-29 14:40",
    userHash: "usr_hash_41a9c2",
    planType: "DATE_ESCROW_80_20",
    grossInr: 1500,
    platformSplitInr: 300,
    partnerEscrowInr: 1200,
    razorpayPaymentId: "pay_P9xLm21Q8a",
    settlementStatus: "SETTLED",
  },
  {
    id: "TXN-5500",
    ledgerRef: "DE-20261129-02",
    createdAt: "2026-11-29 13:15",
    userHash: "usr_hash_88b2e1",
    planType: "UPI_AUTOPAY_100",
    grossInr: 100,
    platformSplitInr: 100,
    partnerEscrowInr: 0,
    razorpayPaymentId: "pay_P9xKk10Z4m",
    settlementStatus: "GRACE_PERIOD",
    mandateGraceEndsAt: "2026-12-02 13:15",
  },
  {
    id: "TXN-5499",
    ledgerRef: "DE-20261129-03",
    createdAt: "2026-11-29 11:50",
    userHash: "usr_hash_12f7a3",
    planType: "UPI_AUTOPAY_50",
    grossInr: 50,
    platformSplitInr: 50,
    partnerEscrowInr: 0,
    razorpayPaymentId: "pay_P9xHj88W2p",
    settlementStatus: "SETTLED",
  },
  {
    id: "TXN-5498",
    ledgerRef: "DE-20261128-09",
    createdAt: "2026-11-28 20:10",
    userHash: "usr_hash_63c4d9",
    planType: "PAY_PER_PLAN_49",
    grossInr: 49,
    platformSplitInr: 49,
    partnerEscrowInr: 0,
    razorpayPaymentId: "pay_P9wTr41K7n",
    settlementStatus: "PENDING_SETTLEMENT",
  },
  {
    id: "TXN-5497",
    ledgerRef: "DE-20261128-04",
    createdAt: "2026-11-28 16:05",
    userHash: "usr_hash_90e1b5",
    planType: "PAY_PER_PLAN_29",
    grossInr: 29,
    platformSplitInr: 29,
    partnerEscrowInr: 0,
    razorpayPaymentId: "pay_P9wPq19M3x",
    settlementStatus: "REFUNDED",
  },
  {
    id: "TXN-5496",
    ledgerRef: "DE-20261128-01",
    createdAt: "2026-11-28 10:25",
    userHash: "usr_hash_77d8c1",
    planType: "DATE_ESCROW_80_20",
    grossInr: 2500,
    platformSplitInr: 500,
    partnerEscrowInr: 2000,
    razorpayPaymentId: "pay_P9wMn02L9v",
    settlementStatus: "SETTLED",
  },
];

/* -------------------------------------------------------------------------- */
/* 4. Admin KYC Review Queue (NO raw biometric selfies!)                      */
/* -------------------------------------------------------------------------- */

export type KycQueueStatus = "FLAGGED" | "PENDING" | "APPROVED" | "REJECTED";

export interface KycAuditEntry {
  id: string;
  timestamp: string;
  actorRole: string;
  decision: "APPROVED" | "REJECTED" | "ESCALATED";
  reasonCode: string;
  note: string;
}

export interface KycReviewItem {
  id: string;
  userHash: string;
  priority: "FLAGGED" | "PENDING";
  status: KycQueueStatus;
  submittedAt: string;
  documentType: "AADHAAR_DIGILOCKER" | "PASSPORT" | "DRIVING_LICENSE";
  ocrFields: {
    fullName: string;
    dateOfBirth: string;
    maskedDocNumber: string;
    issuingState: string;
  };
  livenessConfidence: number;
  faceMatchConfidence: number;
  flagReason?: string;
  auditLog: KycAuditEntry[];
}

export const KYC_REASON_CODES = [
  "OCR_MATCH_VERIFIED",
  "HIGH_CONFIDENCE_DIGILOCKER",
  "OCR_DOB_MISMATCH",
  "DOCUMENT_EXPIRED_OR_BLURRY",
  "LOW_LIVENESS_CONFIDENCE",
  "SUSPECTED_TEMPLATE_TAMPERING",
] as const;

export const INITIAL_KYC_QUEUE: KycReviewItem[] = [
  {
    id: "KYC-3012",
    userHash: "usr_hash_a81d22",
    priority: "FLAGGED",
    status: "FLAGGED",
    submittedAt: "2026-11-29 14:12 IST",
    documentType: "DRIVING_LICENSE",
    ocrFields: {
      fullName: "Aarav Kulkarni",
      dateOfBirth: "1996-04-18",
      maskedDocNumber: "KA01-XXXX-4921",
      issuingState: "Karnataka",
    },
    livenessConfidence: 96.4,
    faceMatchConfidence: 71.2,
    flagReason: "Face-to-ID match confidence fell between 70%–80% threshold.",
    auditLog: [
      {
        id: "AUD-101",
        timestamp: "2026-11-29 14:12 IST",
        actorRole: "SYSTEM_OCR",
        decision: "ESCALATED",
        reasonCode: "LOW_LIVENESS_CONFIDENCE",
        note: "Routed to manual queue; raw biometric frame purged from memory.",
      },
    ],
  },
  {
    id: "KYC-3015",
    userHash: "usr_hash_c44e09",
    priority: "PENDING",
    status: "PENDING",
    submittedAt: "2026-11-29 14:35 IST",
    documentType: "AADHAAR_DIGILOCKER",
    ocrFields: {
      fullName: "Meera Nair",
      dateOfBirth: "1998-09-03",
      maskedDocNumber: "XXXX-XXXX-8140",
      issuingState: "Kerala",
    },
    livenessConfidence: 99.1,
    faceMatchConfidence: 95.8,
    auditLog: [],
  },
  {
    id: "KYC-3018",
    userHash: "usr_hash_f19b33",
    priority: "PENDING",
    status: "PENDING",
    submittedAt: "2026-11-29 15:04 IST",
    documentType: "PASSPORT",
    ocrFields: {
      fullName: "Kabir Deshmukh",
      dateOfBirth: "1995-11-22",
      maskedDocNumber: "Z48XXXX91",
      issuingState: "Maharashtra",
    },
    livenessConfidence: 97.6,
    faceMatchConfidence: 93.4,
    auditLog: [],
  },
];

/* -------------------------------------------------------------------------- */
/* 5. Live SOS Emergency Dispatch Map                                         */
/* -------------------------------------------------------------------------- */

export interface SosIncident {
  id: string;
  bookingRef: string;
  status: "ACTIVE_SOS" | "CHECKED_IN" | "RESOLVED";
  venueName: string;
  poiRadiusMeters: number;
  checkInMethod: "OTP" | "QR";
  checkInStatus: "VERIFIED_AT_VENUE" | "SOS_TRIGGERED";
  triggeredAt: string;
  lat: number;
  lng: number;
  gpsTrail: Array<{ lat: number; lng: number; time: string }>;
  emergencyContacts: Array<{ relation: string; maskedPhone: string }>;
  escrowFrozen: boolean;
  linkedTransactionId: string;
}

export const INITIAL_SOS_INCIDENTS: SosIncident[] = [
  {
    id: "SOS-701",
    bookingRef: "BK-88412",
    status: "ACTIVE_SOS",
    venueName: "Third Wave Roasters · Indiranagar",
    poiRadiusMeters: 120,
    checkInMethod: "QR",
    checkInStatus: "SOS_TRIGGERED",
    triggeredAt: "2026-11-29 15:42 IST",
    lat: 12.9718,
    lng: 77.6412,
    gpsTrail: [
      { lat: 12.9715, lng: 77.6409, time: "15:39" },
      { lat: 12.9717, lng: 77.6411, time: "15:41" },
      { lat: 12.9718, lng: 77.6412, time: "15:42" },
    ],
    emergencyContacts: [
      { relation: "Primary Contact (Sister)", maskedPhone: "+91 ••••••4812" },
      { relation: "Local Precinct Dispatch", maskedPhone: "112 / Indiranagar PS" },
    ],
    escrowFrozen: false,
    linkedTransactionId: "TXN-5501",
  },
  {
    id: "SOS-700",
    bookingRef: "BK-88409",
    status: "CHECKED_IN",
    venueName: "Araku Coffee · 12th Main",
    poiRadiusMeters: 100,
    checkInMethod: "OTP",
    checkInStatus: "VERIFIED_AT_VENUE",
    triggeredAt: "2026-11-29 15:10 IST",
    lat: 12.9701,
    lng: 77.6388,
    gpsTrail: [{ lat: 12.9701, lng: 77.6388, time: "15:10" }],
    emergencyContacts: [
      { relation: "Trusted Friend", maskedPhone: "+91 ••••••9031" },
    ],
    escrowFrozen: false,
    linkedTransactionId: "TXN-5496",
  },
];

/* -------------------------------------------------------------------------- */
/* Persisted Store + Service Actions                                          */
/* -------------------------------------------------------------------------- */

export interface AdminMockStore {
  taxonomy: TaxonomyItem[];
  moderation: ModerationIncident[];
  transactions: PaymentTransaction[];
  kycQueue: KycReviewItem[];
  sosIncidents: SosIncident[];
}

const DEFAULT_STORE: AdminMockStore = {
  taxonomy: INITIAL_TAXONOMY_ITEMS,
  moderation: INITIAL_MODERATION_INCIDENTS,
  transactions: INITIAL_PAYMENT_TRANSACTIONS,
  kycQueue: INITIAL_KYC_QUEUE,
  sosIncidents: INITIAL_SOS_INCIDENTS,
};

export function readAdminMockStore(): AdminMockStore {
  if (typeof window === "undefined") return DEFAULT_STORE;
  try {
    const raw = window.localStorage.getItem(ADMIN_STORE_KEY);
    if (!raw) return DEFAULT_STORE;
    const parsed = JSON.parse(raw) as Partial<AdminMockStore>;
    return {
      taxonomy: parsed.taxonomy ?? DEFAULT_STORE.taxonomy,
      moderation: parsed.moderation ?? DEFAULT_STORE.moderation,
      transactions: parsed.transactions ?? DEFAULT_STORE.transactions,
      kycQueue: parsed.kycQueue ?? DEFAULT_STORE.kycQueue,
      sosIncidents: parsed.sosIncidents ?? DEFAULT_STORE.sosIncidents,
    };
  } catch {
    return DEFAULT_STORE;
  }
}

export function writeAdminMockStore(store: AdminMockStore): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(ADMIN_STORE_KEY, JSON.stringify(store));
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Read-only inspection of client-side localStorage keys (DATE2_STORAGE_KEYS)
 * so /admin/* reflects live local client activity when available without
 * modifying any client state or reading/exposing raw biometric images.
 */
export function readClientTelemetrySummary(): {
  hasLocalKyc: boolean;
  localKycStatus: string | null;
  hasLocalBilling: boolean;
} {
  const kycRaw = readDate2Storage<Record<string, unknown> | null>(
    DATE2_STORAGE_KEYS.kyc,
    null
  );
  const billingRaw = readDate2Storage<Record<string, unknown> | null>(
    DATE2_STORAGE_KEYS.billing,
    null
  );
  return {
    hasLocalKyc: Boolean(kycRaw),
    localKycStatus:
      kycRaw && typeof kycRaw.status === "string" ? kycRaw.status : null,
    hasLocalBilling: Boolean(billingRaw),
  };
}

export function resetAdminMockStore(): AdminMockStore {
  writeAdminMockStore(DEFAULT_STORE);
  return DEFAULT_STORE;
}

export async function fetchTaxonomyItems(): Promise<TaxonomyItem[]> {
  const live = await adminFetch<TaxonomyItem[]>("/v1/admin/taxonomy");
  return live ?? readAdminMockStore().taxonomy;
}

export function saveTaxonomyItemsLocal(items: TaxonomyItem[]): void {
  const store = readAdminMockStore();
  writeAdminMockStore({ ...store, taxonomy: items });
}

export async function publishTaxonomySnapshot(
  items: TaxonomyItem[],
  role: AdminRole
): Promise<{ ok: boolean; publishedAt: string; message: string }> {
  if (!canPublishTaxonomy(role)) {
    return {
      ok: false,
      publishedAt: "",
      message: "Unauthorized: Super Admin role required to publish live taxonomy.",
    };
  }
  saveTaxonomyItemsLocal(items);
  const live = await adminFetch<{ ok: boolean; publishedAt: string }>(
    "/v1/admin/taxonomy/publish",
    {
      method: "POST",
      body: JSON.stringify({ items, role }),
    }
  );
  if (live) {
    return {
      ok: live.ok,
      publishedAt: live.publishedAt,
      message: "Published taxonomy schema to live client apps.",
    };
  }
  return {
    ok: true,
    publishedAt: new Date().toISOString(),
    message: `Published ${items.filter((i) => i.active).length} active taxonomy labels (local staging sync).`,
  };
}

export async function fetchModerationIncidents(): Promise<ModerationIncident[]> {
  const live = await adminFetch<ModerationIncident[]>(
    "/v1/admin/moderation/incidents"
  );
  return live ?? readAdminMockStore().moderation;
}

export async function submitModerationAppealDecision(
  incidentId: string,
  decision: "UPHELD" | "REINSTATED",
  role: AdminRole
): Promise<ModerationIncident[]> {
  const store = readAdminMockStore();
  if (!canReviewAppeals(role)) {
    return store.moderation;
  }
  await adminFetch(`/v1/admin/moderation/incidents/${incidentId}/appeal`, {
    method: "POST",
    body: JSON.stringify({ decision, role }),
  });
  const nextModeration = store.moderation.map((inc) =>
    inc.id === incidentId ? { ...inc, status: decision } : inc
  );
  writeAdminMockStore({ ...store, moderation: nextModeration });
  return nextModeration;
}

export async function fetchPaymentTransactions(): Promise<PaymentTransaction[]> {
  const live = await adminFetch<PaymentTransaction[]>(
    "/v1/admin/finance/transactions"
  );
  return live ?? readAdminMockStore().transactions;
}

export async function submitRefundTransaction(
  txnId: string,
  role: AdminRole
): Promise<PaymentTransaction[]> {
  const store = readAdminMockStore();
  if (!canTriggerRefund(role)) {
    return store.transactions;
  }
  await adminFetch(`/v1/admin/finance/transactions/${txnId}/refund`, {
    method: "POST",
    body: JSON.stringify({ role }),
  });
  const nextTxns = store.transactions.map((t) =>
    t.id === txnId
      ? { ...t, settlementStatus: "REFUNDED" as SettlementStatus }
      : t
  );
  writeAdminMockStore({ ...store, transactions: nextTxns });
  return nextTxns;
}

export async function fetchKycQueue(): Promise<KycReviewItem[]> {
  const live = await adminFetch<KycReviewItem[]>("/v1/admin/kyc/queue");
  return live ?? readAdminMockStore().kycQueue;
}

export async function submitKycDecision(
  kycId: string,
  entry: KycAuditEntry,
  decision: "APPROVED" | "REJECTED",
  role: AdminRole
): Promise<KycReviewItem[]> {
  const store = readAdminMockStore();
  if (!canReviewKyc(role)) {
    return store.kycQueue;
  }
  await adminFetch(`/v1/admin/kyc/queue/${kycId}/decision`, {
    method: "POST",
    body: JSON.stringify({ decision, reasonCode: entry.reasonCode, note: entry.note, role }),
  });
  const nextQueue = store.kycQueue.map((item) =>
    item.id === kycId
      ? {
          ...item,
          status: decision as KycQueueStatus,
          auditLog: [entry, ...item.auditLog],
        }
      : item
  );
  writeAdminMockStore({ ...store, kycQueue: nextQueue });
  return nextQueue;
}

export async function fetchSosIncidents(): Promise<SosIncident[]> {
  const live = await adminFetch<SosIncident[]>("/v1/admin/sos/incidents");
  return live ?? readAdminMockStore().sosIncidents;
}

export async function toggleSosEscrowFreeze(
  incidentId: string,
  role: AdminRole
): Promise<SosIncident[]> {
  const store = readAdminMockStore();
  if (!canFreezeEscrow(role)) {
    return store.sosIncidents;
  }
  await adminFetch(`/v1/admin/sos/incidents/${incidentId}/escrow-freeze`, {
    method: "POST",
    body: JSON.stringify({ role }),
  });
  let linkedTxnId = "";
  let nextFrozen = false;
  const nextSos = store.sosIncidents.map((inc) => {
    if (inc.id !== incidentId) return inc;
    linkedTxnId = inc.linkedTransactionId;
    nextFrozen = !inc.escrowFrozen;
    return { ...inc, escrowFrozen: nextFrozen };
  });
  const nextTxns = store.transactions.map((t) => {
    if (t.id !== linkedTxnId) return t;
    return {
      ...t,
      settlementStatus: (nextFrozen
        ? "DISPUTE_FROZEN"
        : "SETTLED") as SettlementStatus,
    };
  });
  writeAdminMockStore({ ...store, sosIncidents: nextSos, transactions: nextTxns });
  return nextSos;
}
