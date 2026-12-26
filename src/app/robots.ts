import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

/**
 * What search engines may look at: the landing page (and sign in), not the
 * writer's own pages. Stories stay out of search during the pilot (each
 * story page says `noindex`), though shared links still unfurl.
 *
 * A rule matches every address that starts with it, so each ends in a slash:
 * without it, `/go` would also cover a writer named "gordon". `/stories` is
 * a page itself too ("$": exactly this address).
 */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: [
        "/stories$",
        "/stories/",
        "/edit/",
        "/reel/",
        "/p/",
        "/api/",
        "/auth/",
        "/dev/",
        "/go/",
      ],
    },
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
