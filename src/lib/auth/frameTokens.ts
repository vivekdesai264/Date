/**
 * Shared design tokens for Frames 03–05 (Sign Up, Login, Forgot Password).
 * Exact colors, radii, heights, and responsive rules from spec.
 */
export const FRAME_TOKENS = {
  colors: {
    canvas: "#F8F8F3",
    primaryBlue: "#1A5FD9",
    primaryBlueHover: "#1552BF",
    heading: "#2A2230",
    muted: "#6E6570",
    lavenderCard: "#EFEAF0",
    infoBox: "#E6EFF5",
    border: "#E5E0E5",
    white: "#FFFFFF",
  },
  layout: {
    sidePaddingClass: "px-[20px]",
    cardWidthClass: "w-full min-[600px]:max-w-[440px] mx-auto",
    inputClass:
      "w-full h-[52px] min-h-[52px] rounded-[16px] border border-[#E5E0E5] bg-white px-4 text-[15px] text-[#2A2230] placeholder:text-[#6E6570] transition-colors focus:border-[#1A5FD9] focus:outline-none focus:ring-4 focus:ring-[#1A5FD9]/15",
    pillButtonClass:
      "w-full h-[56px] min-h-[56px] rounded-full bg-[#1A5FD9] hover:bg-[#1552BF] text-white text-[15px] font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed",
  },
} as const;
