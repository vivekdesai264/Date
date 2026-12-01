import type { PortalCity } from "@/portals/guards/PortalSessionContext";
import type { Role } from "@/portals/auth/roles";

export type CityName = Exclude<PortalCity, "ALL">;

export interface AuditLogEntry {
  id: string;
  actorId: string;
  actorRole: Role;
  actingAs?: Role;
  module: "kyc" | "moderation" | "sos" | "taxonomy" | "finance" | "partner" | "auth";
  action: string;
  targetRef: string;
  reasonCode: string;
  note?: string;
  createdAt: string;
}

/** Strictly OCR fields & confidence scores — zero biometric media fields */
export interface KycQueueItem {
  id: string;
  userRef: string;
  city: CityName;
  priority: "flagged" | "pending";
  idType: "Aadhaar" | "PAN" | "Passport" | "Driving Licence";
  initials: string;
  last4Digits: string;
  dobYear: number;
  expiryYear: number;
  issuingAuthority: string;
  ocrConfidence: number;
  matchConfidence: number;
  flagReason?: string;
  submittedAt: string;
  status: "pending" | "flagged" | "approved" | "rejected";
}

export interface ModerationIncident {
  id: string;
  violationRef: string;
  userRef: string;
  city: CityName;
  triggerSource: "NLP Text Classifier" | "WebRTC NSFW Vision";
  confidence: number;
  severity: "high" | "medium";
  categoryCode: string;
  autoBanAt: string;
  appealStatus: "none" | "pending_appeal" | "upheld" | "reinstated";
  appealSummary?: string;
  biometricHashPrefix: string;
}

export interface SosBookingMarker {
  bookingId: string;
  userRef: string;
  venueName: string;
  neighborhood: string;
  city: CityName;
  xPct: number;
  yPct: number;
  checkInStatus: "otp_verified" | "qr_checked_in" | "awaiting_checkin" | "sos_triggered";
  sosPriority: "normal" | "high";
  escrowFrozen: boolean;
  escrowAmountInr: number;
  emergencyContactMasked: string;
  gpsTrail: readonly { lat: number; lng: number; time: string }[];
  updatedAt: string;
}

export type TaxonomyGroup = "gender" | "pronouns" | "orientation" | "interests";

export interface TaxonomyItem {
  id: string;
  group: TaxonomyGroup;
  code: string;
  labelEn: string;
  labelHi: string;
  active: boolean;
  sortOrder: number;
}

export interface FinanceLedgerPair {
  txId: string;
  userRef: string;
  city: CityName;
  stream: "autopay_50" | "autopay_100" | "date_plan_29" | "date_plan_49" | "companion_escrow";
  debitAccount: string;
  creditAccount: string;
  amountInr: number;
  companionShareInr: number;
  platformFeeInr: number;
  settlementStatus: "settled" | "pending_razorpay" | "grace_period" | "refunded";
  mandateState: "active" | "failed_mandate" | "one_time";
  createdAt: string;
}

export interface PartnerRedemptionRecord {
  id: string;
  code: string;
  bookingRef: string;
  venueName: string;
  city: CityName;
  discountPercent: 10;
  billAmountInr: number | null;
  finalPayableInr: number | null;
  redeemedAt: string;
}

export const INITIAL_KYC_QUEUE: readonly KycQueueItem[] = [
  {
    id: "kyc-101",
    userRef: "u_6d19c431",
    city: "Delhi NCR",
    priority: "flagged",
    idType: "PAN",
    initials: "A. K.",
    last4Digits: "491B",
    dobYear: 1998,
    expiryYear: 2034,
    issuingAuthority: "Income Tax Dept. of India",
    ocrConfidence: 82,
    matchConfidence: 71,
    flagReason: "DOB year mismatch against onboarding declaration (1997 vs 1998)",
    submittedAt: "2026-12-01T11:45:00.000Z",
    status: "flagged",
  },
  {
    id: "kyc-102",
    userRef: "u_9c12df08",
    city: "Bengaluru",
    priority: "pending",
    idType: "Aadhaar",
    initials: "M. S.",
    last4Digits: "7720",
    dobYear: 1999,
    expiryYear: 2036,
    issuingAuthority: "UIDAI DigiLocker",
    ocrConfidence: 97,
    matchConfidence: 95,
    submittedAt: "2026-12-01T12:10:00.000Z",
    status: "pending",
  },
  {
    id: "kyc-103",
    userRef: "u_3b55ea19",
    city: "Mumbai",
    priority: "pending",
    idType: "Passport",
    initials: "R. V.",
    last4Digits: "8104",
    dobYear: 1996,
    expiryYear: 2031,
    issuingAuthority: "MEA Mumbai RPO",
    ocrConfidence: 94,
    matchConfidence: 91,
    submittedAt: "2026-12-01T10:30:00.000Z",
    status: "pending",
  },
  {
    id: "kyc-104",
    userRef: "u_1e90bc77",
    city: "Pune",
    priority: "flagged",
    idType: "Driving Licence",
    initials: "N. P.",
    last4Digits: "3392",
    dobYear: 2000,
    expiryYear: 2029,
    issuingAuthority: "MH-12 Pune RTO",
    ocrConfidence: 76,
    matchConfidence: 79,
    flagReason: "Glare on MRZ/issuing seal triggered secondary OCR check",
    submittedAt: "2026-12-01T09:15:00.000Z",
    status: "flagged",
  },
];

export const INITIAL_MODERATION_INCIDENTS: readonly ModerationIncident[] = [
  {
    id: "inc-401",
    violationRef: "vio_88a12",
    userRef: "u_6d19c431",
    city: "Delhi NCR",
    triggerSource: "NLP Text Classifier",
    confidence: 96,
    severity: "high",
    categoryCode: "HARASSMENT_SOLICITATION",
    autoBanAt: "2026-12-01T11:20:00.000Z",
    appealStatus: "pending_appeal",
    appealSummary: "Appellant states phrasing was taken out of context during restaurant debate.",
    biometricHashPrefix: "bioh_9f44d1",
  },
  {
    id: "inc-402",
    violationRef: "vio_52c09",
    userRef: "u_0f21de44",
    city: "Mumbai",
    triggerSource: "WebRTC NSFW Vision",
    confidence: 93,
    severity: "high",
    categoryCode: "WEBRTC_EXPLICIT_FRAME",
    autoBanAt: "2026-12-01T08:40:00.000Z",
    appealStatus: "pending_appeal",
    appealSummary: "Appellant claims low-light camera glitch caused false NSFW detection.",
    biometricHashPrefix: "bioh_2a81c7",
  },
  {
    id: "inc-403",
    violationRef: "vio_19b77",
    userRef: "u_5a77c012",
    city: "Bengaluru",
    triggerSource: "NLP Text Classifier",
    confidence: 78,
    severity: "medium",
    categoryCode: "OFF_PLATFORM_PHISHING",
    autoBanAt: "2026-11-30T19:05:00.000Z",
    appealStatus: "reinstated",
    biometricHashPrefix: "bioh_6c19e0",
  },
  {
    id: "inc-404",
    violationRef: "vio_73d40",
    userRef: "u_81cc39ab",
    city: "Pune",
    triggerSource: "WebRTC NSFW Vision",
    confidence: 98,
    severity: "high",
    categoryCode: "WEBRTC_EXPLICIT_FRAME",
    autoBanAt: "2026-11-29T22:15:00.000Z",
    appealStatus: "upheld",
    biometricHashPrefix: "bioh_4d08a3",
  },
];

export const INITIAL_SOS_BOOKINGS: readonly SosBookingMarker[] = [
  {
    bookingId: "BK-9041",
    userRef: "u_7f3a9c12",
    venueName: "Third Wave Roasters",
    neighborhood: "Indiranagar",
    city: "Bengaluru",
    xPct: 34,
    yPct: 42,
    checkInStatus: "qr_checked_in",
    sosPriority: "normal",
    escrowFrozen: false,
    escrowAmountInr: 1200,
    emergencyContactMasked: "+91 98*** **410",
    gpsTrail: [
      { lat: 12.9768, lng: 77.6389, time: "18:02" },
      { lat: 12.9781, lng: 77.6401, time: "18:09" },
      { lat: 12.9784, lng: 77.6408, time: "18:14" },
    ],
    updatedAt: "2026-12-01T12:44:00.000Z",
  },
  {
    bookingId: "BK-9088",
    userRef: "u_4b8e21a0",
    venueName: "Subko Craft Bakehouse",
    neighborhood: "Bandra West",
    city: "Mumbai",
    xPct: 68,
    yPct: 32,
    checkInStatus: "sos_triggered",
    sosPriority: "high",
    escrowFrozen: false,
    escrowAmountInr: 1800,
    emergencyContactMasked: "+91 97*** **882",
    gpsTrail: [
      { lat: 19.0574, lng: 72.8268, time: "18:10" },
      { lat: 19.0589, lng: 72.8288, time: "18:16" },
      { lat: 19.0596, lng: 72.8295, time: "18:20" },
    ],
    updatedAt: "2026-12-01T12:50:00.000Z",
  },
  {
    bookingId: "BK-9114",
    userRef: "u_2e70aa54",
    venueName: "The Daily Roast Yard",
    neighborhood: "Koregaon Park",
    city: "Pune",
    xPct: 26,
    yPct: 71,
    checkInStatus: "otp_verified",
    sosPriority: "normal",
    escrowFrozen: false,
    escrowAmountInr: 1500,
    emergencyContactMasked: "+91 99*** **215",
    gpsTrail: [
      { lat: 18.5349, lng: 73.8911, time: "17:45" },
      { lat: 18.5362, lng: 73.8939, time: "17:58" },
    ],
    updatedAt: "2026-12-01T12:30:00.000Z",
  },
  {
    bookingId: "BK-9129",
    userRef: "u_6d19c431",
    venueName: "Blue Tokai Sanctuary",
    neighborhood: "Khan Market",
    city: "Delhi NCR",
    xPct: 74,
    yPct: 68,
    checkInStatus: "awaiting_checkin",
    sosPriority: "normal",
    escrowFrozen: false,
    escrowAmountInr: 2400,
    emergencyContactMasked: "+91 96*** **104",
    gpsTrail: [
      { lat: 28.5988, lng: 77.2241, time: "18:11" },
      { lat: 28.6001, lng: 77.227, time: "18:18" },
    ],
    updatedAt: "2026-12-01T12:48:00.000Z",
  },
];

export const INITIAL_TAXONOMY_ITEMS: readonly TaxonomyItem[] = [
  { id: "tax-g1", group: "gender", code: "male", labelEn: "Male", labelHi: "पुरुष", active: true, sortOrder: 1 },
  { id: "tax-g2", group: "gender", code: "female", labelEn: "Female", labelHi: "महिला", active: true, sortOrder: 2 },
  { id: "tax-g3", group: "gender", code: "trans", labelEn: "Trans", labelHi: "ट्रांस", active: true, sortOrder: 3 },
  { id: "tax-g4", group: "gender", code: "others", labelEn: "Others", labelHi: "अन्य", active: true, sortOrder: 4 },
  { id: "tax-p1", group: "pronouns", code: "she_her", labelEn: "she/her", labelHi: "वह (स्त्रीलिंग)", active: true, sortOrder: 1 },
  { id: "tax-p2", group: "pronouns", code: "he_him", labelEn: "he/him", labelHi: "वह (पुल्लिंग)", active: true, sortOrder: 2 },
  { id: "tax-p3", group: "pronouns", code: "they_them", labelEn: "they/them", labelHi: "वे", active: true, sortOrder: 3 },
  { id: "tax-o1", group: "orientation", code: "straight", labelEn: "Straight", labelHi: "विषमलैंगिक", active: true, sortOrder: 1 },
  { id: "tax-o2", group: "orientation", code: "bisexual", labelEn: "Bisexual", labelHi: "उभयलैंगिक", active: true, sortOrder: 2 },
  { id: "tax-o3", group: "orientation", code: "queer", labelEn: "Queer", labelHi: "क्वीर", active: true, sortOrder: 3 },
  { id: "tax-i1", group: "interests", code: "coffee", labelEn: "Filter Coffee & Cafes", labelHi: "कॉफ़ी और कैफ़े", active: true, sortOrder: 1 },
  { id: "tax-i2", group: "interests", code: "vinyl", labelEn: "Vinyl & Indie Gigs", labelHi: "इंडि संगीत", active: true, sortOrder: 2 },
  { id: "tax-i3", group: "interests", code: "museums", labelEn: "Art Galleries", labelHi: "कला दीर्घा", active: true, sortOrder: 3 },
  { id: "tax-i4", group: "interests", code: "cycling", labelEn: "Dawn Cycling", labelHi: "साइकिलिंग", active: false, sortOrder: 4 },
];

export const INITIAL_FINANCE_LEDGER: readonly FinanceLedgerPair[] = [
  {
    txId: "TX-8801",
    userRef: "u_7f3a9c12",
    city: "Bengaluru",
    stream: "autopay_100",
    debitAccount: "razorpay_clearing_inr",
    creditAccount: "revenue_sub_premium",
    amountInr: 100,
    companionShareInr: 0,
    platformFeeInr: 100,
    settlementStatus: "settled",
    mandateState: "active",
    createdAt: "2026-12-01T08:12:00.000Z",
  },
  {
    txId: "TX-8802",
    userRef: "u_4b8e21a0",
    city: "Mumbai",
    stream: "autopay_50",
    debitAccount: "razorpay_clearing_inr",
    creditAccount: "revenue_sub_plus",
    amountInr: 50,
    companionShareInr: 0,
    platformFeeInr: 50,
    settlementStatus: "grace_period",
    mandateState: "failed_mandate",
    createdAt: "2026-12-01T09:05:00.000Z",
  },
  {
    txId: "TX-8803",
    userRef: "u_2e70aa54",
    city: "Pune",
    stream: "date_plan_49",
    debitAccount: "upi_collect_clearing",
    creditAccount: "revenue_date_pass_49",
    amountInr: 49,
    companionShareInr: 0,
    platformFeeInr: 49,
    settlementStatus: "settled",
    mandateState: "one_time",
    createdAt: "2026-12-01T10:15:00.000Z",
  },
  {
    txId: "TX-8804",
    userRef: "u_9c12df08",
    city: "Bengaluru",
    stream: "date_plan_29",
    debitAccount: "upi_collect_clearing",
    creditAccount: "revenue_date_pass_29",
    amountInr: 29,
    companionShareInr: 0,
    platformFeeInr: 29,
    settlementStatus: "pending_razorpay",
    mandateState: "one_time",
    createdAt: "2026-12-01T11:02:00.000Z",
  },
  {
    txId: "TX-8805",
    userRef: "u_8a44b902",
    city: "Pune",
    stream: "companion_escrow",
    debitAccount: "escrow_trust_pool",
    creditAccount: "companion_payable_80_fee_20",
    amountInr: 1500,
    companionShareInr: 1200,
    platformFeeInr: 300,
    settlementStatus: "settled",
    mandateState: "one_time",
    createdAt: "2026-11-30T19:40:00.000Z",
  },
  {
    txId: "TX-8806",
    userRef: "u_6d19c431",
    city: "Delhi NCR",
    stream: "companion_escrow",
    debitAccount: "escrow_trust_pool",
    creditAccount: "companion_payable_80_fee_20",
    amountInr: 2000,
    companionShareInr: 1600,
    platformFeeInr: 400,
    settlementStatus: "pending_razorpay",
    mandateState: "one_time",
    createdAt: "2026-12-01T07:30:00.000Z",
  },
];

export const INITIAL_REDEMPTION_HISTORY: readonly PartnerRedemptionRecord[] = [
  {
    id: "red-01",
    code: "D2-DEL-1094",
    bookingRef: "BK-8840",
    venueName: "Blue Tokai Sanctuary, Khan Market",
    city: "Delhi NCR",
    discountPercent: 10,
    billAmountInr: 1600,
    finalPayableInr: 1440,
    redeemedAt: "2026-11-28T19:15:00.000Z",
  },
];

export const INITIAL_AUDIT_LOG: readonly AuditLogEntry[] = [
  {
    id: "aud-01",
    actorId: "adm_mod_04",
    actorRole: "MODERATOR",
    module: "moderation",
    action: "UPHOLD_BAN",
    targetRef: "vio_73d40",
    reasonCode: "CONFIRMED_EXPLICIT_STREAM",
    note: "Biometric hash retained on blacklist.",
    createdAt: "2026-11-30T22:45:00.000Z",
  },
  {
    id: "aud-02",
    actorId: "adm_tax_02",
    actorRole: "TAXONOMY_MANAGER",
    module: "taxonomy",
    action: "PUBLISH_SNAPSHOT_v14",
    targetRef: "schema:v14",
    reasonCode: "QUARTERLY_INCLUSIVITY_UPDATE",
    createdAt: "2026-11-29T15:10:00.000Z",
  },
];
