export type CoupleGameId =
  | "truth_or_dare"
  | "most_likely_to"
  | "would_you_rather"
  | "love_language"
  | "date_night_spinner";

export interface CoupleGameCatalogItem {
  id: CoupleGameId;
  name: string;
  description: string;
  estimatedTime: string;
}

export const COUPLE_GAMES_CATALOG: CoupleGameCatalogItem[] = [
  {
    id: "truth_or_dare",
    name: "Truth or Dare",
    description:
      "Pick Truth or Dare (or spin randomly) for playful, flirty, and relationship prompts.",
    estimatedTime: "3–5 min",
  },
  {
    id: "most_likely_to",
    name: "Most Likely To",
    description:
      "Vote on who is most likely to plan a spontaneous trip or fall asleep during a movie.",
    estimatedTime: "2–3 min",
  },
  {
    id: "would_you_rather",
    name: "Would You Rather (Couple)",
    description:
      "Compare side-by-side date and relationship choices to discover your shared vibe.",
    estimatedTime: "2–4 min",
  },
  {
    id: "love_language",
    name: "Vibe & Love Language Check",
    description:
      "Light questions on communication, affection styles, and ideal date energy.",
    estimatedTime: "3–4 min",
  },
  {
    id: "date_night_spinner",
    name: "Date Night Spinner",
    description:
      "Spin a mood-filtered couple activity idea and send it straight to your chat.",
    estimatedTime: "1–2 min",
  },
];

export const TRUTH_PROMPTS: string[] = [
  "What is one small gesture on a first date that instantly wins you over?",
  "What is your most memorable spontaneous weekend story?",
  "What song is on repeat for you right now when you are in a good mood?",
  "What is one green flag you always look for in a partner?",
  "If we planned a surprise day trip tomorrow, where would you take us?",
];

export const DARE_PROMPTS: string[] = [
  "Send a 1-sentence voice-style text describing your ideal Saturday evening.",
  "Drop your favorite comfort food emoji combo in chat and explain why.",
  "Share the most recent photo-worthy spot you visited in your city.",
  "Give your match a playful nickname based on their profile bio.",
  "Pick a movie for our next virtual watch night and pitch it in 10 words.",
];

export const MOST_LIKELY_PROMPTS: {
  id: string;
  prompt: string;
  partnerPick: "me" | "match";
}[] = [
  {
    id: "ml-1",
    prompt: "Most likely to plan a spontaneous weekend road trip",
    partnerPick: "match",
  },
  {
    id: "ml-2",
    prompt: "Most likely to fall asleep 20 minutes into a late-night movie",
    partnerPick: "me",
  },
  {
    id: "ml-3",
    prompt: "Most likely to discover the best hidden coffee spot in town",
    partnerPick: "match",
  },
  {
    id: "ml-4",
    prompt: "Most likely to turn cooking dinner into a chaotic dance party",
    partnerPick: "me",
  },
];

export const WOULD_YOU_RATHER_PROMPTS: {
  id: string;
  optionA: string;
  optionB: string;
  partnerChoice: "A" | "B";
}[] = [
  {
    id: "wyr-1",
    optionA: "Cozy home movie night",
    optionB: "Late-night street food walk",
    partnerChoice: "B",
  },
  {
    id: "wyr-2",
    optionA: "Golden hour beach sunset",
    optionB: "Misty mountain cabin morning",
    partnerChoice: "A",
  },
  {
    id: "wyr-3",
    optionA: "Cook a 3-course meal together",
    optionB: "Try a mystery tasting menu",
    partnerChoice: "A",
  },
  {
    id: "wyr-4",
    optionA: "Live acoustic indie concert",
    optionB: "Quiet bookstore & coffee date",
    partnerChoice: "B",
  },
];

export const LOVE_LANGUAGE_QUESTIONS: {
  id: string;
  question: string;
  options: string[];
}[] = [
  {
    id: "ll-1",
    question: "What makes you feel most appreciated in a relationship?",
    options: [
      "Quality time together",
      "Thoughtful words & texts",
      "Small surprise gestures",
      "Warm hugs & closeness",
    ],
  },
  {
    id: "ll-2",
    question: "How do you like to check in during a busy week?",
    options: [
      "Quick good-morning voice/text",
      "Evening catch-up call",
      "Sending memes & reels",
      "Planning a weekend wind-down",
    ],
  },
  {
    id: "ll-3",
    question: "Pick your ideal Sunday energy with a match:",
    options: [
      "Slow brunch & coffee walk",
      "Cooking & board games at home",
      "Exploring a museum or market",
      "Sunrise hike & smoothies",
    ],
  },
];

export type DateMood = "Chill" | "Fun" | "Romantic" | "Adventurous";

export const DATE_SPINNER_IDEAS: Record<DateMood, string[]> = {
  Chill: [
    "Pour-over coffee tasting & neighborhood bookstore browse",
    "Sunset picnic with acoustic playlist and pastries",
    "Rainy-day board games & homemade hot chocolate",
  ],
  Fun: [
    "Retro arcade & late-night street tacos",
    "Pottery wheel class followed by gelato",
    "Two-player trivia night at a cozy cafe",
  ],
  Romantic: [
    "Candlelit rooftop dessert & city skyline walk",
    "Golden-hour lakeside stroll & gelato",
    "Cook-together pasta night with your shared playlist",
  ],
  Adventurous: [
    "Sunrise viewpoint hike & post-trail breakfast",
    "Midnight dessert & night photography walk",
    "Spontaneous ferry or coastal bike ride",
  ],
};
