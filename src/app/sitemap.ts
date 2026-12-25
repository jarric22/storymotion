import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

/** The pages search engines should know about: the landing page and
 * the one for Substack writers, for the pilot (stories stay out of search; see robots.ts). */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${siteUrl()}/`, changeFrequency: "monthly", priority: 1 },
    { url: `${siteUrl()}/substack`, changeFrequency: "monthly", priority: 0.8 },
  ];
}
