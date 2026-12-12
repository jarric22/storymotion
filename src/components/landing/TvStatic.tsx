"use client";

import { useEffect, useRef } from "react";

/** The noise is drawn this small and scaled up, for a coarse, TV grain. */
const GRAIN = { w: 130, h: 281 };
/** Grey levels, kept off pure black and white so it isn't harsh. */
const DARKEST = 30;
const RANGE = 200;

/**
 * TV static (DESIGN-SYSTEM.md → Landing): grey noise redrawn every frame
 * while `on`, filling its (positioned) parent, fading out quickly when it
 * stops. The landing phone shows it between scenes, like changing channel.
 */
export function TvStatic({ on }: { on: boolean }) {
  const ref = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!on || !canvas || !context) return;
    const image = context.createImageData(canvas.width, canvas.height);
    const pixels = new Uint32Array(image.data.buffer);
    let frame = 0;
    const draw = () => {
      for (let i = 0; i < pixels.length; i++) {
        const v = DARKEST + ((Math.random() * RANGE) | 0);
        // Opaque grey (ABGR, little-endian).
        pixels[i] = 0xff000000 | (v << 16) | (v << 8) | v;
      }
      context.putImageData(image, 0, 0);
      frame = requestAnimationFrame(draw);
    };
    draw();
    return () => cancelAnimationFrame(frame);
  }, [on]);

  return (
    <canvas
      ref={ref}
      width={GRAIN.w}
      height={GRAIN.h}
      aria-hidden
      className="pointer-events-none absolute inset-0 size-full transition-opacity duration-150 [image-rendering:pixelated]"
      style={{ opacity: on ? 1 : 0 }}
    />
  );
}
