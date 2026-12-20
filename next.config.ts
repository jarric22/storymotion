import type { NextConfig } from "next";
import { embedFramers } from "./src/lib/embed";
import { riffPhotosUrl } from "./src/integrations/riff/config";

// Scene photos are resized by Next.js image optimisation. Only this
// environment's Supabase `media` bucket may be used as a source.
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
// integration: riff (Riff's photo storage, for the receive page's picture)
const riffPhotos = riffPhotosUrl();

// The sites that may show a story's embed inside their own pages (Riff):
// see src/lib/embed.ts. Every other page's framing is unchanged.
const embedFramerList = embedFramers();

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
            value: `frame-ancestors ${embedFramerList.join(" ")}`,
          },
        ],
      },
    ];
  },
  images: {
    remotePatterns: [
      ...(supabaseUrl
        ? [new URL(`${supabaseUrl}/storage/v1/object/public/media/**`)]
        : []),
      // integration: riff. The receive page's picture of a writer's Riff
      // piece (Riff's photo storage, src/integrations/riff/config.ts).
      ...(riffPhotos ? [new URL(`${riffPhotos}**`)] : []),
    ],
    // Keep in sync with SCENE_PHOTO_QUALITY in src/lib/story/preload.ts.
    qualities: [75],
    // Photos never change at their address (a new photo gets a new one),
    // so resized copies are kept 31 days rather than Next's default 4
    // hours: fewer transformations, and fewer downloads from storage.
    minimumCacheTTL: 2678400,
  },
  // A story's share image falls back to the site's (read from disk), so
  // make sure that file ships with the route.
  outputFileTracingIncludes: {
    "/[username]/[slug]/opengraph-image": [
      "./src/app/opengraph-image.png",
      "./src/assets/fonts/IBMPlexMono-Medium.ttf",
    ],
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
