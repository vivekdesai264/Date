import {
  getScopedDate2Key,
  readDate2Storage,
  writeDate2Storage,
} from "@/lib/storage/date2Storage";

export interface CompanionReviewV2 {
  id: string;
  userName: string;
  rating: number;
  comment: string;
  date: string;
}

export interface CompanionProfileV2 {
  id: string;
  name: string;
  age: number;
  city: string;
  avatarUrl: string;
  tagLine: string;
  bio: string;
  hourlyRate: number;
  languages: string[];
  specialties: string[];
  rating: number;
  reviewCount: number;
  verified: boolean;
  backgroundChecked: boolean;
  reviews: CompanionReviewV2[];
}

export type CompanionBookingStateV2 =
  | "confirmed"
  | "in_progress"
  | "completed"
  | "cancelled"
  | "sos_triggered";

export type CompanionEscrowStatusV2 =
  | "held_in_escrow"
  | "released"
  | "safety_hold"
  | "refunded_demo";

export interface CompanionBookingV2 {
  id: string;
  companionId: string;
  companionName: string;
  companionAvatar: string;
  eventCategory: string;
  scheduledDate: string;
  scheduledTime: string;
  durationHours: number;
  venueName: string;
  venueLat: number;
  venueLng: number;
  totalAmountInr: number;
  checkInOtp: string;
  qrToken: string;
  state: CompanionBookingStateV2;
  escrowStatus: CompanionEscrowStatusV2;
  createdAt: string;
  lastTelemetryAt?: string;
}

export interface CompanionKycStatusRecordV2 {
  status: "not_started" | "pending_review" | "approved" | "rejected";
  countryName?: string;
  idType?: string;
  referenceId?: string;
  updatedAt?: string;
}

export const PUBLIC_VENUES_V2 = [
  {
    name: "Kala Ghoda Art Pavilion, Fort, Mumbai",
    lat: 18.9298,
    lng: 72.8331,
    type: "Cultural & Art District",
  },
  {
    name: "Subko Specialty Coffee Roasters, Bandra",
    lat: 19.0596,
    lng: 72.8295,
    type: "Queer-friendly Partner Café",
  },
  {
    name: "Third Wave Coffee Roasters, Indiranagar",
    lat: 12.9716,
    lng: 77.6412,
    type: "Public Coffeehouse",
  },
  {
    name: "India Habitat Centre, Lodhi Road, Delhi",
    lat: 28.5897,
    lng: 77.2249,
    type: "Public Cultural Hub",
  },
] as const;

export const COMPANION_CATALOG_V2: CompanionProfileV2[] = [
  {
    id: "comp_1",
    name: "Advika Sengupta",
    age: 26,
    city: "Mumbai",
    avatarUrl:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=600&q=80",
    tagLine: "Art curator & conversationalist for gallery events & theater",
    bio: "Passionate about contemporary South Asian art, literature, and indie cinema. Ideal companion for art exhibition previews, literary festivals, and formal dinners.",
    hourlyRate: 850,
    languages: ["English", "Hindi", "Bengali"],
    specialties: ["Gallery & Arts", "Theater", "Formal Dinner"],
    rating: 4.95,
    reviewCount: 38,
    verified: true,
    backgroundChecked: true,
    reviews: [
      {
        id: "rev_1",
        userName: "Karan M.",
        rating: 5.0,
        comment:
          "Advika was the perfect companion for the gallery opening — articulate and thoughtful.",
        date: "2 weeks ago",
      },
      {
        id: "rev_2",
        userName: "Pooja S.",
        rating: 4.9,
        comment:
          "Made attending the theatre solo feel welcoming and relaxed.",
        date: "1 month ago",
      },
    ],
  },
  {
    id: "comp_2",
    name: "Rohan Mehra",
    age: 28,
    city: "Delhi",
    avatarUrl:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=600&q=80",
    tagLine: "Tech founder & host for networking galas & industry expos",
    bio: "Comfortable at industry summits, investor dinners, and mixers. Great plus-one for breaking the ice in any professional or social setting.",
    hourlyRate: 1100,
    languages: ["English", "Hindi", "Punjabi"],
    specialties: ["Tech Conference", "Formal Dinner", "City Tour"],
    rating: 4.88,
    reviewCount: 45,
    verified: true,
    backgroundChecked: true,
    reviews: [
      {
        id: "rev_3",
        userName: "Vikram B.",
        rating: 5.0,
        comment: "Great company at the founder summit — smooth introductions.",
        date: "3 weeks ago",
      },
    ],
  },
  {
    id: "comp_3",
    name: "Kyra D'souza",
    age: 24,
    city: "Bengaluru",
    avatarUrl:
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=600&q=80",
    tagLine: "Queer-friendly culinary explorer & indie gig companion",
    bio: "Love discovering neighborhood cafés, specialty roasters, and acoustic indie gigs. Warm, affirming, and 100% inclusive company.",
    hourlyRate: 650,
    languages: ["English", "Hindi", "Konkani"],
    specialties: ["Queer Social", "Gallery & Arts", "Formal Dinner"],
    rating: 4.92,
    reviewCount: 29,
    verified: true,
    backgroundChecked: true,
    reviews: [
      {
        id: "rev_4",
        userName: "Sam V.",
        rating: 5.0,
        comment: "Kyra made the indie music fest feel super safe and fun.",
        date: "4 days ago",
      },
    ],
  },
];

const BOOKINGS_BASE_KEY = "date2_v2_companion_bookings";
const KYC_BASE_KEY = "date2_v2_companion_kyc";

function getBookingsKey(): string {
  return getScopedDate2Key(BOOKINGS_BASE_KEY);
}

function getKycKey(): string {
  return getScopedDate2Key(KYC_BASE_KEY);
}

// TODO(backend): GET /v1/companions
export function listCompanionsV2(filters?: {
  category?: string;
  maxRate?: number;
  language?: string;
  minRating?: number;
  search?: string;
}): CompanionProfileV2[] {
  const q = filters?.search?.trim().toLowerCase() ?? "";
  return COMPANION_CATALOG_V2.filter((c) => {
    if (
      filters?.category &&
      filters.category !== "All" &&
      !c.specialties.some((s) =>
        s.toLowerCase().includes(filters.category!.toLowerCase())
      )
    ) {
      return false;
    }
    if (typeof filters?.maxRate === "number" && c.hourlyRate > filters.maxRate) {
      return false;
    }
    if (
      filters?.language &&
      filters.language !== "All" &&
      !c.languages.includes(filters.language)
    ) {
      return false;
    }
    if (typeof filters?.minRating === "number" && c.rating < filters.minRating) {
      return false;
    }
    if (q) {
      return (
        c.name.toLowerCase().includes(q) ||
        c.city.toLowerCase().includes(q) ||
        c.tagLine.toLowerCase().includes(q) ||
        c.specialties.some((s) => s.toLowerCase().includes(q))
      );
    }
    return true;
  });
}

// TODO(backend): GET /v1/companions/{id}
export function getCompanionByIdV2(id: string): CompanionProfileV2 | null {
  return COMPANION_CATALOG_V2.find((c) => c.id === id) ?? null;
}

// TODO(backend): GET /v1/companions/bookings
export function readCompanionBookingsV2(): CompanionBookingV2[] {
  const raw = readDate2Storage<CompanionBookingV2[]>(getBookingsKey(), []);
  return Array.isArray(raw) ? raw : [];
}

export function getActiveCompanionBookingV2(): CompanionBookingV2 | null {
  return (
    readCompanionBookingsV2().find(
      (b) =>
        b.state === "confirmed" ||
        b.state === "in_progress" ||
        b.state === "sos_triggered"
    ) ?? null
  );
}

// TODO(backend): POST /v1/companions/bookings
export function createCompanionBookingV2(input: {
  companion: CompanionProfileV2;
  eventCategory: string;
  scheduledDate: string;
  scheduledTime: string;
  durationHours: number;
  venueName: string;
  venueLat: number;
  venueLng: number;
}): CompanionBookingV2 {
  const id = `bk_${Date.now()}`;
  const otp = String(Math.floor(1000 + Math.random() * 9000));
  const created: CompanionBookingV2 = {
    id,
    companionId: input.companion.id,
    companionName: input.companion.name,
    companionAvatar: input.companion.avatarUrl,
    eventCategory: input.eventCategory,
    scheduledDate: input.scheduledDate,
    scheduledTime: input.scheduledTime,
    durationHours: input.durationHours,
    venueName: input.venueName,
    venueLat: input.venueLat,
    venueLng: input.venueLng,
    totalAmountInr: input.companion.hourlyRate * input.durationHours,
    checkInOtp: otp,
    qrToken: `DATE2-ESCROW-${id}`,
    state: "confirmed",
    escrowStatus: "held_in_escrow",
    createdAt: new Date().toISOString(),
    lastTelemetryAt: new Date().toISOString(),
  };
  const next = [created, ...readCompanionBookingsV2()].slice(0, 20);
  writeDate2Storage(getBookingsKey(), next);
  return created;
}

// TODO(backend): POST /v1/bookings/{id}/checkin
export function checkInCompanionBookingV2(
  bookingId: string,
  enteredOtp: string
): { ok: boolean; error?: string; booking?: CompanionBookingV2 } {
  const list = readCompanionBookingsV2();
  const target = list.find((b) => b.id === bookingId);
  if (!target) {
    return { ok: false, error: "Booking not found." };
  }
  if (enteredOtp.trim() !== target.checkInOtp) {
    return {
      ok: false,
      error: `OTP mismatch. Enter the 4-digit code shown on your pass (${target.checkInOtp}).`,
    };
  }
  const updated: CompanionBookingV2 = {
    ...target,
    state: "in_progress",
    lastTelemetryAt: new Date().toISOString(),
  };
  writeDate2Storage(
    getBookingsKey(),
    list.map((b) => (b.id === bookingId ? updated : b))
  );
  return { ok: true, booking: updated };
}

// TODO(backend): POST /v1/bookings/{id}/sos
export function triggerCompanionSosV2(bookingId: string): CompanionBookingV2[] {
  const next = readCompanionBookingsV2().map((b) =>
    b.id === bookingId
      ? {
          ...b,
          state: "sos_triggered" as const,
          escrowStatus: "safety_hold" as const,
          lastTelemetryAt: new Date().toISOString(),
        }
      : b
  );
  writeDate2Storage(getBookingsKey(), next);
  return next;
}

export function completeCompanionBookingV2(
  bookingId: string
): CompanionBookingV2[] {
  const next = readCompanionBookingsV2().map((b) =>
    b.id === bookingId
      ? {
          ...b,
          state: "completed" as const,
          escrowStatus: "released" as const,
        }
      : b
  );
  writeDate2Storage(getBookingsKey(), next);
  return next;
}

export function cancelCompanionBookingV2(
  bookingId: string
): CompanionBookingV2[] {
  const next = readCompanionBookingsV2().map((b) =>
    b.id === bookingId
      ? {
          ...b,
          state: "cancelled" as const,
          escrowStatus: "refunded_demo" as const,
        }
      : b
  );
  writeDate2Storage(getBookingsKey(), next);
  return next;
}

// TODO(backend): GET /v1/companions/kyc/status
export function readCompanionKycStatusV2(): CompanionKycStatusRecordV2 {
  return readDate2Storage<CompanionKycStatusRecordV2>(getKycKey(), {
    status: "not_started",
  });
}

/**
 * Stores status and reference ID only — never writes ID document numbers or raw images to localStorage.
 */
// TODO(backend): POST /v1/companions/kyc
export function submitCompanionKycDemoV2(input: {
  countryName: string;
  idType: string;
}): CompanionKycStatusRecordV2 {
  const record: CompanionKycStatusRecordV2 = {
    status: "pending_review",
    countryName: input.countryName,
    idType: input.idType,
    referenceId: `CKYC-${Date.now().toString().slice(-6)}`,
    updatedAt: new Date().toISOString(),
  };
  writeDate2Storage(getKycKey(), record);
  return record;
}
