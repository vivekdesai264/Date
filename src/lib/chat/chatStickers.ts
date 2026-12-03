export interface ChatSticker {
  id: string;
  label: string;
  keywords: string[];
  bg: string;
  accent: string;
  emoji: string;
}

export const CHAT_STICKERS: ChatSticker[] = [
  { id: "stk-love-you", label: "Love You", keywords: ["love", "heart", "romantic"], bg: "var(--danger-soft)", accent: "var(--magenta)", emoji: "❤️" },
  { id: "stk-hug", label: "Warm Hug", keywords: ["hug", "cuddle", "cute"], bg: "var(--warning-soft)", accent: "var(--warning)", emoji: "🤗" },
  { id: "stk-kiss", label: "Sweet Kiss", keywords: ["kiss", "love", "muah"], bg: "var(--lime-soft)", accent: "var(--magenta)", emoji: "😘" },
  { id: "stk-blush", label: "Blushing", keywords: ["blush", "shy", "cute"], bg: "var(--danger-soft)", accent: "var(--danger)", emoji: "😊" },
  { id: "stk-laugh", label: "Laughing", keywords: ["laugh", "haha", "funny"], bg: "var(--warning-soft)", accent: "var(--warning)", emoji: "😂" },
  { id: "stk-sleepy", label: "Sleepy", keywords: ["sleepy", "goodnight", "tired"], bg: "var(--lime-soft)", accent: "var(--blue)", emoji: "😴" },
  { id: "stk-cat-love", label: "Cat Love", keywords: ["cat", "cute", "love"], bg: "var(--lime-soft)", accent: "var(--magenta)", emoji: "😻" },
  { id: "stk-puppy", label: "Puppy Eyes", keywords: ["puppy", "dog", "cute"], bg: "var(--sage)", accent: "var(--blue)", emoji: "🐶" },
  { id: "stk-coffee", label: "Coffee Date", keywords: ["coffee", "date", "morning"], bg: "var(--warning-soft)", accent: "var(--warning)", emoji: "☕" },
  { id: "stk-roses", label: "For You", keywords: ["rose", "flower", "romantic"], bg: "var(--danger-soft)", accent: "var(--danger)", emoji: "🌹" },
  { id: "stk-sparkle", label: "Sparkles", keywords: ["sparkle", "vibe", "cute"], bg: "var(--sage)", accent: "var(--blue)", emoji: "✨" },
  { id: "stk-fire", label: "Hot Vibe", keywords: ["fire", "lit", "crush"], bg: "var(--warning-soft)", accent: "var(--warning)", emoji: "🔥" },
  { id: "stk-bear", label: "Bear Hug", keywords: ["bear", "hug", "cute"], bg: "var(--sage)", accent: "var(--warning)", emoji: "🧸" },
  { id: "stk-moon", label: "Good Night", keywords: ["night", "sleepy", "moon"], bg: "var(--ink-hover)", accent: "var(--warning)", emoji: "🌙" },
  { id: "stk-party", label: "Celebrate", keywords: ["party", "yay", "fun"], bg: "var(--success-soft)", accent: "var(--success)", emoji: "🥳" },
  { id: "stk-music", label: "Vibe Check", keywords: ["music", "song", "vibe"], bg: "var(--lime-soft)", accent: "var(--blue)", emoji: "🎧" },
  { id: "stk-cheers", label: "Cheers", keywords: ["cheers", "dinner", "date"], bg: "var(--warning-soft)", accent: "var(--warning)", emoji: "🥂" },
  { id: "stk-rainbow", label: "Happy", keywords: ["happy", "rainbow", "joy"], bg: "var(--lime-soft)", accent: "var(--blue)", emoji: "🌈" },
  { id: "stk-butterflies", label: "Butterflies", keywords: ["love", "crush", "cute"], bg: "var(--sage)", accent: "var(--blue)", emoji: "🦋" },
  { id: "stk-star", label: "You Rock", keywords: ["star", "awesome", "laugh"], bg: "var(--warning-soft)", accent: "var(--warning)", emoji: "🌟" },
  { id: "stk-wave", label: "Hey There", keywords: ["hi", "hello", "wave"], bg: "var(--sage)", accent: "var(--ink)", emoji: "👋" },
  { id: "stk-pizza", label: "Pizza Night", keywords: ["food", "date", "pizza"], bg: "var(--warning-soft)", accent: "var(--danger)", emoji: "🍕" },
  { id: "stk-camera", label: "Snap Time", keywords: ["photo", "selfie", "cute"], bg: "var(--sage)", accent: "var(--ink-hover)", emoji: "📸" },
  { id: "stk-100", label: "100% Match", keywords: ["match", "love", "perfect"], bg: "var(--danger-soft)", accent: "var(--danger)", emoji: "💯" },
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
