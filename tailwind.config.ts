import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          canvas: "#F5FBFB",
          ice: "#EBF7F7",
          frost: "#D8F1EF",
          mint: "#4FD4C4",
          mintHover: "#39C2B1",
          seafoam: "#9AE6DC",
          forest: "#163F3B",
          forestHover: "#102E2B",
          ink: "#182A2E",
          muted: "#53696E",
          border: "#D4E9E7",
          surface: "#FFFFFF",
        },
        date2: {
          midnight: "#12151C",
          deepIndigo: "#1E2430",
          violet: "#3B6E8C",
          indigo: "#2D5D7B",
          softPeriwinkle: "#9AC8DE",
          lightPeriwinkle: "#C2E1F0",
          paleLavender: "#D9EEF6",
          lavenderMist: "#E6F2F8",
          ink: "#12151C",
          charcoal: "#1F242D",
          slate: "#565B64",
          muted: "#747A84",
          white: "#FFFFFF",
          canvas: "#F7F6F2",
          surface: "#F1EFE9",
          border: "#E6E4DE",
          softBorder: "#D6D4CD",
          accentViolet: "#3B6E8C",
          accentPeriwinkle: "#9AC8DE",
          accentAqua: "#D9EEF6",
          accentOrchid: "#E6F2F8",
          limeMark: "#D9EEF6",
        },
      },
      fontFamily: {
        sans: ['"Helvetica Neue"', "Helvetica", "Arial", "sans-serif"],
        helvetica: ['"Helvetica Neue"', "Helvetica", "Arial", "sans-serif"],
      },
      boxShadow: {
        card: "0 18px 48px -18px rgba(22, 63, 59, 0.14), 0 4px 14px -4px rgba(22, 63, 59, 0.06)",
        soft: "0 6px 20px -6px rgba(22, 63, 59, 0.10)",
        indigoCard:
          "0 20px 50px -18px rgba(46, 48, 95, 0.18), 0 6px 16px -6px rgba(4, 5, 21, 0.06)",
        indigoSoft: "0 8px 24px -8px rgba(70, 72, 155, 0.20)",
      },
    },
  },
  plugins: [],
};

export default config;
