"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  SceneStage,
  type SceneStageHandle,
} from "@/components/scene/SceneStage";
import { MOTION } from "@/lib/story/motion";
import { BeatOverlay } from "@/components/story/BeatOverlay";
import {
  type Horizontal,
  type Story,
  type TextPosition,
  type Vertical,
} from "@/lib/story/types";

const VERTICALS: { value: Vertical; label: string }[] = [
  { value: "top", label: "Top" },
  { value: "center", label: "Center" },
  { value: "bottom", label: "Bottom" },
];

const HORIZONTALS: { value: Horizontal; label: string }[] = [
  { value: "left", label: "Left" },
  { value: "center", label: "Center" },
  { value: "right", label: "Right" },
];

const pad = (n: number) => String(n).padStart(2, "0");

/** Dev-only: step through a story's scenes to tune the engine by eye. */
export function SceneEngineSandbox({ story }: { story: Story }) {
  const stage = useRef<SceneStageHandle>(null);
  const [index, setIndex] = useState(0);
  const [textPosition, setTextPosition] = useState<TextPosition>(
    story.settings.textPosition
  );
  const setCell = (
    screen: keyof TextPosition,
    patch: Partial<TextPosition["phone"]>
  ) => setTextPosition((p) => ({ ...p, [screen]: { ...p[screen], ...patch } }));
  const [reduced, setReduced] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true);
  /** The beat on screen: which scene and beat, and whether it's faded in. */
  const [text, setText] = useState({ scene: 0, beat: 0, visible: true });
  /** The beat to show when the incoming scene's first-beat cue fires. */
  const incomingBeat = useRef(0);
  const beatSwap = useRef<ReturnType<typeof setTimeout>>(undefined);

  const last = story.scenes.length - 1;

  useEffect(() => () => clearTimeout(beatSwap.current), []);

  // A tap steps through every beat of a scene; after its last beat the next
  // scene's photo comes in. Back does the same in reverse.
  const go = useCallback(
    (delta: number) => {
      if (stage.current?.isTransitioning()) {
        // A tap during a transition completes it instead of queueing another.
        stage.current.finishTransition();
        return;
      }
      const beats = story.scenes[index].beats.length;
      const beat = text.beat + delta;
      if (text.scene === index && beat >= 0 && beat < beats) {
        // Same photo, next beat: the old beat fades out, the new one rises in.
        clearTimeout(beatSwap.current);
        setText((t) => ({ ...t, visible: false }));
        beatSwap.current = setTimeout(
          () => setText({ scene: index, beat, visible: true }),
          MOTION.beatOutMs
        );
        return;
      }
      const next = Math.min(last, Math.max(0, index + delta));
      if (next === index) return;
      clearTimeout(beatSwap.current);
      incomingBeat.current =
        delta > 0 ? 0 : story.scenes[next].beats.length - 1;
      setText((t) => ({ ...t, visible: false }));
      setIndex(next);
    },
    [index, last, story, text.beat, text.scene]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "h") setPanelOpen((open) => !open);
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go]);

  const scene = story.scenes[index];
  const shownScene = story.scenes[text.scene];
  const shownBeat = shownScene.beats[text.beat];

  return (
    <main
      className="fixed inset-0 cursor-pointer select-none"
      onClick={() => go(1)}
    >
      <SceneStage
        ref={stage}
        story={story}
        index={index}
        textPosition={textPosition}
        reducedMotion={reduced}
        onFirstBeat={(i) =>
          setText({ scene: i, beat: incomingBeat.current, visible: true })
        }
      >
        <BeatOverlay
          beatId={shownBeat.id}
          text={shownBeat.text}
          visible={text.visible}
          rise
          font={story.settings.beatFont}
          position={textPosition}
        />

        <div
          className="absolute top-3 left-3 cursor-default"
          onClick={(e) => e.stopPropagation()}
        >
          {panelOpen ? (
            <div className="flex flex-col gap-3 rounded-md border border-control bg-surface/95 p-3 shadow-float">
              <div className="flex items-center justify-between gap-6">
                <span className="type-label text-ink">
                  SC {pad(index + 1)} / {pad(last + 1)} · BT{" "}
                  {pad(text.scene === index ? text.beat + 1 : 1)} /{" "}
                  {pad(scene.beats.length)}
                </span>
                <Chip onClick={() => setPanelOpen(false)}>Hide</Chip>
              </div>
              <Row label="Phone ↕">
                {VERTICALS.map((o) => (
                  <Chip
                    key={o.value}
                    selected={textPosition.phone.v === o.value}
                    onClick={() => setCell("phone", { v: o.value })}
                  >
                    {o.label}
                  </Chip>
                ))}
              </Row>
              <Row label="Phone ↔">
                {HORIZONTALS.map((o) => (
                  <Chip
                    key={o.value}
                    selected={textPosition.phone.h === o.value}
                    onClick={() => setCell("phone", { h: o.value })}
                  >
                    {o.label}
                  </Chip>
                ))}
              </Row>
              <Row label="Desktop ↕">
                {VERTICALS.map((o) => (
                  <Chip
                    key={o.value}
                    selected={textPosition.desktop.v === o.value}
                    onClick={() => setCell("desktop", { v: o.value })}
                  >
                    {o.label}
                  </Chip>
                ))}
              </Row>
              <Row label="Desktop ↔">
                {HORIZONTALS.map((o) => (
                  <Chip
                    key={o.value}
                    selected={textPosition.desktop.h === o.value}
                    onClick={() => setCell("desktop", { h: o.value })}
                  >
                    {o.label}
                  </Chip>
                ))}
              </Row>
              <Row label="Motion">
                <Chip selected={!reduced} onClick={() => setReduced(false)}>
                  Full
                </Chip>
                <Chip selected={reduced} onClick={() => setReduced(true)}>
                  Reduced
                </Chip>
              </Row>
              <Row label="Go">
                <Chip onClick={() => go(-1)}>Back</Chip>
                <Chip onClick={() => go(1)}>Next</Chip>
              </Row>
              <p className="type-label-small text-ink-muted">
                Tap or → next · ← back · H hide
              </p>
            </div>
          ) : (
            <Chip onClick={() => setPanelOpen(true)}>Show</Chip>
          )}
        </div>
      </SceneStage>
    </main>
  );
}

function Row({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-20 type-label text-ink-muted">{label}</span>
      <div className="flex gap-1 rounded-md bg-bg p-1">{children}</div>
    </div>
  );
}

function Chip({
  selected = false,
  onClick,
  children,
}: {
  selected?: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`h-8 rounded-sm px-3 type-ui-small ${
        selected ? "bg-control text-ink" : "text-ink-muted hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}
