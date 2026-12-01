export interface ChatSticker {
  id: string;
  label: string;
  keywords: string[];
  bg: string;
  accent: string;
  emoji: string;
}

export const CHAT_STICKERS: ChatSticker[] = [
  { id: "stk-love-you", label: "Love You", keywords: ["love", "heart", "romantic"], bg: "#FFE4EE", accent: "#E11D63", emoji: "❤️" },
  { id: "stk-hug", label: "Warm Hug", keywords: ["hug", "cuddle", "cute"], bg: "#FEF3C7", accent: "#D97706", emoji: "🤗" },
  { id: "stk-kiss", label: "Sweet Kiss", keywords: ["kiss", "love", "muah"], bg: "#FCE7F3", accent: "#DB2777", emoji: "😘" },
  { id: "stk-blush", label: "Blushing", keywords: ["blush", "shy", "cute"], bg: "#FFE4E6", accent: "#F43F5E", emoji: "😊" },
  { id: "stk-laugh", label: "Laughing", keywords: ["laugh", "haha", "funny"], bg: "#FEF9C3", accent: "#CA8A04", emoji: "😂" },
  { id: "stk-sleepy", label: "Sleepy", keywords: ["sleepy", "goodnight", "tired"], bg: "#E0E7FF", accent: "#4F46E5", emoji: "😴" },
  { id: "stk-cat-love", label: "Cat Love", keywords: ["cat", "cute", "love"], bg: "#FCE7F3", accent: "#BE185D", emoji: "😻" },
  { id: "stk-puppy", label: "Puppy Eyes", keywords: ["puppy", "dog", "cute"], bg: "#F3E8FF", accent: "#7E22CE", emoji: "🐶" },
  { id: "stk-coffee", label: "Coffee Date", keywords: ["coffee", "date", "morning"], bg: "#FFEDD5", accent: "#C2410C", emoji: "☕" },
  { id: "stk-roses", label: "For You", keywords: ["rose", "flower", "romantic"], bg: "#FFE4E6", accent: "#E11D48", emoji: "🌹" },
  { id: "stk-sparkle", label: "Sparkles", keywords: ["sparkle", "vibe", "cute"], bg: "#E6F2F8", accent: "#0284C7", emoji: "✨" },
  { id: "stk-fire", label: "Hot Vibe", keywords: ["fire", "lit", "crush"], bg: "#FFEDD5", accent: "#EA580C", emoji: "🔥" },
  { id: "stk-bear", label: "Bear Hug", keywords: ["bear", "hug", "cute"], bg: "#F5EFE6", accent: "#92400E", emoji: "🧸" },
  { id: "stk-moon", label: "Good Night", keywords: ["night", "sleepy", "moon"], bg: "#1E293B", accent: "#FACC15", emoji: "🌙" },
  { id: "stk-party", label: "Celebrate", keywords: ["party", "yay", "fun"], bg: "#ECFDF5", accent: "#059669", emoji: "🥳" },
  { id: "stk-music", label: "Vibe Check", keywords: ["music", "song", "vibe"], bg: "#EDE9FE", accent: "#6D28D9", emoji: "🎧" },
  { id: "stk-cheers", label: "Cheers", keywords: ["cheers", "dinner", "date"], bg: "#FEF3C7", accent: "#B45309", emoji: "🥂" },
  { id: "stk-rainbow", label: "Happy", keywords: ["happy", "rainbow", "joy"], bg: "#E0F2FE", accent: "#0369A1", emoji: "🌈" },
  { id: "stk-butterflies", label: "Butterflies", keywords: ["love", "crush", "cute"], bg: "#F3E8FF", accent: "#9333EA", emoji: "🦋" },
  { id: "stk-star", label: "You Rock", keywords: ["star", "awesome", "laugh"], bg: "#FEF9C3", accent: "#EAB308", emoji: "🌟" },
  { id: "stk-wave", label: "Hey There", keywords: ["hi", "hello", "wave"], bg: "#E6F2F8", accent: "#1E2246", emoji: "👋" },
  { id: "stk-pizza", label: "Pizza Night", keywords: ["food", "date", "pizza"], bg: "#FFEDD5", accent: "#DC2626", emoji: "🍕" },
  { id: "stk-camera", label: "Snap Time", keywords: ["photo", "selfie", "cute"], bg: "#F1F5F9", accent: "#334155", emoji: "📸" },
  { id: "stk-100", label: "100% Match", keywords: ["match", "love", "perfect"], bg: "#FFE4EE", accent: "#E11D48", emoji: "💯" },
];

export const MAX_CHAT_PHOTO_BYTES = 5 * 1024 * 1024;
const ALLOWED_CHAT_PHOTO_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
]);

export function compressChatPhoto(file: File): Promise<string> {
  if (!ALLOWED_CHAT_PHOTO_TYPES.has(file.type)) {
    return Promise.reject(
      new Error("Please choose a PNG, JPG, WebP, or GIF image.")
    );
  }
  if (file.size > MAX_CHAT_PHOTO_BYTES) {
    return Promise.reject(new Error("Photo must be 5 MB or smaller."));
  }

  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result;
      if (typeof result !== "string") {
        reject(new Error("Could not read image."));
        return;
      }
      if (file.type === "image/gif") {
        resolve(result);
        return;
      }
      const img = new Image();
      img.onload = () => {
        const maxDim = 1080;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(result);
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);
        resolve(canvas.toDataURL("image/webp", 0.85));
      };
      img.onerror = () => resolve(result);
      img.src = result;
    };
    reader.onerror = () => reject(new Error("Could not read image."));
    reader.readAsDataURL(file);
  });
}
