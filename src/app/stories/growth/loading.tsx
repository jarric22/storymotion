import { Bone } from "@/components/ui/Bone";
import { ColorBars } from "@/components/ui/ColorBars";

/** While Growth stories loads: its layout in grey, under its heading. */
export default function Loading() {
  return (
    <div role="status" className="flex min-h-dvh flex-col">
      <span className="sr-only">Loading growth stories…</span>
      <ColorBars />
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 pt-8 pb-16 md:px-6">
        <div className="flex flex-col gap-1">
          <p aria-hidden className="type-display-page">
            Growth stories
          </p>
          <Bone className="h-4 w-48" />
        </div>
        <Bone className="h-11 rounded-md" />
        <Bone className="-mt-2 h-[42px] w-72" />
        <div className="flex flex-col gap-4">
          {Array.from({ length: 6 }, (_, i) => (
            <Bone key={i} className="h-14 w-full" />
          ))}
        </div>
      </main>
    </div>
  );
}
