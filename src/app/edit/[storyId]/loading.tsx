import { ColorBars } from "@/components/ui/ColorBars";

/** A grey stand-in for text or a control, pulsing gently while it loads. */
function Bone({ className }: { className: string }) {
  return (
    <span
      aria-hidden
      className={`block rounded-sm bg-surface motion-safe:animate-pulse ${className}`}
    />
  );
}

/** A Script row (`SceneRow`): thumbnail, then its label. */
function Row() {
  return (
    <div className="flex items-center gap-2.5 rounded-sm bg-surface p-[5px]">
      <span className="h-10 w-14 shrink-0 rounded-sm bg-bg-sunken" />
      <Bone className="h-3 w-28 bg-surface-alt" />
    </div>
  );
}

/** A scene's beats, under its row (`ScriptScene`). */
function Beats({ widths }: { widths: string[] }) {
  return (
    <div className="ml-[22px] flex flex-col gap-3 border-l border-control py-3 pl-3.5">
      {widths.map((width, i) => (
        <Bone key={i} className={`h-3.5 ${width}`} />
      ))}
    </div>
  );
}

/** The Script: the title page, then two scenes with their beats. */
function Script() {
  return (
    <div className="flex flex-col gap-3">
      <Row />
      <Row />
      <Beats widths={["w-11/12", "w-3/4", "w-5/6"]} />
      <Row />
      <Beats widths={["w-4/5", "w-2/3"]} />
    </div>
  );
}

/**
 * While the editor opens (from Your stories, after an import): its own
 * layout in grey (DESIGN-SYSTEM.md → Editor → Loading), so the page arrives
 * where the skeleton was. The header with the colour bars, then the Script
 * (a phone's column, or on wide screens the Script beside the preview).
 * Server-rendered, so the wide layout follows the breakpoint (`lg`, as
 * `useIsWide`), not the hook.
 */
export default function Loading() {
  return (
    <div role="status" className="flex h-svh flex-col bg-bg">
      <span className="sr-only">Opening the story…</span>
      <header className="border-b border-border pt-[env(safe-area-inset-top)]">
        <ColorBars />
        <div className="mx-auto flex max-w-md items-center gap-3 py-2 pr-4 lg:mx-0 lg:max-w-none lg:px-3">
          <span className="size-11 shrink-0" />
          <div className="flex min-w-0 flex-1 flex-col gap-2 py-1">
            <Bone className="h-5 w-40" />
            <Bone className="h-2.5 w-24" />
          </div>
          <div className="hidden items-center gap-3 lg:flex">
            <Bone className="h-9 w-20" />
            <Bone className="size-9" />
            <Bone className="size-9" />
            <Bone className="h-9 w-20" />
          </div>
          <Bone className="size-9 lg:hidden" />
        </div>
      </header>
      <div className="flex min-h-0 flex-1">
        <div className="mx-auto w-full max-w-md px-4 pt-3 lg:mx-0 lg:w-[360px] lg:max-w-none lg:shrink-0 lg:border-r lg:border-border">
          <Script />
        </div>
        <div className="hidden min-w-0 flex-1 items-center justify-center bg-bg-sunken p-6 lg:flex">
          {/* As the preview's frame: as wide as fits, 16:10, within the
              height left under the header. */}
          <Bone className="aspect-[16/10] w-full max-w-[calc((100svh-8.5rem)*1.6)] rounded-md" />
        </div>
      </div>
    </div>
  );
}
