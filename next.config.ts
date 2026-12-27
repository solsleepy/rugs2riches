import type { NextConfig } from "next";

// Preview activation is scoped to the isolated branch; production is off by default.
// Explicit demo/off values can override the branch default on a future deployment.
const crashMode = process.env.R2R_MARKET_CRASH_MODE;
const crashPreview = crashMode === "demo" ||
  (!crashMode && process.env.VERCEL_ENV === "preview" &&
    process.env.VERCEL_GIT_COMMIT_REF === "feature/market-crash");

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_R2R_MARKET_CRASH: crashPreview ? "demo" : "off",
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "drive.google.com",
        pathname: "/uc**",
      },
      {
        protocol: "https",
        hostname: "lh3.googleusercontent.com",
      },
    ],
  },
};

export default nextConfig;
