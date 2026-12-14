import Image from "next/image";
// integration: riff (the Riff mark, while Riff is on)
import { RIFF_ENABLED } from "@/integrations/riff/config";

/**
 * The link bar's "works with" marks (DESIGN-SYSTEM.md → New story → A
 * link): Google Docs, Substack and Riff, each in its own brand colours
 * (the one place Antenna shows other brands' colours: they're their
 * logos), sized in em. Decorative: the field's description names them.
 */
export function LinkSources({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden className={`flex items-center gap-2.5 ${className}`}>
      {/* Google Docs: a blue page, its corner folded lighter, white lines. */}
      <svg viewBox="0 0 24 24" className="size-[1em]">
        <path
          d="M6 1.5h8.5L20 7v13.5A2 2 0 0 1 18 22.5H6a2 2 0 0 1-2-2v-17a2 2 0 0 1 2-2Z"
          fill="#4285F4"
        />
        <path d="M14.5 1.5 20 7h-4a1.5 1.5 0 0 1-1.5-1.5Z" fill="#A1C2FA" />
        <path
          d="M7.5 11h9v1.6h-9Zm0 3.4h9V16h-9Zm0 3.4h6v1.6h-6Z"
          fill="#fff"
        />
      </svg>
      {/* Substack: two bars over a ribbon, in its orange. */}
      <svg viewBox="0 0 24 24" className="size-[1em]" fill="#FF6719">
        <path d="M4 2.5h16v2.6H4Zm0 4.6h16v2.6H4Zm0 4.6h16V22l-8-4.5L4 22Z" />
      </svg>
      {/* Riff: its own brush-stroke logo. integration: riff */}
      {RIFF_ENABLED && (
        <Image
          src="/brand/riff-logo.png"
          alt=""
          width={128}
          height={120}
          className="h-[0.95em] w-auto"
        />
      )}
    </span>
  );
}
