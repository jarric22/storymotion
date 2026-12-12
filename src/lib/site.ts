/**
 * The site's own address, for absolute links (share previews, the links
 * writers copy): NEXT_PUBLIC_SITE_URL (the custom domain, step 10), else
 * Vercel's production or preview address, else this machine. Server only:
 * the Vercel variables aren't sent to the browser.
 */
export function siteUrl(): string {
  return (
    // Empty counts as not set.
    process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/$/, "") ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL &&
    process.env.VERCEL_ENV === "production"
      ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : `http://localhost:${process.env.PORT ?? 3000}`)
  );
}
