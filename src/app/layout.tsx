import type { Metadata } from "next";
import { fontVariables } from "@/lib/fonts";
import { siteUrl } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: "Antenna",
  description:
    "Antenna turns your image-rich blogs and docs into immersive stories on the screen.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${fontVariables} h-full antialiased`}>
      <body className="flex min-h-full flex-col type-ui-body">{children}</body>
    </html>
  );
}
