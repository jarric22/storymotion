import { Bone } from "@/components/ui/Bone";
import { ColorBars } from "@/components/ui/ColorBars";

/** While Readers loads: its layout in grey, under its real heading. */
export default function Loading() {
  return (
    <div role="status" className="flex min-h-dvh flex-col">
      <span className="sr-only">Loading your readers…</span>
      <ColorBars />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-4 pt-8 pb-16 md:px-6">
        <p aria-hidden className="pl-10 type-display-page">
          Readers
        </p>
        <Bone className="h-32 rounded-md" />
        <Bone className="h-[42px] w-48" />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Bone key={i} className="h-24 rounded-md" />
          ))}
        </div>
        <div className="flex flex-col gap-4">
          {Array.from({ length: 4 }, (_, i) => (
            <Bone key={i} className="h-6 w-full" />
          ))}
        </div>
      </main>
    </div>
  );
}
