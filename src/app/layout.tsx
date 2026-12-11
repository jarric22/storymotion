import type { Metadata } from "next";
import { fontVariables } from "@/lib/fonts";
import { siteUrl } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl()),
  title: "Storymotion",
  description:
    "Turn finished personal writing into scored, cinematic stories readers move through on their phone.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${fontVariables} h-full antialiased`}>
      <body className="flex min-h-full flex-col type-ui-body">{children}</body>
    </html>
  );
}
