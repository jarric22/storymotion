import type { NextConfig } from "next";

// Scene photos are resized by Next.js image optimisation. Only this
// environment's Supabase `media` bucket may be used as a source.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

const nextConfig: NextConfig = {
  // Dev only: lets a phone on the same Wi-Fi open the dev server
  // (http://<your-mac's-ip>:3001) to test the reader on a real device.
  allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "*.local"],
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
