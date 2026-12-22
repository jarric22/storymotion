import Image from "next/image";

/*
 * Other services' marks, each in its own brand colours (the one place
 * Antenna shows other brands' colours: they're their logos), sized in em.
 * Decorative: the words beside them name them. Used by the link bar's
 * "works with" (`LinkSources`) and the landing page's How it works.
 */

/** Google Docs: a blue page, its corner folded lighter, white lines. */
export function GoogleDocsMark({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={`size-[1em] ${className}`}>
      <path
        d="M6 1.5h8.5L20 7v13.5A2 2 0 0 1 18 22.5H6a2 2 0 0 1-2-2v-17a2 2 0 0 1 2-2Z"
        fill="#4285F4"
      />
      <path d="M14.5 1.5 20 7h-4a1.5 1.5 0 0 1-1.5-1.5Z" fill="#A1C2FA" />
      <path d="M7.5 11h9v1.6h-9Zm0 3.4h9V16h-9Zm0 3.4h6v1.6h-6Z" fill="#fff" />
    </svg>
  );
}

/** Substack: two bars over a ribbon, in its orange. */
export function SubstackMark({ className = "" }: { className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className={`size-[1em] ${className}`}
      fill="#FF6719"
    >
      <path d="M4 2.5h16v2.6H4Zm0 4.6h16v2.6H4Zm0 4.6h16V22l-8-4.5L4 22Z" />
    </svg>
  );
}

/** Word: a blue tile with a white W. */
export function WordMark({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={`size-[1em] ${className}`}>
      <rect x="2" y="2" width="20" height="20" rx="4" fill="#185ABD" />
      <path
        d="m6 7.5 2.1 9h1.7L12 10l2.2 6.5h1.7l2.1-9h-1.8l-1.3 6.2L12.8 7.5h-1.6l-2.1 6.2-1.3-6.2Z"
        fill="#fff"
      />
    </svg>
  );
}

/** Instagram: its rounded camera on the sunset gradient. */
export function InstagramMark({ className = "" }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={`size-[1em] ${className}`}>
      <defs>
        <radialGradient id="instagram-mark" cx="30%" cy="107%" r="150%">
          <stop offset="0" stopColor="#FDF497" />
          <stop offset="0.05" stopColor="#FDF497" />
          <stop offset="0.45" stopColor="#FD5949" />
          <stop offset="0.6" stopColor="#D6249F" />
          <stop offset="0.9" stopColor="#285AEB" />
        </radialGradient>
      </defs>
      <rect
        x="2"
        y="2"
        width="20"
        height="20"
        rx="6"
        fill="url(#instagram-mark)"
      />
      <rect
        x="6"
        y="6"
        width="12"
        height="12"
        rx="3.5"
        fill="none"
        stroke="#fff"
        strokeWidth="1.8"
      />
      <circle
        cx="12"
        cy="12"
        r="2.9"
        fill="none"
        stroke="#fff"
        strokeWidth="1.8"
      />
      <circle cx="16.1" cy="7.9" r="1" fill="#fff" />
    </svg>
  );
}

/** Riff: its own brush-stroke logo. integration: riff */
export function RiffMark({ className = "" }: { className?: string }) {
  return (
    <Image
      src="/brand/riff-logo.png"
      alt=""
      width={128}
      height={120}
      className={`h-[0.95em] w-auto ${className}`}
    />
  );
}

/**
 * The link bar's "works with" marks (DESIGN-SYSTEM.md → New story → A
 * link): Google Docs, Substack and Riff. Decorative: the field's
 * description names them.
 */
export function LinkSources({ className = "" }: { className?: string }) {
  return (
    <span aria-hidden className={`flex items-center gap-2.5 ${className}`}>
      <GoogleDocsMark />
      <SubstackMark />
      <RiffMark />
    </span>
  );
}
