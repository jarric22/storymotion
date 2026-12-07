import type { NextConfig } from "next";

// Scene photos are resized by Next.js image optimisation. Only this
// environment's Supabase `media` bucket may be used as a source.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

const nextConfig: NextConfig = {
  images: {
    remotePatterns: supabaseUrl
      ? [new URL(`${supabaseUrl}/storage/v1/object/public/media/**`)]
      : [],
    // Keep in sync with SCENE_PHOTO_QUALITY in src/lib/story/preload.ts.
    qualities: [75],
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
