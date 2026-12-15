import type { MetadataRoute } from "next";

/**
 * The web app manifest: how antenna.page looks when added to a phone's home
 * screen (DESIGN-SYSTEM.md → Site icons). Icons from Claude Design's
 * "Antenna · thicker TV border": the colour mark (its TV the colour bars)
 * on `bg`, rounded (any), and smaller, full bleed, for Android's mask.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Antenna",
    short_name: "Antenna",
    description: "Turn static words and photos into moving stories.",
    start_url: "/",
    display: "standalone",
    background_color: "#111013",
    theme_color: "#111013",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
