import { Bone } from "@/components/ui/Bone";
import { ColorBars } from "@/components/ui/ColorBars";

/** A card in grey: the title page in miniature, title bottom left. */
function Card() {
  return (
    <li className="relative aspect-[16/10] overflow-hidden rounded-md border border-border bg-bg-sunken">
      <div className="absolute bottom-4 left-4 flex w-2/3 flex-col gap-2">
        <Bone className="h-5 w-full" />
        <Bone className="h-3 w-1/3" />
      </div>
    </li>
  );
}

/**
 * While Your stories loads (back from the editor, after signing in): its
 * layout in grey (DESIGN-SYSTEM.md → Your stories → Loading). The heading
 * is real (it never changes); then the count line, the link field with
 * New and Word, the filters, and six cards.
 */
export default function Loading() {
  return (
    <div role="status" className="flex min-h-dvh flex-col">
      <span className="sr-only">Loading your stories…</span>
      <ColorBars />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 pt-8 pb-16 md:px-6">
        <header className="flex items-start gap-3">
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <p aria-hidden className="type-display-page">
              Your stories
            </p>
            <Bone className="h-4 w-32" />
          </div>
          <Bone className="size-10 rounded-full" />
        </header>
        <div className="flex flex-col gap-2 sm:flex-row">
          <Bone className="h-11 rounded-md sm:flex-1" />
          <div className="flex gap-2">
            <Bone className="h-11 flex-1 rounded-md sm:w-24 sm:flex-none" />
            <Bone className="h-11 flex-1 rounded-md sm:w-24 sm:flex-none" />
          </div>
        </div>
        {/* All · Live · Drafts: 36px tabs in a 3px tray. */}
        <Bone className="-mt-2 h-[42px] w-40" />
        <ul className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Card key={i} />
          ))}
        </ul>
      </main>
    </div>
  );
}
