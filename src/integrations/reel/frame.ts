import type { FocalPoint } from "@/lib/story/types";
import { REEL } from "./geometry";

/**
 * One frame of a reel, as a list of things to draw, bottom to top, in the
 * reel screen's CSS px (`REEL`). The Slide and Scroll directors say what's on
 * screen at a moment; `paint()` draws it.
 */

/** A character (or a joined word) where the browser laid it out: its
 * left edge and baseline, in its block's screen position. */
export interface Glyph {
  text: string;
  x: number;
  y: number;
  /** A canvas font string. */
  font: string;
  color: string;
  /** Where it starts in the plain text (as the typer counts). */
  at: number;
}

/** A run of text as laid out: a beat, a title page's title, a paragraph. */
export interface TextBlock {
  glyphs: Glyph[];
  /** Its box, top and bottom, on the screen. */
  top: number;
  bottom: number;
}

/** A picture laid out with the text (the Antenna mark). */
export interface PlacedImage {
  image: CanvasImageSource;
  x: number;
  y: number;
  width: number;
  height: number;
}

/** The darkening's gradient behind the text, as on a phone. */
export type GradientShape = "top" | "center" | "bottom";

export type Op =
  /** A scene photo filling `box` (the screen unless given), cropped at its
   * focal point and zoomed toward it; `y` moves the box (Scroll's
   * parallax); `feather` fades its top and bottom edges (px). */
  | {
      kind: "photo";
      mediaId: string;
      focal: FocalPoint;
      opacity: number;
      scale: number;
      box?: { top: number; height: number };
      y?: number;
      feather?: { top: number; bottom: number };
    }
  /** Scroll's soft fill under a phone photo: a tiny copy of it, stretched
   * and blurred, in the bottom part of the screen. */
  | { kind: "fill"; mediaId: string; focal: FocalPoint; from: number }
  /** Black over the whole frame (the base dim, the end card's shade). */
  | { kind: "dim"; opacity: number }
  | { kind: "gradient"; shape: GradientShape; opacity: number }
  /** Text with the readers' shadow. `revealed`: typed so far (plain
   * characters); `mask`: lines fade out above a line fixed on the screen
   * (Scroll's band) and, with `bottom`, in above another, nothing below. */
  | {
      kind: "text";
      opacity: number;
      blocks: {
        block: TextBlock;
        opacity: number;
        dy: number;
        revealed?: number;
      }[];
      mask?: {
        top: number;
        fade: number;
        bottom?: { at: number; fade: number };
      };
    }
  /** Drawn together, then faded as one. */
  | { kind: "image"; image: PlacedImage; opacity: number }
  | { kind: "group"; opacity: number; ops: Op[] };

/** What the painter needs from the photos: each ready to draw. */
export interface PhotoSource {
  photo(mediaId: string): HTMLImageElement | null;
  /** The tiny copy for Scroll's fill. */
  fill(mediaId: string): HTMLCanvasElement | null;
}

const { width: W, height: H } = REEL;

/** `scrim` (black) at an opacity. */
const black = (a: number) => `rgba(0, 0, 0, ${a})`;

/** The phone gradients of `SCRIM_GRADIENT` (src/lib/story/scrim.ts). */
function gradient(ctx: CanvasRenderingContext2D, shape: GradientShape) {
  if (shape === "center") {
    // radial-gradient(ellipse 75% 60% at 50% 50%, 100% 0%, 80% 40%,
    // transparent 100%)
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, black(1));
    g.addColorStop(0.4, black(0.8));
    g.addColorStop(1, black(0));
    ctx.save();
    ctx.translate(W / 2, H / 2);
    ctx.scale(W * 0.75, H * 0.6);
    ctx.fillStyle = g;
    ctx.fillRect(-W, -H, 2 * W, 2 * H);
    ctx.restore();
    return;
  }
  // linear-gradient(to top / to bottom, 100% 0%, 92% 22%, 55% 45%,
  // transparent 75%)
  const g =
    shape === "bottom"
      ? ctx.createLinearGradient(0, H, 0, 0)
      : ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, black(1));
  g.addColorStop(0.22, black(0.92));
  g.addColorStop(0.45, black(0.55));
  g.addColorStop(0.75, black(0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
}

/** Where a photo lands: `object-fit: cover` at its focal point, zoomed
 * around it (`transform-origin` at the focal point). */
function photoRect(
  image: { width: number; height: number },
  focal: FocalPoint,
  top: number,
  height: number,
  scale: number
) {
  const k = Math.max(W / image.width, height / image.height);
  const w = image.width * k;
  const h = image.height * k;
  const fx = Math.min(1, Math.max(0, focal.x));
  const fy = Math.min(1, Math.max(0, focal.y));
  const x = (W - w) * fx;
  const y = top + (height - h) * fy;
  const ox = W * fx;
  const oy = top + height * fy;
  return {
    x: ox + (x - ox) * scale,
    y: oy + (y - oy) * scale,
    w: w * scale,
    h: h * scale,
  };
}

/**
 * Draws frames onto a canvas at the reel's size. Groups and text are
 * drawn on layers of their own first (a group fades as one; text gets its
 * shadow once, for all its letters).
 */
export class Painter {
  private readonly ctx: CanvasRenderingContext2D;
  private readonly layers: CanvasRenderingContext2D[] = [];

  /** `scale`: pixels per CSS px (the reel's 3, or less for a preview). */
  constructor(
    canvas: HTMLCanvasElement,
    private readonly photos: PhotoSource,
    private readonly scale: number = REEL.scale
  ) {
    canvas.width = Math.round(W * scale);
    canvas.height = Math.round(H * scale);
    this.ctx = context(canvas);
  }

  /** A spare full-size layer for nesting depth `depth`. */
  private layer(depth: number): CanvasRenderingContext2D {
    const S = this.scale;
    while (this.layers.length <= depth) {
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(W * S);
      canvas.height = Math.round(H * S);
      this.layers.push(context(canvas));
    }
    const ctx = this.layers[depth];
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, W * S, H * S);
    ctx.setTransform(S, 0, 0, S, 0, 0);
    return ctx;
  }

  paint(ops: Op[]) {
    const S = this.scale;
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    // `bg-sunken`, under everything (the stage's own background).
    ctx.fillStyle = "#0a0a0c";
    ctx.fillRect(0, 0, W * S, H * S);
    ctx.setTransform(S, 0, 0, S, 0, 0);
    this.draw(ctx, ops, 0);
  }

  private draw(ctx: CanvasRenderingContext2D, ops: Op[], depth: number) {
    for (const op of ops) {
      switch (op.kind) {
        case "photo":
          this.photo(ctx, op, depth);
          break;
        case "fill":
          this.fill(ctx, op);
          break;
        case "dim":
          if (op.opacity <= 0) break;
          ctx.globalAlpha = Math.min(1, op.opacity);
          ctx.fillStyle = black(1);
          ctx.fillRect(0, 0, W, H);
          ctx.globalAlpha = 1;
          break;
        case "gradient":
          if (op.opacity <= 0) break;
          ctx.globalAlpha = Math.min(1, op.opacity);
          gradient(ctx, op.shape);
          ctx.globalAlpha = 1;
          break;
        case "text":
          this.text(ctx, op, depth);
          break;
        case "image": {
          if (op.opacity <= 0) break;
          const { image, x, y, width, height } = op.image;
          ctx.globalAlpha = Math.min(1, op.opacity);
          ctx.drawImage(image, x, y, width, height);
          ctx.globalAlpha = 1;
          break;
        }
        case "group": {
          if (op.opacity <= 0 || !op.ops.length) break;
          if (op.opacity >= 1) {
            this.draw(ctx, op.ops, depth);
            break;
          }
          const layer = this.layer(depth);
          this.draw(layer, op.ops, depth + 1);
          composite(ctx, layer.canvas, op.opacity);
          break;
        }
      }
    }
  }

  private photo(
    ctx: CanvasRenderingContext2D,
    op: Extract<Op, { kind: "photo" }>,
    depth: number
  ) {
    if (op.opacity <= 0) return;
    const image = this.photos.photo(op.mediaId);
    if (!image) return;
    const top = (op.box?.top ?? 0) + (op.y ?? 0);
    const height = op.box?.height ?? H;
    const r = photoRect(
      { width: image.naturalWidth, height: image.naturalHeight },
      op.focal,
      top,
      height,
      op.scale
    );
    if (!op.feather) {
      ctx.globalAlpha = Math.min(1, op.opacity);
      ctx.drawImage(image, r.x, r.y, r.w, r.h);
      ctx.globalAlpha = 1;
      return;
    }
    // Feathered edges: the photo on a layer, its edges faded out.
    const layer = this.layer(depth);
    layer.drawImage(image, r.x, r.y, r.w, r.h);
    const g = layer.createLinearGradient(0, top, 0, top + height);
    const a = op.feather.top / height;
    const b = 1 - op.feather.bottom / height;
    g.addColorStop(0, black(0));
    g.addColorStop(a, black(1));
    g.addColorStop(b, black(1));
    g.addColorStop(1, black(0));
    layer.globalCompositeOperation = "destination-in";
    layer.fillStyle = g;
    layer.fillRect(0, 0, W, H);
    layer.globalCompositeOperation = "source-over";
    composite(ctx, layer.canvas, op.opacity);
  }

  private fill(
    ctx: CanvasRenderingContext2D,
    op: Extract<Op, { kind: "fill" }>
  ) {
    const tiny = this.photos.fill(op.mediaId);
    if (!tiny) return;
    // As the readers' PhotoFill: the whole screen's crop, zoomed 1.1,
    // shown only from `from` down.
    const r = photoRect(tiny, op.focal, 0, H, 1.1);
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, op.from, W, H - op.from);
    ctx.clip();
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(tiny, r.x, r.y, r.w, r.h);
    ctx.restore();
  }

  private text(
    ctx: CanvasRenderingContext2D,
    op: Extract<Op, { kind: "text" }>,
    depth: number
  ) {
    if (op.opacity <= 0) return;
    const blocks = op.blocks.filter((b) => b.opacity > 0);
    if (!blocks.length) return;
    const layer = this.layer(depth);
    layer.textBaseline = "alphabetic";
    let font = "";
    let color = "";
    for (const { block, opacity, dy, revealed } of blocks) {
      layer.globalAlpha = Math.min(1, opacity);
      for (const g of block.glyphs) {
        if (revealed !== undefined && g.at >= revealed) continue;
        const y = g.y + dy;
        if (y < -80 || y > H + 80) continue;
        if (g.font !== font) layer.font = font = g.font;
        if (g.color !== color) layer.fillStyle = color = g.color;
        layer.fillText(g.text, g.x, y);
      }
    }
    layer.globalAlpha = 1;
    if (op.mask) {
      // Lines fade out at a height fixed on the screen: clear above
      // `top`, whole below `top + fade`; with `bottom`, whole down to
      // `at - fade`, clear from `at`.
      const { top, fade, bottom } = op.mask;
      const end = bottom ? bottom.at : top + fade;
      const g = layer.createLinearGradient(0, top, 0, end);
      g.addColorStop(0, black(0));
      g.addColorStop(Math.min(1, fade / (end - top)), black(1));
      if (bottom) {
        g.addColorStop(Math.max(0, 1 - bottom.fade / (end - top)), black(1));
        g.addColorStop(1, black(0));
      }
      layer.globalCompositeOperation = "destination-in";
      layer.fillStyle = g;
      layer.fillRect(0, 0, W, H);
      layer.globalCompositeOperation = "source-over";
    }
    const S = this.scale;
    // `text-shadow-beat`: 0 1px 12px rgba(0, 0, 0, 0.45). A shadow isn't
    // scaled with the drawing, so it's given in the frame's pixels.
    ctx.save();
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.shadowColor = black(0.45);
    ctx.shadowBlur = 12 * S;
    ctx.shadowOffsetY = 1 * S;
    ctx.globalAlpha = Math.min(1, op.opacity);
    ctx.drawImage(layer.canvas, 0, 0);
    ctx.restore();
  }
}

function context(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext("2d", { alpha: true });
  if (!ctx) throw new Error("No 2D canvas");
  return ctx;
}

/** A full-size layer onto a context at an opacity. */
function composite(
  ctx: CanvasRenderingContext2D,
  layer: HTMLCanvasElement,
  opacity: number
) {
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = Math.min(1, opacity);
  ctx.drawImage(layer, 0, 0);
  ctx.restore();
}
