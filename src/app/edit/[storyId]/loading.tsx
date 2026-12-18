import { ColorBars } from "@/components/ui/ColorBars";
import { TuningMark } from "@/components/ui/TuningMark";

/**
 * While the editor opens (after an import, from Your stories): the colour
 * bars and the loading mark, alone (DESIGN-SYSTEM.md → TuningMark), so the
 * page never looks stuck.
 */
export default function Loading() {
  return (
    <div role="status" className="flex min-h-svh flex-col bg-bg">
      <ColorBars />
      <div className="flex flex-1 items-center justify-center text-ink-soft">
        <TuningMark size="lg" />
      </div>
      <span className="sr-only">Opening the story…</span>
    </div>
  );
}
