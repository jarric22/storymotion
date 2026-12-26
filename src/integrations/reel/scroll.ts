import { getMedia } from "@/lib/story/media";
import { DEFAULT_SCRIM, sceneScrim } from "@/lib/story/scrim";
import {
  type Breather,
  type Glide,
  glideAt,
  type Mark,
  rate,
  scrollTimeline,
  type Segment,
  segmentAt,
} from "@/lib/story/scroll-autoplay";
import { MOTION } from "@/lib/story/motion";
import {
  coverTextPosition,
  type Media,
  sceneTextPosition,
  type Story,
} from "@/lib/story/types";
import { clamp01, EASE, mix } from "./easing";
import type { GradientShape, Op, TextBlock } from "./frame";
import { REEL } from "./geometry";
import type { ReelLayout } from "./layout";
import { type ReelRange, reelScenes } from "./plan";
import { type Director, slideDrift } from "./slide";
import { Track } from "./track";

const VH = REEL.height;
/** `--sh`: 1% of the screen's height. */
const SH = VH / 100;
/** How far a line takes to fade in at the band's bottom (as
 * `useScrollScenes`). */
const EDGE = 0.1;
/** The simulation's step, s. */
const STEP = 1 / 240;
/** Past the last lines, before the reel's closing card comes in. */
const TAIL = 0.25;

/**
 * Where auto-play has the page at each moment (`useScrollAutoPlay`,
 * stepped through without a screen): the first lines settling in from
 * low on the screen at the first paragraph's pace, then each stretch at
 * its speed, open stretches in one glide, every change eased. Returns
 * the page's position every `STEP`, and when it reached `stopAt`.
 */
function simulate(
  segments: Segment[],
  start: number,
  settle: number,
  end: number,
  stopAt: number
): { positions: Float64Array; reachedAt: number } {
  const A = MOTION.scrollAutoPlay;
  const tau = A.easeMs / 3000;
  const limit = Math.ceil((REEL.maxMs * 2) / 1000 / STEP);
  const positions: number[] = [];
  let pos = start;
  let speed = 0;
  let glide: (Glide & { t: number }) | null = null;
  let settleTo = settle;
  let ramping = true;
  let reachedAt = -1;
  for (let k = 0; k < limit; k++) {
    const now = k * STEP;
    positions.push(pos);
    if (reachedAt < 0 && pos >= stopAt - 0.5) reachedAt = now * 1000;
    if (pos >= end - 0.5) break;
    if (settleTo && pos >= settleTo) settleTo = 0;
    if (!glide && !settleTo) {
      const seg = segmentAt(segments, pos);
      if (seg?.glide && seg.to - pos > 1) {
        const next = segments[segments.indexOf(seg) + 1];
        const d = seg.to - pos;
        let T = ((seg.ms / 1000) * d) / (seg.to - seg.from);
        if (speed * T > 3 * d) T = (3 * d) / speed;
        glide = {
          p0: pos,
          p1: seg.to,
          v0: speed,
          v1: Math.min(next ? rate(next) : 0, (3 * d) / T),
          T,
          t: 0,
        };
      }
    }
    if (glide) {
      glide.t += STEP;
      const at = glideAt(glide, glide.t);
      speed = at.v;
      pos = at.p;
      if (glide.t >= glide.T) glide = null;
    } else {
      const here = segmentAt(segments, settleTo || pos);
      const ahead = settleTo ? here : segmentAt(segments, pos + speed * tau);
      const target =
        ahead && !ahead.glide ? rate(ahead) : here ? rate(here) : 0;
      speed += (target - speed) * (1 - Math.exp(-STEP / tau));
      // From still, it eases in: slow, then reading pace.
      const ramp = ramping ? Math.min(1, (now * 1000) / A.startMs) : 1;
      if (ramp >= 1) ramping = false;
      pos += speed * STEP * ramp * ramp * (3 - 2 * ramp);
    }
    pos = Math.min(end, pos);
  }
  if (reachedAt < 0) reachedAt = (positions.length - 1) * STEP * 1000;
  return { positions: Float64Array.from(positions), reachedAt };
}

/**
 * Scroll as auto-play plays it on a phone (`ScrollReader` with
 * `useScrollScenes` and `useScrollAutoPlay`): the title page, then the
 * essay gliding up over photos that dissolve into each other as each
 * scene's first line rises, lines fading in at the band's bottom and out
 * line by line at its top; then the reel's closing card.
 */
export function scrollDirector(
  story: Story,
  range: ReelRange,
  layout: ReelLayout
): Director {
  const essay = layout.essay;
  if (!essay) throw new Error("No essay laid out");
  const pages = reelScenes(story, range);
  if (!pages.length) throw new Error("Nothing to show");
  const inRange = new Set(pages);
  const spec = layout.format.scroll;
  const line = spec.line * VH;

  // Positions are the page's scroll, from where the reel starts.
  const marks: Mark[] = essay.marks
    .filter((m) => inRange.has(m.scene))
    .map((m) => ({
      at: m.top - line,
      height: m.height,
      kind: m.kind,
      words: m.words,
    }));
  const breathers: Breather[] = essay.breathers
    .filter((b) => inRange.has(b.scene))
    .map((b) => ({ at: b.top - line, ms: b.ms }));
  const lastSection = essay.sections.get(pages[pages.length - 1]);
  const firstSection = essay.sections.get(pages[0]);
  if (!lastSection || !firstSection) throw new Error("No sections laid out");
  const readEnd = lastSection.top + lastSection.height - line;
  // With the end page, a little past the last line (the card fades in
  // over it); without, until the last line has risen out of the band.
  const tail = range.end ? TAIL : spec.line - spec.band.top + 0.02;
  const end = readEnd + tail * VH;

  // Opening: the first lines start low (the format's `start`) and rise to
  // the reading line at the first paragraph's pace; a photo-only first
  // scene starts at its own top and glides on with its hold.
  const firstMark = marks[0];
  const photoFirst =
    !firstMark || breathers.some((b) => b.at < firstMark.at - 1);
  const origin = photoFirst
    ? firstSection.top - line
    : firstMark.at - (spec.start - spec.line) * VH;
  const shift = (n: number) => n - origin;
  const segments = scrollTimeline({
    marks: marks.map((m) => ({ ...m, at: shift(m.at) })),
    breathers: breathers.map((b) => ({ ...b, at: shift(b.at) })),
    end: shift(end),
    vh: VH,
  });
  const firstRead = segments.find((s) => !s.glide);
  const fromTitle = range.cover;
  /** When the essay starts to move: after the title page, or at once. */
  const begin = fromTitle ? REEL.coverMs : 0;
  const run = simulate(
    segments,
    0,
    photoFirst || !firstRead ? 0 : firstRead.from,
    shift(end),
    shift(readEnd)
  );
  /** The page's scroll (essay px) at `t`. */
  const scrollAt = (t: number) => {
    const k = (t - begin) / 1000 / STEP;
    const p = run.positions;
    if (k <= 0) return origin + p[0];
    const i = Math.floor(k);
    if (i >= p.length - 1) return origin + p[p.length - 1];
    return origin + mix(p[i], p[i + 1], k - i);
  };
  const endAt = begin + run.reachedAt;
  // The end page, or (without it) the essay gliding on until its last
  // lines have gone.
  const duration = range.end
    ? endAt + REEL.endInMs + REEL.endHoldMs
    : begin + (run.positions.length - 1) * STEP * 1000;

  // The title page and the essay's arrival.
  const coverMedia = story.coverMediaId
    ? getMedia(story, story.coverMediaId)
    : null;
  const ownPhoto =
    fromTitle && coverMedia && coverMedia.id !== story.scenes[pages[0]].mediaId
      ? coverMedia
      : null;
  const coverOpacity = new Track(fromTitle ? 1 : 0);
  if (fromTitle) {
    coverOpacity.set(begin, 0, ownPhoto ? MOTION.dissolveMs : MOTION.beatOutMs);
  }
  const stageScrim = new Track(fromTitle ? 0 : 1);
  stageScrim.set(begin, 1, MOTION.beatOutMs);
  const essayOpacity = new Track(0);
  essayOpacity.set(begin, 1, MOTION.essayInMs, EASE.out);
  const endOpacity = new Track(0);
  if (range.end) endOpacity.set(endAt, 1, REEL.endInMs);

  const strengthOf = (i: number) => {
    const scene = story.scenes[i];
    return sceneScrim(getMedia(story, scene.mediaId), scene);
  };
  const firstScene = story.scenes[pages[0]];
  const coverStrength = ownPhoto ? DEFAULT_SCRIM : strengthOf(pages[0]);
  const coverShape: GradientShape = coverTextPosition(story).phone.v;
  // Scroll's phone text always sits low: one gradient shape.
  const shape: GradientShape = sceneTextPosition(story, firstScene).phone.v;
  const media = (i: number): Media => getMedia(story, story.scenes[i].mediaId);

  const blocks = pages.flatMap((i) => {
    const scene = story.scenes[i];
    const keys = [
      `section:${scene.id}`,
      ...scene.beats.map((b) => `beat:${b.id}`),
    ];
    return keys
      .map((key) => essay.blocks.get(key))
      .filter((b): b is TextBlock => !!b);
  });

  /** Each page's dissolve (1 once its photo is fully in) at a scroll. */
  const blendsAt = (P: number) =>
    pages.map((i, k) => {
      if (k === 0) return 1;
      const section = essay.sections.get(i);
      if (!section) return 0;
      const firstTop = section.firstTop - P;
      return clamp01((VH - firstTop) / (MOTION.scrollTransitionZone * VH));
    });

  const frameAt = (t: number): Op[] => {
    const P = scrollAt(t);
    const blends = blendsAt(P);
    let top = 0;
    blends.forEach((b, k) => {
      if (b > 0) top = k;
    });
    let floor = top;
    while (floor > 0 && blends[floor] < 1) floor--;

    const ops: Op[] = [];
    const parallax = MOTION.scrollParallax * VH;
    for (let k = floor; k <= top; k++) {
      const i = pages[k];
      const section = essay.sections.get(i);
      const photo = media(i);
      const blend = blends[k];
      if (!section || blend <= 0) continue;
      const rectTop = section.top - P;
      const drift = clamp01((VH - rectTop) / (section.height + VH));
      const leaving = blends[k + 1] ?? 0;
      ops.push({
        kind: "group",
        opacity: blend,
        ops: [
          {
            kind: "fill",
            mediaId: photo.id,
            focal: photo.focal,
            from: VH * 0.55,
          },
          {
            kind: "photo",
            mediaId: photo.id,
            focal: photo.focal,
            opacity: 1,
            scale: 1 + (MOTION.scrollDriftScale - 1) * drift,
            box: { top: -6 * SH, height: 110 * SH },
            y: (1 - blend) * parallax - leaving * parallax,
            feather: { top: 6 * SH, bottom: 4 * SH },
          },
        ],
      });
    }

    // The darkening: the opaque photo's strength, blending into each
    // arriving photo's as it dissolves in.
    const strengths = pages.map(strengthOf);
    let below = strengths[floor];
    for (let k = floor + 1; k < top; k++) {
      below = {
        base: mix(below.base, strengths[k].base, blends[k]),
        text: mix(below.text, strengths[k].text, blends[k]),
      };
    }
    const arriving = top > floor ? strengths[top] : below;
    const b = top > floor ? blends[top] : 0;
    ops.push({
      kind: "group",
      opacity: stageScrim.value(t),
      ops: [
        { kind: "dim", opacity: mix(below.base, arriving.base, b) },
        {
          kind: "gradient",
          shape,
          opacity: mix(below.text, arriving.text, b),
        },
      ],
    });

    // The essay: lines fade in as they rise across the band's bottom,
    // and out, line by line, at its top.
    const band = spec.band;
    const shown = blocks.flatMap((block) => {
      const rectTop = block.top - P;
      const rectBottom = block.bottom - P;
      if (rectBottom <= band.top * VH || rectTop >= VH) return [];
      // With a bottom mask, the mask fades each line in; otherwise the
      // paragraph fades in whole as its top line rises (the reader).
      const enter = band.fadeIn
        ? rectTop < band.bottom * VH
          ? 1
          : 0
        : clamp01((band.bottom * VH - rectTop) / (EDGE * VH));
      if (enter <= 0) return [];
      return [{ block, opacity: enter, dy: -P }];
    });
    // The last lines, still fading at the band's top, go as the closing
    // page comes in, so none show through it.
    const essayIn = essayOpacity.value(t) * (1 - endOpacity.value(t));
    if (shown.length && essayIn > 0) {
      ops.push({
        kind: "text",
        opacity: essayIn,
        blocks: shown,
        mask: {
          top: band.top * VH,
          fade: band.fadeOut * VH,
          bottom: band.fadeIn
            ? { at: band.bottom * VH, fade: band.fadeIn * VH }
            : undefined,
        },
      });
    }

    const cover = coverOpacity.value(t);
    if (cover > 0) {
      const coverOps: Op[] = [];
      if (ownPhoto) {
        coverOps.push({
          kind: "photo",
          mediaId: ownPhoto.id,
          focal: ownPhoto.focal,
          opacity: 1,
          scale: slideDrift(t, MOTION.slideDriftMinMs),
        });
      }
      coverOps.push(
        { kind: "dim", opacity: coverStrength.base },
        { kind: "gradient", shape: coverShape, opacity: coverStrength.text },
        {
          kind: "text",
          opacity: 1,
          blocks: [
            {
              block: layout.blocks.get("cover") ?? {
                glyphs: [],
                top: 0,
                bottom: 0,
              },
              opacity: 1,
              dy: 0,
            },
          ],
        }
      );
      ops.push({ kind: "group", opacity: cover, ops: coverOps });
    }

    const endIn = endOpacity.value(t);
    if (endIn > 0) {
      const card = layout.end;
      ops.push({
        kind: "group",
        opacity: endIn,
        ops: [
          { kind: "dim", opacity: 0.6 },
          {
            kind: "text",
            opacity: 1,
            blocks: [{ block: card.block, opacity: 1, dy: 0 }],
          },
          ...card.pictures.map((image) => ({
            kind: "image" as const,
            image,
            opacity: 1,
          })),
        ],
      });
    }
    return ops;
  };

  const photosAt = (t: number): string[] => {
    const ids = new Set<string>();
    if (ownPhoto && t < begin + MOTION.dissolveMs) ids.add(ownPhoto.id);
    const now = blendsAt(scrollAt(t));
    const soon = blendsAt(scrollAt(t + 4000));
    pages.forEach((i, k) => {
      const showing = now[k] > 0 && (now[k + 1] ?? 0) < 1;
      if (showing || (soon[k] > 0 && now[k] < 1)) ids.add(media(i).id);
    });
    return [...ids];
  };

  return { duration, frameAt, photosAt };
}
