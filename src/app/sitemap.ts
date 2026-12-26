import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

/** The pages search engines should know about: just the landing page for
 * the pilot (stories stay out of search; see robots.ts). */
export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${siteUrl()}/`, changeFrequency: "monthly", priority: 1 }];
}
