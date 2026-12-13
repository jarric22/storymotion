import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import { fontVariables } from "@/lib/fonts";
import { siteUrl } from "@/lib/site";
import "./globals.css";

const DESCRIPTION =
  "Antenna turns your writing and photos into stories people watch, scored to a song you choose.";

/**
 * The site's own share preview (pages without one of their own): the image
 * is `opengraph-image.png` beside this file (colour bars, the mark, "Pages
 * worth watching."), so the title under it is simply Antenna. A Live story
 * has its own (`[username]/[slug]`). Icons: `icon.svg`, `favicon.ico`,
 * `apple-icon.png` here, and the manifest's in `public/`.
 */
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: "Antenna",
  description: DESCRIPTION,
  openGraph: {
    type: "website",
    siteName: "Antenna",
    title: "Antenna",
    description: DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: "Antenna",
    description: DESCRIPTION,
  },
};

export const viewport: Viewport = { themeColor: "#111013" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${fontVariables} h-full antialiased`}>
      <body className="flex min-h-full flex-col type-ui-body">
        {children}
        {/* Page views (Vercel Web Analytics: no cookies, no banner); only
            counted on Vercel deployments. */}
        <Analytics />
      </body>
    </html>
  );
}
