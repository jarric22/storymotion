"use client";

import Link from "next/link";

/**
 * The last resort, when the site's own frame (the root layout) fails: plain
 * HTML in the site's colours, since the app's styles and fonts may not have
 * loaded. Everything else goes through `error.tsx`.
 */
export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#111013",
          color: "#f4f1ea",
          fontFamily: "Georgia, serif",
        }}
      >
        <main style={{ maxWidth: 420, padding: 24 }}>
          <p style={{ fontSize: 28, margin: "0 0 8px" }}>Lost the signal</p>
          <p
            style={{
              color: "#ada9b3",
              fontFamily: "system-ui, sans-serif",
              margin: "0 0 24px",
            }}
          >
            Something went wrong. Try again, or head home.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              marginRight: 12,
              padding: "10px 16px",
              borderRadius: 6,
              border: 0,
              background: "#f4f1ea",
              color: "#111013",
              font: "500 15px system-ui, sans-serif",
            }}
          >
            Try again
          </button>
          <Link
            href="/"
            style={{ color: "#f4f1ea", font: "500 15px system-ui, sans-serif" }}
          >
            Go home
          </Link>
        </main>
      </body>
    </html>
  );
}
