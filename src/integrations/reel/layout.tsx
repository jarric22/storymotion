"use client";

import type { CSSProperties, ReactNode } from "react";
import { InlineText } from "@/components/story/InlineText";
import { Wordmark } from "@/components/landing/Wordmark";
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
  return {
    paddingTop: even ? edge : margin.top,
    paddingBottom: even ? edge : margin.bottom,
    paddingLeft: wide ? Math.max(WIDE_SIDE, margin.left) : margin.left,
    paddingRight: wide ? Math.max(WIDE_SIDE, margin.right) : margin.right,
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

/** The story's link as shown: "antenna.page/jarric/baseball". */
export function shownLink(siteUrl: string, username: string, slug: string) {
  return cleanLink(`${siteUrl}/${username}/${slug}`);
}

/** A link as the closing card shows it: no "https://", "www." or
 * trailing slash. */
export function cleanLink(link: string): string {
  return link
    .trim()
    .replace(/^https?:\/\//i, "")
    .replace(/^www\./i, "")
    .replace(/\/+$/, "");
}

/**
 * Out of sight, at the reel's size: every page's text (Slide), or the
 * essay (Scroll), then the title page and the closing cards.
 */
export function ReelLayoutProbe({
  story,
  format,
  link,
  ref,
}: {
  story: Story;
  format: FrameFormat;
  /** The closing card's link, as shown; empty for none. */
  link: string;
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
      className={`${font.variable} pointer-events-none fixed top-0 overflow-hidden`}
      style={
        {
          left: -20000,
          width: REEL.width,
          height: REEL.height,
          "--sh": `${REEL.height / 100}px`,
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
      <EndCard story={story} format={format} link={link} complete />
      <EndCard story={story} format={format} link={link} complete={false} />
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
        paddingLeft: format.margin.left,
        paddingRight: format.margin.right,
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
 * The reel's closing card, over the darkened last photo: "The end" when
 * it reaches it, the title and author, the writer's link if they gave
 * one (the story on Antenna, their newsletter…), and the Antenna mark
 * (white, over a photo).
 */
function EndCard({
  story,
  format,
  link,
  complete,
}: {
  story: Story;
  format: FrameFormat;
  link: string;
  complete: boolean;
}) {
  return (
    <div
      data-reel-frame
      className="absolute inset-0 flex items-center justify-center"
      style={frameStyle(format, true, true)}
    >
      <div
        data-reel-key={complete ? "end" : "end-partial"}
        className="flex w-full flex-col items-center text-center"
      >
        {complete && <p className="type-label text-ink-soft">The end</p>}
        <h2 className={`${complete ? "mt-4" : ""} type-display-cover text-ink`}>
          {story.title}
        </h2>
        <p className="mt-3 type-ui-body text-ink-soft">by {story.byline}</p>
        {link && (
          <>
            <p className="mt-10 type-ui-small text-ink-soft">
              {complete ? "Read it here" : "Read the full story"}
            </p>
            <p className="mt-1 type-ui-body break-words text-ink">
              {/* A long link wraps at its slashes, never mid-word. */}
              {link.split("/").map((part, i) => (
                <span key={i}>
                  {i > 0 && "/"}
                  {i > 0 && <wbr />}
                  {part}
                </span>
              ))}
            </p>
          </>
        )}
        <Wordmark className="mt-10 type-display-header text-ink" />
      </div>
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
  end: { block: TextBlock; logo: PlacedImage | null };
  endPartial: { block: TextBlock; logo: PlacedImage | null };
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
  let at = 0;
  for (let n = walker.nextNode(); n; n = walker.nextNode()) {
    const node = n as Text;
    const parent = node.parentElement;
    if (!parent) continue;
    const style = getComputedStyle(parent);
    const font = fontOf(style);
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

/** The Antenna mark in an element, as a picture to draw. */
async function readLogo(
  el: HTMLElement,
  origin: { x: number; y: number }
): Promise<PlacedImage | null> {
  const svg = el.querySelector("svg");
  if (!svg) return null;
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

/** The closing cards, as laid out now. */
async function readEndCards(
  root: HTMLElement,
  screen: { x: number; y: number },
  cache: Map<string, number>
): Promise<Pick<ReelLayout, "end" | "endPartial">> {
  const card = async (key: string) => {
    const el = root.querySelector<HTMLElement>(`[data-reel-key="${key}"]`);
    return {
      block: el
        ? readBlock(el, screen, cache)
        : { glyphs: [], top: 0, bottom: 0 },
      logo: el ? await readLogo(el, screen) : null,
    };
  };
  return { end: await card("end"), endPartial: await card("end-partial") };
}

/** Reads the closing cards again (their link changed). */
export async function measureEndCards(
  root: HTMLElement
): Promise<Pick<ReelLayout, "end" | "endPartial">> {
  const rect = root.getBoundingClientRect();
  return readEndCards(root, { x: rect.left, y: rect.top }, new Map());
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
  const { end, endPartial } = await readEndCards(root, screen, cache);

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
  return { format, blocks, end, endPartial, essay };
}
