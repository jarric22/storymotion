/**
 * The link bar's "works with" marks (DESIGN-SYSTEM.md → New story → A
 * link): Google Docs, Substack and Riff, in one colour (the current text
 * colour), sized in em. Decorative: the field's description names them.
 */
export function LinkSources({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden className={`flex items-center gap-2.5 ${className}`}>
      {/* Google Docs: a page with a folded corner and three lines. */}
      <svg viewBox="0 0 24 24" className="size-[1em]" fill="currentColor">
        <path
          fillRule="evenodd"
          d="M6 1.5h8.5L20 7v13.5A2 2 0 0 1 18 22.5H6a2 2 0 0 1-2-2v-17a2 2 0 0 1 2-2Zm8 1.2V7.5h4.8ZM7.5 11h9v1.6h-9Zm0 3.4h9V16h-9Zm0 3.4h6v1.6h-6Z"
        />
      </svg>
      {/* Substack: two bars over a ribbon. */}
      <svg viewBox="0 0 24 24" className="size-[1em]" fill="currentColor">
        <path d="M4 2.5h16v2.6H4Zm0 4.6h16v2.6H4Zm0 4.6h16V22l-8-4.5L4 22Z" />
      </svg>
      {/* Riff: its brush-stroke logo, as a mask in the text colour. */}
      <span
        className="h-[0.95em] w-[1.02em] bg-current"
        style={{
          maskImage: "url(/brand/riff-logo.png)",
          maskSize: "contain",
          maskRepeat: "no-repeat",
          maskPosition: "center",
        }}
      />
    </span>
  );
}
