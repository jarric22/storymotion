import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

/**
 * What search engines may look at: the landing page (and sign in), not the
 * writer's own pages. Stories stay out of search during the pilot (each
 * story page says `noindex`), though shared links still unfurl.
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/stories",
        "/edit",
        "/reel",
        "/p/",
        "/api",
        "/auth",
        "/dev",
        "/go",
      ],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
