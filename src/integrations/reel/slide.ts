import { getMedia } from "@/lib/story/media";
import { plainText } from "@/lib/story/inline";
import {
  beatHoldMs,
  breatherMs,
  MOTION,
  slideDriftMs,
} from "@/lib/story/motion";
import { DEFAULT_SCRIM, sceneScrim } from "@/lib/story/scrim";
import { revealedAt, typerSchedule } from "@/lib/story/typer";
import {
  coverTextPosition,
  type Media,
  sceneKind,
  scenePace,
  sceneTextPosition,
  sectionTextPosition,
  type Story,
} from "@/lib/story/types";
import { EASE, progress } from "./easing";
import type { GradientShape, Op, TextBlock } from "./frame";
import { REEL } from "./geometry";
import type { ReelLayout } from "./layout";
import { reachesEnd, type ReelRange, reelScenes } from "./plan";
import { Track } from "./track";

/** What a director gives the painter and the photo loader. */
export interface Director {
  /** The reel's length, ms. */
  duration: number;
  frameAt(t: number): Op[];
  /** The photos on screen at `t`, or about to be. */
  photosAt(t: number): string[];
}

/** `ScenePhoto`'s time drift: to `slideDriftScale` across the scene, then
 * creeping on (so a photo never freezes). */
const OVERRUN_MS = 60_000;
const OVERRUN_EXTRA = 0.04;
export function slideDrift(elapsed: number, driftMs: number): number {
  const S = MOTION.slideDriftScale;
  if (elapsed <= 0) return 1;
  if (elapsed < driftMs) return 1 + (S - 1) * (elapsed / driftMs);
  return S + OVERRUN_EXTRA * Math.min(1, (elapsed - driftMs) / OVERRUN_MS);
}

/** The scene's darkening as drawn: a base dim, then its gradient. */
function scrimOps(
  base: number,
  gradients: { shape: GradientShape; opacity: number }[]
): Op[] {
  return [
    { kind: "dim", opacity: base },
    ...gradients.map((g): Op => ({
      kind: "gradient",
      shape: g.shape,
      opacity: g.opacity,
    })),
  ];
}

interface Layer {
  media: Media;
  mountAt: number;
  driftMs: number;
  opacity: Track;
  /** Covered by the next photo, fully in. */
  goneAt: number;
}

interface BeatShown {
  block: TextBlock;
  showAt: number;
  /** When it starts to fade out, and how long that takes. */
  hideAt: number;
  hideMs: number;
  /** Typer pace: when each character appears, from `showAt`. */
  schedule: number[] | null;
  /** Arrives whole, rising (fade pace, a heading). */
  rise: boolean;
}

/**
 * Slide as auto-play plays it (`SlideReader`): the title page, then each
 * beat typed out or faded in and held for its time, scenes dissolving
 * into each other, a section page holding as Scroll's auto-play passes
 * one; then the reel's closing card.
 */
export function slideDirector(
  story: Story,
  range: ReelRange,
  layout: ReelLayout
): Director {
  const pages = reelScenes(story, range);
  if (!pages.length) throw new Error("Nothing to show");
  const block = (key: string): TextBlock =>
    layout.blocks.get(key) ?? { glyphs: [], top: 0, bottom: 0 };
  const scrimOf = (i: number) => {
    const scene = story.scenes[i];
    const strength = sceneScrim(getMedia(story, scene.mediaId), scene);
    const shape: GradientShape = sceneTextPosition(story, scene).phone.v;
    return { ...strength, shape };
  };

  const layers: Layer[] = [];
  const mount = (i: number, at: number, dissolve: boolean) => {
    const scene = story.scenes[i];
    const opacity = new Track(dissolve ? 0 : 1);
    if (dissolve) opacity.set(at, 1, MOTION.dissolveMs, EASE.inOut);
    const previous = layers[layers.length - 1];
    if (previous && dissolve) previous.goneAt = at + MOTION.dissolveMs;
    layers.push({
      media: getMedia(story, scene.mediaId),
      mountAt: at,
      driftMs: slideDriftMs(scene, scenePace(story, scene)),
      opacity,
      goneAt: Infinity,
    });
  };

  // The stage's darkening: one strength, blending across each change.
  const first = pages[0];
  const firstScrim = scrimOf(first);
  const base = new Track(firstScrim.base);
  const text = new Track(firstScrim.text);
  const shapes: {
    at: number;
    ms: number;
    from: GradientShape;
    to: GradientShape;
  }[] = [{ at: 0, ms: 0, from: firstScrim.shape, to: firstScrim.shape }];
  let shape = firstScrim.shape;
  const scrimTo = (i: number, at: number, ms: number) => {
    const next = scrimOf(i);
    base.set(at, next.base, ms);
    text.set(at, next.text, ms);
    shapes.push({ at, ms, from: shape, to: next.shape });
    shape = next.shape;
  };
  /** The stage's darkening hides under a title page or a section page. */
  const fromTitle = range.cover;
  const firstIsSection = sceneKind(story.scenes[first]) === "section";
  const stageScrim = new Track(fromTitle || firstIsSection ? 0 : 1);

  mount(first, 0, false);
  let owner = first;

  // The title page.
  let cover: {
    block: TextBlock;
    media: Media | null;
    opacity: Track;
    strength: { base: number; text: number };
    shape: GradientShape;
  } | null = null;
  let showAt: number;
  let settledAt = 0;
  if (fromTitle) {
    const coverMedia = story.coverMediaId
      ? getMedia(story, story.coverMediaId)
      : null;
    const ownPhoto =
      coverMedia && coverMedia.id !== story.scenes[first].mediaId
        ? coverMedia
        : null;
    const opacity = new Track(1);
    const begin = REEL.coverMs;
    opacity.set(begin, 0, ownPhoto ? MOTION.dissolveMs : MOTION.beatOutMs);
    if (!firstIsSection) stageScrim.set(begin, 1, MOTION.beatOutMs);
    cover = {
      block: block("cover"),
      media: ownPhoto,
      opacity,
      // Its own photo at the default strength, or the first scene's.
      strength: ownPhoto ? DEFAULT_SCRIM : firstScrim,
      shape: coverTextPosition(story).phone.v,
    };
    showAt =
      begin +
      (ownPhoto ? MOTION.dissolveMs * MOTION.firstBeatAt : MOTION.beatOutMs);
  } else {
    showAt = REEL.leadInMs;
  }

  const beats: BeatShown[] = [];
  const sections: {
    block: TextBlock;
    opacity: Track;
    strength: { base: number; text: number };
    shape: GradientShape;
  }[] = [];
  let endAt = 0;

  pages.forEach((i, p) => {
    const scene = story.scenes[i];
    const kind = sceneKind(scene);
    let next: number;
    if (kind === "section") {
      const opacity = new Track(0);
      opacity.set(showAt, 1, MOTION.beatInMs);
      next = showAt + REEL.sectionMs;
      opacity.set(next, 0, MOTION.beatInMs);
      const strength = sceneScrim(getMedia(story, scene.mediaId), scene);
      sections.push({
        block: block(`section:${scene.id}`),
        opacity,
        strength,
        shape: sectionTextPosition(scene).phone.v,
      });
    } else if (!scene.beats.length) {
      // A breather holds once its photo is in.
      next = Math.max(settledAt, showAt) + breatherMs(scene.settings.breather);
    } else {
      const pace = scenePace(story, scene);
      next = showAt;
      scene.beats.forEach((beat, j) => {
        const heading = beat.settings.style === "heading";
        const typed = pace === "typer" && !heading;
        const schedule = typed ? typerSchedule(plainText(beat.text)) : null;
        const doneAt = schedule
          ? showAt +
            (schedule[schedule.length - 1] ?? 0) +
            beatHoldMs(beat.text, "typed")
          : showAt +
            MOTION.beatInMs +
            beatHoldMs(beat.text, heading ? "heading" : "faded");
        // Held its time, it fades out as the story moves on: to the next
        // line on this photo, or (the last) on to the next page.
        beats.push({
          block: block(`beat:${beat.id}`),
          showAt,
          hideAt: doneAt,
          hideMs: MOTION.beatOutMs,
          schedule,
          rise: !typed,
        });
        if (j < scene.beats.length - 1) showAt = doneAt + MOTION.beatOutMs;
        else next = doneAt;
      });
    }

    const following = pages[p + 1];
    if (following === undefined) {
      endAt = next;
      return;
    }
    const nextScene = story.scenes[following];
    const nextKind = sceneKind(nextScene);
    if (nextKind === "section" && kind !== "section") {
      stageScrim.set(next, 0, MOTION.beatOutMs);
    } else if (nextKind !== "section" && kind === "section") {
      stageScrim.set(next, 1, MOTION.beatOutMs);
    }
    const samePhoto = story.scenes[owner].mediaId === nextScene.mediaId;
    if (samePhoto) {
      // No dissolve: the photo stays, still drifting; the next line
      // follows this one out.
      scrimTo(following, next, MOTION.beatOutMs);
      showAt = next + MOTION.beatOutMs;
      settledAt = next;
    } else {
      mount(following, next, true);
      owner = following;
      scrimTo(following, next, MOTION.dissolveMs);
      showAt = next + MOTION.dissolveMs * MOTION.firstBeatAt;
      settledAt = next + MOTION.dissolveMs;
    }
  });

  // The end page, or (without it) the last line out and the photo alone
  // a moment, as a lead-in would open.
  const endOpacity = new Track(0);
  if (range.end) endOpacity.set(endAt, 1, REEL.endInMs);
  const duration = range.end
    ? endAt + REEL.endInMs + REEL.endHoldMs
    : endAt + MOTION.beatOutMs + REEL.leadInMs;

  const gradientsAt = (t: number, strength: number) => {
    let change = shapes[0];
    for (const c of shapes) if (c.at <= t) change = c;
    const e = progress(t, change.at, change.ms);
    if (change.from === change.to || e >= 1) {
      return [{ shape: change.to, opacity: strength }];
    }
    return [
      { shape: change.from, opacity: strength * (1 - e) },
      { shape: change.to, opacity: strength * e },
    ];
  };

  const frameAt = (t: number): Op[] => {
    const ops: Op[] = [];
    for (const layer of layers) {
      if (t < layer.mountAt || t >= layer.goneAt) continue;
      ops.push({
        kind: "photo",
        mediaId: layer.media.id,
        focal: layer.media.focal,
        opacity: layer.opacity.value(t),
        scale: slideDrift(t - layer.mountAt, layer.driftMs),
      });
    }
    ops.push({
      kind: "group",
      opacity: stageScrim.value(t),
      ops: scrimOps(base.value(t), gradientsAt(t, text.value(t))),
    });
    for (const section of sections) {
      const opacity = section.opacity.value(t);
      if (opacity <= 0) continue;
      ops.push({
        kind: "group",
        opacity,
        ops: [
          ...scrimOps(section.strength.base, [
            { shape: section.shape, opacity: section.strength.text },
          ]),
          {
            kind: "text",
            opacity: 1,
            blocks: [{ block: section.block, opacity: 1, dy: 0 }],
          },
        ],
      });
    }
    const showing = beats.filter(
      (b) => t >= b.showAt && t < b.hideAt + b.hideMs
    );
    if (showing.length) {
      ops.push({
        kind: "text",
        opacity: 1,
        blocks: showing.map((b) => {
          const arrive = b.rise
            ? progress(t, b.showAt, MOTION.beatInMs, EASE.out)
            : 1;
          const leave = 1 - progress(t, b.hideAt, b.hideMs, EASE.in);
          return {
            block: b.block,
            opacity: arrive * leave,
            dy: b.rise ? MOTION.beatRisePx * (1 - arrive) : 0,
            revealed: b.schedule
              ? revealedAt(b.schedule, t - b.showAt)
              : undefined,
          };
        }),
      });
    }
    if (cover) {
      const opacity = cover.opacity.value(t);
      if (opacity > 0) {
        const coverOps: Op[] = [];
        if (cover.media) {
          coverOps.push({
            kind: "photo",
            mediaId: cover.media.id,
            focal: cover.media.focal,
            opacity: 1,
            scale: slideDrift(t, MOTION.slideDriftMinMs),
          });
        }
        coverOps.push(
          ...scrimOps(cover.strength.base, [
            { shape: cover.shape, opacity: cover.strength.text },
          ]),
          {
            kind: "text",
            opacity: 1,
            blocks: [{ block: cover.block, opacity: 1, dy: 0 }],
          }
        );
        ops.push({ kind: "group", opacity, ops: coverOps });
      }
    }
    const end = endOpacity.value(t);
    if (end > 0) {
      const card = reachesEnd(story, range) ? layout.end : layout.endPartial;
      ops.push({
        kind: "group",
        opacity: end,
        ops: [
          { kind: "dim", opacity: 0.6 },
          {
            kind: "text",
            opacity: 1,
            blocks: [{ block: card.block, opacity: 1, dy: 0 }],
          },
          ...(card.logo
            ? [{ kind: "image" as const, image: card.logo, opacity: 1 }]
            : []),
        ],
      });
    }
    return ops;
  };

  /** Photos mounted now, or within the next few seconds. */
  const photosAt = (t: number): string[] => {
    const ids: string[] = [];
    if (cover?.media && t < REEL.coverMs + MOTION.dissolveMs) {
      ids.push(cover.media.id);
    }
    for (const layer of layers) {
      if (layer.mountAt <= t + 4000 && t < layer.goneAt) {
        ids.push(layer.media.id);
      }
    }
    return ids;
  };

  return { duration, frameAt, photosAt };
}
