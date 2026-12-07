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
import type { ScrimPlacement } from "@/lib/story/scrim";
import {
  DEFAULT_TRANSITION,
  type SceneTransition,
  type Story,
} from "@/lib/story/types";

type TransitionChoice = "scene" | SceneTransition;

const TRANSITIONS: { value: TransitionChoice; label: string }[] = [
  { value: "scene", label: "Scene" },
  { value: "dissolve", label: "Dissolve" },
  { value: "slow-dissolve", label: "Slow" },
  { value: "dip-to-black", label: "Dip" },
];

const PLACEMENTS: { value: ScrimPlacement; label: string }[] = [
  { value: "bottom", label: "Bottom" },
  { value: "left", label: "Left" },
  { value: "center", label: "Center" },
  { value: "right", label: "Right" },
];

const TEXT_POSITION: Record<ScrimPlacement, string> = {
  bottom: "inset-x-4 bottom-12 md:inset-x-16",
  left: "inset-y-0 left-4 flex w-[min(42%,560px)] items-center md:left-16",
  right: "inset-y-0 right-4 flex w-[min(42%,560px)] items-center md:right-16",
  center: "inset-0 flex items-center justify-center px-8 text-center",
};

const pad = (n: number) => String(n).padStart(2, "0");

/** Dev-only: step through a story's scenes to tune the engine by eye. */
export function SceneEngineSandbox({ story }: { story: Story }) {
  const stage = useRef<SceneStageHandle>(null);
  const [index, setIndex] = useState(0);
  const [transition, setTransition] = useState<TransitionChoice>("scene");
  const [placement, setPlacement] = useState<ScrimPlacement>("bottom");
  const [reduced, setReduced] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true);
  const [text, setText] = useState({ index: 0, visible: true });

  const last = story.scenes.length - 1;

  const go = useCallback(
    (delta: number) => {
      if (stage.current?.isTransitioning()) {
        // A tap during a transition completes it instead of queueing another.
        stage.current.finishTransition();
        return;
      }
      const next = Math.min(last, Math.max(0, index + delta));
      if (next === index) return;
      setText((t) => ({ ...t, visible: false }));
      setIndex(next);
    },
    [index, last]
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
  const ownTransition = scene.settings.transition ?? DEFAULT_TRANSITION;
  const beat = story.scenes[text.index].beats[0]?.text ?? "";

  return (
    <main
      className="fixed inset-0 cursor-pointer select-none"
      onClick={() => go(1)}
    >
      <SceneStage
        ref={stage}
        story={story}
        index={index}
        placement={placement}
        reducedMotion={reduced}
        transitionOverride={transition === "scene" ? undefined : transition}
        onFirstBeat={(i) => setText({ index: i, visible: true })}
      >
        <div className={`absolute ${TEXT_POSITION[placement]}`}>
          <p
            className="max-w-[640px] type-beat text-ink text-shadow-beat md:type-beat-wide"
            style={{
              opacity: text.visible ? 1 : 0,
              transform: text.visible
                ? "translateY(0)"
                : `translateY(${MOTION.beatRisePx}px)`,
              transition: text.visible
                ? `opacity ${MOTION.beatInMs}ms ${MOTION.ease.out}, transform ${MOTION.beatInMs}ms ${MOTION.ease.out}`
                : `opacity ${MOTION.beatOutMs}ms ${MOTION.ease.in}`,
            }}
          >
            {beat}
          </p>
        </div>

        <div
          className="absolute top-3 left-3 cursor-default"
          onClick={(e) => e.stopPropagation()}
        >
          {panelOpen ? (
            <div className="flex flex-col gap-3 rounded-md border border-control bg-surface/95 p-3 shadow-float">
              <div className="flex items-center justify-between gap-6">
                <span className="type-label text-ink">
                  SC {pad(index + 1)} / {pad(last + 1)} ·{" "}
                  {ownTransition.replaceAll("-", " ")}
                </span>
                <Chip onClick={() => setPanelOpen(false)}>Hide</Chip>
              </div>
              <Row label="Transition">
                {TRANSITIONS.map((t) => (
                  <Chip
                    key={t.value}
                    selected={transition === t.value}
                    onClick={() => setTransition(t.value)}
                  >
                    {t.label}
                  </Chip>
                ))}
              </Row>
              <Row label="Text">
                {PLACEMENTS.map((p) => (
                  <Chip
                    key={p.value}
                    selected={placement === p.value}
                    onClick={() => setPlacement(p.value)}
                  >
                    {p.label}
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
