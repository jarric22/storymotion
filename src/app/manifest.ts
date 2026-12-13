import type { MetadataRoute } from "next";

/**
 * The web app manifest: how antenna.page looks when added to a phone's home
 * screen (DESIGN-SYSTEM.md → Site icons). Icons from Claude Design's
 * "Antenna · site icons · final": the mark with the colour bars, rounded
 * (any), and the mark alone, full bleed, for Android's mask.
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Antenna",
    short_name: "Antenna",
    description:
      "Antenna turns your writing and photos into stories people watch, scored to a song you choose.",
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
