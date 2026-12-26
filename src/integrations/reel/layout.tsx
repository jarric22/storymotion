"use client";

import type { CSSProperties, ReactNode } from "react";
import { SubstackMark } from "@/components/import/LinkSources";
import { AntennaMark } from "@/components/landing/Wordmark";
import { InlineText } from "@/components/story/InlineText";
import { BEAT_FONTS } from "@/lib/story/beat-fonts";
import { graphemes, JOINED } from "@/lib/story/graphemes";
import { breatherMs } from "@/lib/story/motion";
import { textBlockClasses } from "@/lib/story/text-layout";
import { countWords } from "@/lib/story/words";
import {
  coverTextPosition,
  type Placement,
  sceneKind,
  sceneTextPosition,
  sectionTextPosition,
  type Story,
  type TextPosition,
} from "@/lib/story/types";
import type { ReaderLink } from "@/lib/reader-link";
import type { MarkKind } from "@/lib/story/scroll-autoplay";
import type { Glyph, PlacedImage, TextBlock } from "./frame";
import { type FrameFormat, REEL, WIDE_SIDE } from "./geometry";

/**
 * The reel's text, laid out by the browser exactly as the readers lay it
 * out (their type styles, fonts, bold and italic, line breaks), on the
 * reel's phone screen (`REEL`), out of sight. `measureLayout()` then
 * reads where every character landed, for the canvas to draw.
 */

const PHONE_V = {
  top: "items-start",
  center: "items-center",
  bottom: "items-end",
} as const;

/**
 * Each page's text sits inside the format's margins (`FrameFormat`): the
 * reader's own, or clear of Instagram's controls. Wide pages (title,
 * sections, the closing card) get at least the reader's roomier sides.
 * Where the format asks, centred text gets the same room above and
 * below, so it sits on the frame's true middle.
 */
function frameStyle(
  format: FrameFormat,
  wide = false,
  centered = false
): CSSProperties {
  const { margin } = format;
  const edge = Math.max(margin.top, margin.bottom);
  const even = centered && format.evenCentre;
  const px = (n: number) => n / format.textScale;
  return {
    paddingTop: px(even ? edge : margin.top),
    paddingBottom: px(even ? edge : margin.bottom),
    paddingLeft: px(wide ? Math.max(WIDE_SIDE, margin.left) : margin.left),
    paddingRight: px(wide ? Math.max(WIDE_SIDE, margin.right) : margin.right),
  };
}

/** A page's text on the screen, at its place in the 3 × 3 grid. */
function Page({
  format,
  cell,
  wide,
  children,
}: {
  format: FrameFormat;
  cell: Placement;
  wide?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      data-reel-frame
      className={`absolute inset-0 flex justify-center ${PHONE_V[cell.v]}`}
      style={frameStyle(format, wide, cell.v === "center")}
    >
      {children}
    </div>
  );
}

/**
 * Out of sight, at the reel's size: every page's text (Slide), or the
 * essay (Scroll), then the title page and the closing cards.
 */
export function ReelLayoutProbe({
  story,
  format,
  ref,
}: {
  story: Story;
  format: FrameFormat;
  ref: React.Ref<HTMLDivElement>;
}) {
  const font = BEAT_FONTS[story.settings.beatFont];
  const cover = coverTextPosition(story);
  return (
    <div
      ref={ref}
      aria-hidden
      inert
      data-screen="phone"
      data-text-scale={format.textScale}
      className={`${font.variable} pointer-events-none fixed top-0 overflow-hidden`}
      style={
        {
          left: -20000,
          // Smaller type: a wider screen, shrunk to the reel's (the
          // browser reports every place shrunk; `readBlock` the fonts).
          width: REEL.width / format.textScale,
          height: REEL.height / format.textScale,
          "--sh": `${REEL.height / format.textScale / 100}px`,
          transform: `scale(${format.textScale})`,
          transformOrigin: "0 0",
        } as CSSProperties
      }
    >
      <Page format={format} cell={cover.phone} wide>
        <div className={textBlockClasses(cover)} data-reel-key="cover">
          <h1 className="type-display-cover text-ink">{story.title}</h1>
          <p className="mt-3 type-ui-body text-ink-soft">by {story.byline}</p>
          {format.coverSpacer && <div className="h-10" />}
        </div>
      </Page>
      {story.mode === "slide" ? (
        <SlidePages story={story} format={format} />
      ) : (
        <Essay story={story} format={format} />
      )}
      <EndPage story={story} format={format} />
    </div>
  );
}

function SlidePages({ story, format }: { story: Story; format: FrameFormat }) {
  const font = BEAT_FONTS[story.settings.beatFont];
  return story.scenes.map((scene) => {
    const kind = sceneKind(scene);
    if (kind === "song") return null;
    if (kind === "section") {
      const position = sectionTextPosition(scene);
      return (
        <Page key={scene.id} format={format} cell={position.phone} wide>
          <div
            className={textBlockClasses(position)}
            data-reel-key={`section:${scene.id}`}
          >
            {scene.settings.section?.label && (
              <p className="mb-3 type-label text-ink-soft">
                {scene.settings.section.label}
              </p>
            )}
            <h2 className="type-display-cover text-ink">
              {scene.settings.section?.title}
            </h2>
          </div>
        </Page>
      );
    }
    const position: TextPosition = sceneTextPosition(story, scene);
    return scene.beats.map((beat) => {
      const heading = beat.settings.style === "heading";
      return (
        <Page key={beat.id} format={format} cell={position.phone}>
          <p
            data-reel-key={`beat:${beat.id}`}
            className={`${textBlockClasses(position)} ${
              heading ? "type-display-section" : font.className
            } whitespace-pre-line text-ink`}
          >
            <InlineText
              text={beat.text}
              italic={!heading && font.italic}
              bold={!heading && font.bold}
            />
          </p>
        </Page>
      );
    });
  });
}

/**
 * Scroll's essay (as `ScrollReader` lays it out on a phone), in the
 * reel's column: a scene break between scenes, sections opening with
 * their title, headings and paragraphs. Song pages are left out.
 */
function Essay({ story, format }: { story: Story; format: FrameFormat }) {
  const font = BEAT_FONTS[story.settings.beatFont];
  const opening = story.scenes.findIndex((s) => sceneKind(s) !== "song");
  return (
    <div
      data-reel-essay
      className="absolute inset-x-0 top-0"
      style={{
        paddingLeft: format.margin.left / format.textScale,
        paddingRight: format.margin.right / format.textScale,
      }}
    >
      {story.scenes.map((scene, i) => {
        const kind = sceneKind(scene);
        if (kind === "song") return null;
        return (
          <section
            key={scene.id}
            data-reel-section={i}
            data-breather={
              kind === "scene" && !scene.beats.length
                ? breatherMs(scene.settings.breather)
                : undefined
            }
            className={
              i === opening
                ? "pt-[calc(10*var(--sh,1svh))]"
                : "pt-[calc(50*var(--sh,1svh))]"
            }
          >
            <div className="w-full text-left">
              {kind === "section" && (
                <div
                  data-auto="section"
                  data-reel-key={`section:${scene.id}`}
                  className="mb-6 flow-root"
                >
                  {scene.settings.section?.label && (
                    <p className="mb-3 type-label text-ink-soft">
                      {scene.settings.section.label}
                    </p>
                  )}
                  <h2 className="type-display-cover text-ink">
                    {scene.settings.section?.title}
                  </h2>
                </div>
              )}
              {scene.beats.map((beat) => {
                const heading = beat.settings.style === "heading";
                return (
                  <p
                    key={beat.id}
                    data-auto={heading ? "heading" : "paragraph"}
                    data-words={countWords(beat.text)}
                    data-reel-key={`beat:${beat.id}`}
                    className={`flow-root whitespace-pre-line text-ink ${
                      heading
                        ? "mt-4 mb-6 type-display-section"
                        : `mb-6 ${font.family} type-essay`
                    }`}
                  >
                    <InlineText
                      text={beat.text}
                      italic={!heading && font.italic}
                      bold={!heading && font.bold}
                    />
                  </p>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

/**
 * Read with Antenna, the video's last page, over the darkened last photo:
 * the title and author, then where the writing lives (the story's original
 * post, else where the writer writes: NOW ON SUBSTACK and the publication's
 * address), then the Antenna mark, "Read with" and "antenna" (white),
 * stacked. Not "The end": the video is often a taste, sending people on to
 * read. Nothing shaped like a button: a video can't be tapped, so the
 * writer adds their own link (a sticker, their bio) where they post it.
 */
function EndPage({ story, format }: { story: Story; format: FrameFormat }) {
  return (
    <div
      data-reel-frame
      className="absolute inset-0 flex items-center justify-center"
      style={frameStyle(format, true, true)}
    >
      <div
        data-reel-key="end"
        className="flex w-full flex-col items-center text-center"
      >
        <h2 className="type-display-cover text-ink">{story.title}</h2>
        <p className="mt-3 type-ui-body text-ink-soft">by {story.byline}</p>
        {story.readerLink && <WhereItLives link={story.readerLink} />}
        {/* Stacked and centred: the TV, "Read with", then the word. */}
        <span className="mt-10 flex type-display-header text-ink">
          <AntennaMark />
        </span>
        <p className="mt-3 type-ui-small text-ink-soft">Read with</p>
        <p className="mt-1 type-display-page text-ink">antenna</p>
      </div>
    </div>
  );
}

/**
 * Where the writing lives, as a credit rather than a button: the Substack
 * mark and NOW ON SUBSTACK (or READ MORE AT for another site) over the
 * address, its host alone.
 */
function WhereItLives({ link }: { link: ReaderLink }) {
  const host = link.label.split(/[/?#]/)[0].replace(/^www\./, "");
  const substack = link.kind === "substack";
  return (
    <div className="mt-8 flex flex-col items-center gap-2">
      <p className="flex items-center gap-2 type-label text-ink-soft">
        {/* The mark at 1em: a step up from the label, as an icon. */}
        {substack && (
          <span className="flex type-ui-body">
            <SubstackMark />
          </span>
        )}
        {substack ? "NOW ON SUBSTACK" : "READ MORE AT"}
      </p>
      <p className="type-ui-heading text-ink">{host}</p>
    </div>
  );
}

// ---- Reading the layout.

export interface EssayMark {
  kind: MarkKind;
  words: number;
  /** In the essay, from its top. */
  top: number;
  height: number;
  /** The page it's in (an index into `story.scenes`). */
  scene: number;
}

export interface EssayLayout {
  /** Each page's section: its top, the top of its first line, its height
   * (essay px). */
  sections: Map<number, { top: number; firstTop: number; height: number }>;
  marks: EssayMark[];
  breathers: { scene: number; top: number; ms: number }[];
  /** Every paragraph, heading and section title, in essay px. */
  blocks: Map<string, TextBlock>;
  height: number;
}

export interface ReelLayout {
  /** What it was laid out for. */
  format: FrameFormat;
  /** Slide pages and the title page, in screen px. */
  blocks: Map<string, TextBlock>;
  /** Read with Antenna, the last page. */
  end: { block: TextBlock; pictures: PlacedImage[] };
  essay: EssayLayout | null;
}

/** Fonts the layout uses, loaded before it's read (a fallback font
 * would put every line somewhere else). */
async function loadFonts(root: HTMLElement) {
  const fonts = new Set<string>();
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const parent = n.parentElement;
    if (parent) fonts.add(fontOf(getComputedStyle(parent)));
  }
  await Promise.all(
    [...fonts].map((f) => document.fonts.load(f).catch(() => []))
  );
  await document.fonts.ready;
  // Let the browser lay it out again in the loaded fonts.
  await new Promise((r) => requestAnimationFrame(() => r(null)));
  await new Promise((r) => requestAnimationFrame(() => r(null)));
}

function fontOf(style: CSSStyleDeclaration): string {
  return `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
}

/**
 * How far below a text box's top its baseline sits, for one element's
 * font, measured in that element (an empty inline-block's bottom is the
 * baseline), so the canvas puts letters on the line the browser did.
 */
function baselineOffset(parent: Element, cache: Map<string, number>): number {
  const style = getComputedStyle(parent);
  const key = fontOf(style);
  const known = cache.get(key);
  if (known !== undefined) return known;
  const probe = document.createElement("span");
  probe.textContent = "x";
  const mark = document.createElement("span");
  mark.style.cssText = "display:inline-block;width:0;height:0;";
  probe.append(mark);
  parent.append(probe);
  const range = document.createRange();
  range.selectNodeContents(probe.firstChild as Text);
  const top = range.getBoundingClientRect().top;
  const baseline = mark.getBoundingClientRect().top;
  probe.remove();
  const offset = baseline - top;
  cache.set(key, offset);
  return offset;
}

/** Where each character of an element's text landed, from `origin`. */
function readBlock(
  el: HTMLElement,
  origin: { x: number; y: number },
  cache: Map<string, number>
): TextBlock {
  const glyphs: Glyph[] = [];
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const range = document.createRange();
  // Positions come back shrunk with the probe; its type sizes don't.
  const k = Number(
    el.closest<HTMLElement>("[data-text-scale]")?.dataset.textScale ?? 1
  );
  let at = 0;
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const node = n as Text;
    const parent = node.parentElement;
    if (!parent) continue;
    const style = getComputedStyle(parent);
    const font =
      k === 1
        ? fontOf(style)
        : fontOf(style).replace(
            /([\d.]+)px/,
            (_, size: string) => `${Number(size) * k}px`
          );
    const color = style.color;
    const upper = style.textTransform === "uppercase";
    const offset = baselineOffset(parent, cache);
    const data = node.data;
    // One piece per character a reader sees, or a whole word in a script
    // whose letters join (as the typer and `InlineText` do).
    for (const m of data.matchAll(/\s+|\S+/g)) {
      const word = m[0];
      const start = m.index ?? 0;
      if (/^\s+$/.test(word)) continue;
      const pieces = JOINED.test(word)
        ? [{ at: 0, char: word }]
        : graphemes(word);
      for (const piece of pieces) {
        const from = start + piece.at;
        range.setStart(node, from);
        range.setEnd(node, from + piece.char.length);
        const rect = [...range.getClientRects()].find((r) => r.width > 0);
        if (!rect) continue;
        glyphs.push({
          text: upper ? piece.char.toUpperCase() : piece.char,
          x: rect.left - origin.x,
          y: rect.top + offset - origin.y,
          font,
          color,
          at: at + from,
        });
      }
    }
    at += data.length;
  }
  const box = el.getBoundingClientRect();
  return { glyphs, top: box.top - origin.y, bottom: box.bottom - origin.y };
}

/** The marks in an element (Antenna's, Substack's), as pictures to draw. */
async function readPictures(
  el: HTMLElement,
  origin: { x: number; y: number }
): Promise<PlacedImage[]> {
  const pictures = await Promise.all(
    [...el.querySelectorAll("svg")].map((svg) => readPicture(svg, origin))
  );
  return pictures.filter((p): p is PlacedImage => p !== null);
}

/** One mark, as a picture to draw. */
async function readPicture(
  svg: SVGSVGElement,
  origin: { x: number; y: number }
): Promise<PlacedImage | null> {
  const rect = svg.getBoundingClientRect();
  const copy = svg.cloneNode(true) as SVGSVGElement;
  // Standalone, it has no page styles: give each part its colours.
  const parts = [svg, ...svg.querySelectorAll("*")];
  const copies = [copy, ...copy.querySelectorAll("*")];
  parts.forEach((part, i) => {
    const style = getComputedStyle(part);
    const target = copies[i];
    target.removeAttribute("class");
    if (style.fill && style.fill !== "none") {
      target.setAttribute("fill", style.fill);
    } else if (part.getAttribute("fill") === "none") {
      target.setAttribute("fill", "none");
    }
    if (style.stroke && style.stroke !== "none") {
      target.setAttribute("stroke", style.stroke);
    }
  });
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  // Drawn at the reel's pixels, so the mark stays sharp.
  copy.setAttribute("width", String(rect.width * REEL.scale));
  copy.setAttribute("height", String(rect.height * REEL.scale));
  copy.setAttribute("overflow", "visible");
  const url = URL.createObjectURL(
    new Blob([new XMLSerializer().serializeToString(copy)], {
      type: "image/svg+xml",
    })
  );
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    return {
      image,
      x: rect.left - origin.x,
      y: rect.top - origin.y,
      width: rect.width,
      height: rect.height,
    };
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** Reads the probe once its fonts are in. */
export async function measureLayout(
  root: HTMLElement,
  format: FrameFormat
): Promise<ReelLayout> {
  await loadFonts(root);
  const cache = new Map<string, number>();
  const rootRect = root.getBoundingClientRect();
  const screen = { x: rootRect.left, y: rootRect.top };

  const blocks = new Map<string, TextBlock>();
  for (const frame of root.querySelectorAll<HTMLElement>(
    "[data-reel-frame] [data-reel-key]"
  )) {
    const key = frame.dataset.reelKey;
    if (key) blocks.set(key, readBlock(frame, screen, cache));
  }
  const card = async (key: string) => {
    const el = root.querySelector<HTMLElement>(`[data-reel-key="${key}"]`);
    return {
      block: blocks.get(key) ?? { glyphs: [], top: 0, bottom: 0 },
      pictures: el ? await readPictures(el, screen) : [],
    };
  };
  const end = await card("end");

  const essayEl = root.querySelector<HTMLElement>("[data-reel-essay]");
  let essay: EssayLayout | null = null;
  if (essayEl) {
    const r = essayEl.getBoundingClientRect();
    const origin = { x: r.left, y: r.top };
    const sections: EssayLayout["sections"] = new Map();
    const marks: EssayMark[] = [];
    const breathers: EssayLayout["breathers"] = [];
    const essayBlocks = new Map<string, TextBlock>();
    for (const section of essayEl.querySelectorAll<HTMLElement>(
      "[data-reel-section]"
    )) {
      const scene = Number(section.dataset.reelSection);
      const s = section.getBoundingClientRect();
      const first = section.querySelector("p") ?? section;
      sections.set(scene, {
        top: s.top - origin.y,
        firstTop: first.getBoundingClientRect().top - origin.y,
        height: s.height,
      });
      if (section.dataset.breather) {
        breathers.push({
          scene,
          top: s.top - origin.y,
          ms: Number(section.dataset.breather),
        });
      }
      for (const node of section.querySelectorAll<HTMLElement>("[data-auto]")) {
        const b = node.getBoundingClientRect();
        marks.push({
          kind: node.dataset.auto as MarkKind,
          words: Number(node.dataset.words ?? 0),
          top: b.top - origin.y,
          height: b.height,
          scene,
        });
        const key = node.dataset.reelKey;
        if (key) essayBlocks.set(key, readBlock(node, origin, cache));
      }
    }
    essay = {
      sections,
      marks,
      breathers,
      blocks: essayBlocks,
      height: r.height,
    };
  }
  return { format, blocks, end, essay };
}
