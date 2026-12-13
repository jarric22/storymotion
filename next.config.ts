import type { NextConfig } from "next";

// Scene photos are resized by Next.js image optimisation. Only this
// environment's Supabase `media` bucket may be used as a source.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

// The sites that may show a story's embed (`/embed/<username>/<slug>`)
// inside their own pages: Riff (the Riff × Antenna edition). Production
// Antenna pairs with Riff's live site; previews and local dev with Riff's
// staging and a Riff running on this machine, as the two RIFF_ANTENNA_SECRET
// values are paired. Every other page's framing is unchanged.
const embedFramers =
  process.env.VERCEL_ENV === "production"
    ? ["https://letsriff.app", "https://www.letsriff.app"]
    : ["'self'", "https://staging.letsriff.app", "http://localhost:*"];

const nextConfig: NextConfig = {
  // Dev only: lets a phone on the same Wi-Fi open the dev server
  // (http://<your-mac's-ip>:3001) to test the reader on a real device.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "*.local"],
  async headers() {
    return [
      {
        source: "/embed/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: `frame-ancestors ${embedFramers.join(" ")}`,
          },
        ],
      },
    ];
  },
  images: {
    remotePatterns: supabaseUrl
      ? [new URL(`${supabaseUrl}/storage/v1/object/public/media/**`)]
      : [],
    // Keep in sync with SCENE_PHOTO_QUALITY in src/lib/story/preload.ts.
    qualities: [75],
  },
  // A story's share image falls back to the site's (read from disk), so
  // make sure that file ships with the route.
  outputFileTracingIncludes: {
    "/[username]/[slug]/opengraph-image": ["./src/app/opengraph-image.png"],
  },
  experimental: {
    // Photos are resized on the device first (2048px JPEG, well under 2MB); this
    // leaves room under Vercel's 4.5MB request limit.
    serverActions: { bodySizeLimit: "5mb" },
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
