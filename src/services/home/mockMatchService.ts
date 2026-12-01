import { addMockConversationFromMatch } from "@/services/chat/mockChatService";
import {
  DATE2_STORAGE_KEYS,
  readDate2Storage,
  writeDate2Storage,
} from "@/lib/storage/date2Storage";
import type {
  CandidateProfile,
  MatchDeckResponse,
  MatchService,
  SwipeRequest,
  SwipeResponse,
} from "./types";

const MOCK_CANDIDATES: CandidateProfile[] = [
  {
    id: "cand-1",
    name: "Ananya",
    age: 24,
    location: "Indiranagar, Bengaluru",
    distanceKm: 2.1,
    pronouns: "she/her",
    orientation: "Bisexual",
    isHeteroOnly: false,
    compatibilityScore: 95,
    verified: true,
    occupation: "Editorial Illustrator",
    photoUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=800&q=80",
    bio: "Sketchbook in my tote, lo-fi playlists on loop, and always hunting for the best filter coffee.",
    interests: ["Food & Cafes", "Art", "Music", "Travel", "Movies"],
    sharedInterests: ["Food & Cafes", "Art"],
  },
  {
    id: "cand-2",
    name: "Rohan",
    age: 27,
    location: "Bandra, Mumbai",
    distanceKm: 3.4,
    pronouns: "he/him",
    orientation: "Straight",
    isHeteroOnly: true,
    compatibilityScore: 89,
    verified: true,
    occupation: "Product Architect",
    photoUrl: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80",
    bio: "Weekend vinyl collector, coastal runner, and minimalist espresso enthusiast.",
    interests: ["Music", "Sports", "Food & Cafes", "Travel"],
    sharedInterests: ["Music", "Food & Cafes"],
  },
  {
    id: "cand-3",
    name: "Maya",
    age: 25,
    location: "Koramangala, Bengaluru",
    distanceKm: 1.5,
    pronouns: "they/them",
    orientation: "Queer",
    isHeteroOnly: false,
    compatibilityScore: 97,
    verified: true,
    occupation: "UX Researcher",
    photoUrl: "https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=800&q=80",
    bio: "Board game host, indie film geek, and plant parent to 14 thriving ferns.",
    interests: ["Gaming", "Movies", "Art", "Food & Cafes"],
    sharedInterests: ["Movies", "Gaming", "Food & Cafes"],
  },
  {
    id: "cand-4",
    name: "Kabir",
    age: 28,
    location: "Hauz Khas, Delhi",
    distanceKm: 4.8,
    pronouns: "he/they",
    orientation: "Pansexual",
    isHeteroOnly: false,
    compatibilityScore: 92,
    verified: true,
    occupation: "Data Storyteller",
    photoUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=800&q=80",
    bio: "Sunrise trail runner, trivia captain, and amateur sourdough baker.",
    interests: ["Outdoors", "Sports", "Food & Cafes", "Gaming"],
    sharedInterests: ["Outdoors", "Food & Cafes"],
  },
  {
    id: "cand-5",
    name: "Priya",
    age: 26,
    location: "Jubilee Hills, Hyderabad",
    distanceKm: 2.9,
    pronouns: "she/they",
    orientation: "Bisexual",
    isHeteroOnly: false,
    compatibilityScore: 94,
    verified: true,
    occupation: "Creative Director",
    photoUrl: "https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=800&q=80",
    bio: "Gallery hopping on Saturdays, late-night street tacos, and synth-pop concerts.",
    interests: ["Art", "Music", "Food & Cafes", "Travel"],
    sharedInterests: ["Art", "Music"],
  },
  {
    id: "cand-6",
    name: "Alok",
    age: 29,
    location: "Koregaon Park, Pune",
    distanceKm: 5.2,
    pronouns: "they/he",
    orientation: "Queer",
    isHeteroOnly: false,
    compatibilityScore: 91,
    verified: true,
    occupation: "Sound Designer",
    photoUrl: "https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=800&q=80",
    bio: "Field recording in quiet forests, modular synths, and cozy bookstore cafés.",
    interests: ["Music", "Outdoors", "Movies", "Food & Cafes"],
    sharedInterests: ["Music", "Outdoors"],
  },
  {
    id: "cand-7",
    name: "Tanya",
    age: 23,
    location: "Colaba, Mumbai",
    distanceKm: 3.1,
    pronouns: "she/her",
    orientation: "Lesbian",
    isHeteroOnly: false,
    compatibilityScore: 93,
    verified: true,
    occupation: "Marine Biologist",
    photoUrl: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=800&q=80",
    bio: "Tidepool explorer, documentary addict, and always down for coastal cycling.",
    interests: ["Outdoors", "Travel", "Movies", "Sports"],
    sharedInterests: ["Travel", "Movies"],
  },
  {
    id: "cand-8",
    name: "Zoe",
    age: 26,
    location: "HSR Layout, Bengaluru",
    distanceKm: 1.8,
    pronouns: "she/they",
    orientation: "Queer",
    isHeteroOnly: false,
    compatibilityScore: 96,
    verified: true,
    occupation: "Game Narrative Writer",
    photoUrl: "https://images.unsplash.com/photo-1529626455594-4ff0802cfb7e?auto=format&fit=crop&w=800&q=80",
    bio: "Writing branching RPG dialogue by day, climbing boulders and baking brownies by night.",
    interests: ["Gaming", "Sports", "Art", "Food & Cafes"],
    sharedInterests: ["Gaming", "Art"],
  },
  {
    id: "cand-9",
    name: "Aarav",
    age: 27,
    location: "Indiranagar, Bengaluru",
    distanceKm: 2.3,
    pronouns: "he/him",
    orientation: "Straight",
    isHeteroOnly: true,
    compatibilityScore: 86,
    verified: true,
    occupation: "Product Designer",
    photoUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80",
    bio: "Acoustic guitar tinkerer, badminton doubles partner, and mountain trail regular.",
    interests: ["Music", "Sports", "Outdoors", "Food & Cafes"],
    sharedInterests: ["Food & Cafes"],
  },
  {
    id: "cand-10",
    name: "Meera",
    age: 25,
    location: "Bandra, Mumbai",
    distanceKm: 3.9,
    pronouns: "she/her",
    orientation: "Bisexual",
    isHeteroOnly: false,
    compatibilityScore: 94,
    verified: true,
    occupation: "Spatial Architect",
    photoUrl: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=800&q=80",
    bio: "Into indie cinema, coastal road trips, and hidden street food alleys.",
    interests: ["Movies", "Travel", "Food & Cafes", "Art"],
    sharedInterests: ["Movies", "Food & Cafes"],
  },
  {
    id: "cand-11",
    name: "Dev",
    age: 28,
    location: "Connaught Place, Delhi",
    distanceKm: 6.1,
    pronouns: "he/him",
    orientation: "Gay",
    isHeteroOnly: false,
    compatibilityScore: 90,
    verified: true,
    occupation: "Culinary Curator",
    photoUrl: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=800&q=80",
    bio: "Pop-up supper clubs, jazz vinyls, and weekend heritage walks.",
    interests: ["Food & Cafes", "Music", "Travel", "Art"],
    sharedInterests: ["Food & Cafes", "Music"],
  },
  {
    id: "cand-12",
    name: "Nia",
    age: 24,
    location: "Whitefield, Bengaluru",
    distanceKm: 7.4,
    pronouns: "they/them",
    orientation: "Asexual",
    isHeteroOnly: false,
    compatibilityScore: 92,
    verified: true,
    occupation: "Ceramicist",
    photoUrl: "https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?auto=format&fit=crop&w=800&q=80",
    bio: "Wheel-thrown stoneware, quiet tea ceremonies, and cozy co-op video games.",
    interests: ["Art", "Gaming", "Food & Cafes", "Movies"],
    sharedInterests: ["Art", "Gaming"],
  },
  {
    id: "cand-13",
    name: "Ishaan",
    age: 26,
    location: "Powai, Mumbai",
    distanceKm: 4.5,
    pronouns: "he/him",
    orientation: "Straight",
    isHeteroOnly: true,
    compatibilityScore: 85,
    verified: true,
    occupation: "Climate Tech Engineer",
    photoUrl: "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=800&q=80",
    bio: "Kayaking at dawn, sci-fi paperbacks, and perfecting cold brew recipes.",
    interests: ["Outdoors", "Sports", "Food & Cafes", "Travel"],
    sharedInterests: ["Outdoors"],
  },
  {
    id: "cand-14",
    name: "Rhea",
    age: 27,
    location: "Banjara Hills, Hyderabad",
    distanceKm: 3.7,
    pronouns: "she/her",
    orientation: "Demisexual",
    isHeteroOnly: false,
    compatibilityScore: 93,
    verified: true,
    occupation: "Bookstore Owner",
    photoUrl: "https://images.unsplash.com/photo-1521119989659-a83eee488004?auto=format&fit=crop&w=800&q=80",
    bio: "Deep conversations over matcha, indie theater, and slow Sunday mornings.",
    interests: ["Art", "Movies", "Food & Cafes", "Music"],
    sharedInterests: ["Movies", "Food & Cafes"],
  },
  {
    id: "cand-15",
    name: "Vikram",
    age: 30,
    location: "Koramangala, Bengaluru",
    distanceKm: 1.9,
    pronouns: "he/they",
    orientation: "Gay",
    isHeteroOnly: false,
    compatibilityScore: 88,
    verified: true,
    occupation: "Motion Designer",
    photoUrl: "https://images.unsplash.com/photo-1488161628813-04466f872be2?auto=format&fit=crop&w=800&q=80",
    bio: "3D typography nerd, rooftop cinema fan, and weekend dog-park regular.",
    interests: ["Art", "Movies", "Gaming", "Travel"],
    sharedInterests: ["Art", "Movies"],
  },
  {
    id: "cand-16",
    name: "Sara",
    age: 25,
    location: "Salt Lake, Kolkata",
    distanceKm: 4.2,
    pronouns: "she/they",
    orientation: "Pansexual",
    isHeteroOnly: false,
    compatibilityScore: 95,
    verified: true,
    occupation: "Botanical Illustrator",
    photoUrl: "https://images.unsplash.com/photo-1519699047748-de8e457a634e?auto=format&fit=crop&w=800&q=80",
    bio: "Pressed-flower journals, acoustic concerts, and spontaneous train journeys.",
    interests: ["Art", "Travel", "Music", "Outdoors"],
    sharedInterests: ["Art", "Music", "Travel"],
  },
];

// Deterministic subset of mock candidates that simulate a mutual match on Like / Super Like
const MUTUAL_MATCH_IDS = new Set([
  "cand-1",
  "cand-3",
  "cand-5",
  "cand-8",
  "cand-10",
  "cand-16",
]);

const swipedIds = new Set<string>(
  readDate2Storage<string[]>(DATE2_STORAGE_KEYS.matches, [])
);

function persistSwipedIds(): void {
  writeDate2Storage(DATE2_STORAGE_KEYS.matches, Array.from(swipedIds));
}

export function unswipeMockCandidate(candidateId: string): void {
  swipedIds.delete(candidateId);
  persistSwipedIds();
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

export const mockMatchService: MatchService = {
  mode: "mock",

  async getDeck(signal?: AbortSignal): Promise<MatchDeckResponse> {
    await delay(220, signal);
    const remaining = MOCK_CANDIDATES.filter((c) => !swipedIds.has(c.id));

    if (remaining.length === 0) {
      swipedIds.clear();
      persistSwipedIds();
      return {
        candidates: [...MOCK_CANDIDATES],
        isMockResponse: true,
      };
    }

    return {
      candidates: remaining,
      isMockResponse: true,
    };
  },

  async swipe(payload: SwipeRequest): Promise<SwipeResponse> {
    await delay(180);
    swipedIds.add(payload.candidateId);
    persistSwipedIds();

    const candidate = MOCK_CANDIDATES.find((c) => c.id === payload.candidateId);

    if (
      (payload.action === "LIKE" || payload.action === "SUPER_LIKE") &&
      candidate &&
      (MUTUAL_MATCH_IDS.has(candidate.id) || payload.action === "SUPER_LIKE")
    ) {
      const conversation = addMockConversationFromMatch({
        participantId: candidate.id,
        name: candidate.name,
        age: candidate.age,
        location: candidate.location,
        interests: candidate.interests,
      });

      return {
        matched: true,
        conversationId: conversation.id,
        matchedUser: {
          id: candidate.id,
          name: candidate.name,
          photoUrl: candidate.photoUrl,
        },
        message: `You and ${candidate.name} matched!`,
        isMockResponse: true,
      };
    }

    return {
      matched: false,
      isMockResponse: true,
    };
  },
};
