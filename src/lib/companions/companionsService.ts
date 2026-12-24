import {
  pushNotificationV2,
  readCompanionBookingsV2,
  writeCompanionBookingsV2,
  type CompanionBookingV2,
} from "@/lib/v2/date2V2State";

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
  photos: string[];
  tagLine: string;
  bio: string;
  hourlyRate: number;
  languages: string[];
  specialties: string[];
  rating: number;
  reviewCount: number;
  isVerified: boolean;
  isBackgroundChecked: boolean;
  reviews: CompanionReviewV2[];
}

export const COMPANION_EVENT_CATEGORIES = [
  "Gallery & Arts",
  "Theater",
  "Formal Dinner",
  "Tech Conference",
  "Business Dinner",
  "City Tour",
  "Queer Social",
  "Foodie Tours",
  "Concerts",
] as const;

export const COMPANIONS_CATALOG: CompanionProfileV2[] = [
  {
    id: "comp_1",
    name: "Advika Sengupta",
    age: 26,
    city: "Mumbai",
    avatarUrl:
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400",
    photos: [
      "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=600",
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=600",
    ],
    tagLine: "Art curator & conversationalist for gallery events & theater",
    bio: "Passionate about contemporary South Asian art, classical literature, and indie cinema. Ideal companion for art exhibition previews, literary festivals, and public dinners.",
    hourlyRate: 850,
    languages: ["English", "Hindi", "Bengali"],
    specialties: ["Gallery & Arts", "Theater", "Formal Dinner"],
    rating: 4.95,
    reviewCount: 38,
    isVerified: true,
    isBackgroundChecked: true,
    reviews: [
      {
        id: "rev_1",
        userName: "Karan M.",
        rating: 5.0,
        comment:
          "Advika was wonderful company for the Kala Ghoda gallery opening—articulate, punctual, and reassuring.",
        date: "2 weeks ago",
      },
      {
        id: "rev_2",
        userName: "Pooja S.",
        rating: 4.9,
        comment:
          "Attending theater solo felt celebratory and relaxed. Felt completely safe throughout.",
        date: "1 month ago",
      },
    ],
  },
  {
    id: "comp_2",
    name: "Rohan Mehra",
    age: 28,
    city: "Bengaluru",
    avatarUrl:
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400",
    photos: [
      "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=600",
      "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=600",
    ],
    tagLine: "Tech founder & host for networking galas & industry expos",
    bio: "Comfortable in startup mixers, angel dinners, and city heritage walks. Thoughtful wingman who adapts to formal or relaxed public social settings.",
    hourlyRate: 1100,
    languages: ["English", "Hindi", "Punjabi"],
    specialties: ["Tech Conference", "Business Dinner", "City Tour"],
    rating: 4.88,
    reviewCount: 45,
    isVerified: true,
    isBackgroundChecked: true,
    reviews: [
      {
        id: "rev_3",
        userName: "Vikram B.",
        rating: 5.0,
        comment:
          "Great conversation partner at the Indiranagar mixer—helped break the ice effortlessly.",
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
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=400",
    photos: [
      "https://images.unsplash.com/photo-1517841905240-472988babdf9?w=600",
    ],
    tagLine: "Queer-friendly culinary explorer & indie gig companion",
    bio: "Love discovering specialty coffee roasters, acoustic gigs, and book markets. Warm, welcoming, and 100% affirming public meetup space.",
    hourlyRate: 650,
    languages: ["English", "Hindi", "Konkani"],
    specialties: ["Queer Social", "Foodie Tours", "Concerts"],
    rating: 4.92,
    reviewCount: 29,
    isVerified: true,
    isBackgroundChecked: true,
    reviews: [
      {
        id: "rev_4",
        userName: "Sam V.",
        rating: 5.0,
        comment:
          "Kyra is an absolute delight—felt completely comfortable at the indie acoustic showcase.",
        date: "4 days ago",
      },
    ],
  },
];

export interface CompanionFilterParams {
  search?: string;
  category?: string;
  maxRate?: number;
  language?: string;
  minRating?: number;
}

// TODO(backend): GET /v1/companions
export async function fetchCompanions(
  filters: CompanionFilterParams = {}
): Promise<CompanionProfileV2[]> {
  await new Promise((r) => setTimeout(r, 120));
  const query = filters.search?.trim().toLowerCase() ?? "";
  return COMPANIONS_CATALOG.filter((c) => {
    if (query) {
      const haystack = `${c.name} ${c.city} ${c.tagLine} ${c.specialties.join(" ")} ${c.languages.join(" ")}`.toLowerCase();
      if (!haystack.includes(query)) return false;
    }
    if (filters.category && filters.category !== "All") {
      if (!c.specialties.includes(filters.category)) return false;
    }
    if (filters.maxRate && c.hourlyRate > filters.maxRate) {
      return false;
    }
    if (filters.language && filters.language !== "All") {
      if (!c.languages.includes(filters.language)) return false;
    }
    if (filters.minRating && c.rating < filters.minRating) {
      return false;
    }
    return true;
  });
}

// TODO(backend): GET /v1/companions/:id
export async function getCompanionById(
  id: string
): Promise<CompanionProfileV2 | null> {
  await new Promise((r) => setTimeout(r, 80));
  return COMPANIONS_CATALOG.find((c) => c.id === id) ?? null;
}

export function calculateEscrowBreakdown(
  hourlyRate: number,
  durationHours: number
) {
  const baseFare = hourlyRate * durationHours;
  const safetyFee = 49;
  const platformFee = Math.round(baseFare * 0.05);
  const totalAmount = baseFare + safetyFee + platformFee;
  return { baseFare, safetyFee, platformFee, totalAmount };
}

// TODO(backend): POST /v1/companions/bookings
export async function createDemoCompanionBooking(input: {
  companion: CompanionProfileV2;
  scheduledDateTime: string;
  durationHours: number;
  eventCategory: string;
  publicVenueName: string;
  publicVenueAddress: string;
}): Promise<CompanionBookingV2> {
  await new Promise((r) => setTimeout(r, 180));
  const id = `bk_${Date.now()}`;
  const fees = calculateEscrowBreakdown(
    input.companion.hourlyRate,
    input.durationHours
  );
  const booking: CompanionBookingV2 = {
    id,
    companionId: input.companion.id,
    companionName: input.companion.name,
    companionAvatar: input.companion.avatarUrl,
    scheduledDateTime: input.scheduledDateTime,
    durationHours: input.durationHours,
    eventCategory: input.eventCategory,
    publicVenueName: input.publicVenueName.trim(),
    publicVenueAddress: input.publicVenueAddress.trim(),
    hourlyRate: input.companion.hourlyRate,
    ...fees,
    escrowStatus: "held_in_escrow",
    bookingState: "confirmed",
    checkInOtp: "7492",
    qrCodeToken: `DATE2-ESCROW-CHECKIN-${id}`,
    createdAt: new Date().toISOString(),
  };
  const existing = readCompanionBookingsV2();
  writeCompanionBookingsV2([booking, ...existing]);
  pushNotificationV2({
    id: `notif-bk-${id}`,
    title: "Companion Demo booking created",
    message: `${input.companion.name} · ${booking.publicVenueName} (Demo escrow — no real payment held). Check-in OTP: 7492.`,
    category: "safety",
    href: `/companions/${encodeURIComponent(input.companion.id)}/book?bookingId=${encodeURIComponent(id)}`,
  });
  return booking;
}

// TODO(backend): POST /v1/bookings/:id/checkin
export function checkInCompanionBookingWithOtp(
  bookingId: string,
  otp: string
): { booking: CompanionBookingV2 | null; error?: string } {
  const list = readCompanionBookingsV2();
  const target = list.find((b) => b.id === bookingId);
  if (!target) {
    return { booking: null, error: "Booking not found." };
  }
  if (otp.trim() !== target.checkInOtp) {
    return {
      booking: null,
      error: `Invalid check-in OTP. Demo OTP for this session is ${target.checkInOtp}.`,
    };
  }
  const updated: CompanionBookingV2 = {
    ...target,
    bookingState: "in_progress",
    checkInTime: new Date().toISOString(),
  };
  writeCompanionBookingsV2(
    list.map((b) => (b.id === bookingId ? updated : b))
  );
  pushNotificationV2({
    id: `notif-checkin-${bookingId}`,
    title: "Safe check-in verified (Demo)",
    message: `Session with ${target.companionName} started at ${target.publicVenueName}.`,
    category: "safety",
    href: `/companions/${encodeURIComponent(target.companionId)}/book?bookingId=${encodeURIComponent(bookingId)}`,
  });
  return { booking: updated };
}

// TODO(backend): POST /v1/bookings/:id/complete
export function completeCompanionBooking(
  bookingId: string
): CompanionBookingV2 | null {
  const list = readCompanionBookingsV2();
  const target = list.find((b) => b.id === bookingId);
  if (!target) return null;
  const updated: CompanionBookingV2 = {
    ...target,
    bookingState: "completed",
    escrowStatus: "released_to_companion",
  };
  writeCompanionBookingsV2(
    list.map((b) => (b.id === bookingId ? updated : b))
  );
  return updated;
}

// TODO(backend): POST /v1/bookings/:id/cancel
export function cancelCompanionBooking(
  bookingId: string
): CompanionBookingV2 | null {
  const list = readCompanionBookingsV2();
  const target = list.find((b) => b.id === bookingId);
  if (!target) return null;
  const updated: CompanionBookingV2 = {
    ...target,
    bookingState: "cancelled",
    escrowStatus: "refunded",
  };
  writeCompanionBookingsV2(
    list.map((b) => (b.id === bookingId ? updated : b))
  );
  return updated;
}

// TODO(backend): POST /v1/bookings/:id/sos
export function triggerCompanionBookingSos(
  bookingId: string
): CompanionBookingV2 | null {
  const list = readCompanionBookingsV2();
  const target = list.find((b) => b.id === bookingId);
  if (!target) return null;
  const updated: CompanionBookingV2 = {
    ...target,
    bookingState: "sos_triggered",
  };
  writeCompanionBookingsV2(
    list.map((b) => (b.id === bookingId ? updated : b))
  );
  pushNotificationV2({
    id: `notif-sos-${bookingId}-${Date.now()}`,
    title: "SOS confirmation opened (Demo)",
    message: `Logged safety flag on ${target.publicVenueName}. Date² did NOT dispatch emergency services.`,
    category: "safety",
    href: `/companions/${encodeURIComponent(target.companionId)}/book?bookingId=${encodeURIComponent(bookingId)}`,
  });
  return updated;
}
