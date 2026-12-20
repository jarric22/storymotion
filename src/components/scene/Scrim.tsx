import {
  desktopScrimShape,
  phoneScrimShape,
  SCRIM_GRADIENT,
  type ScrimStrength,
} from "@/lib/story/scrim";
import { MOTION } from "@/lib/story/motion";
import { useEffect, useRef, useState } from "react";
import type { TextPosition } from "@/lib/story/types";

interface ScrimProps {
  strength: ScrimStrength;
  /** Where the text sits; the gradient follows it on phone and on desktop. */
  position: TextPosition;
  /**
   * How long a change of strength takes. Match the scene transition so the
   * scrim blends across a dissolve; 0 when something else (scroll) drives it.
   */
  transitionMs?: number;
  /** Draw one screen's shape whatever the window (the editor's preview). */
  screen?: "phone" | "desktop";
  /**
   * Opacities set from outside, as CSS (a custom property the scroll
   * engine moves each frame), in place of `strength`'s: Scroll blends one
   * scene's darkening into the next's with the scroll.
   */
  live?: { base: string; text: string };
}

/**
 * The darkening between a photo and its text: a base dim over everything and
 * a gradient behind the text. One scrim sits above both photos during a
 * dissolve, so it blends between strengths and never drops to zero.
 */
export function Scrim({
  strength,
  position,
  transitionMs = 0,
  screen,
  live,
}: ScrimProps) {
  const transition =
    transitionMs > 0
      ? `opacity ${transitionMs}ms ${MOTION.ease.inOut}`
      : undefined;
  const gradient = { opacity: live?.text ?? strength.text, transition };
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div
        className="absolute inset-0 bg-scrim"
        style={{ opacity: live?.base ?? strength.base, transition }}
      />
      {/* Phone (portrait) and desktop (landscape) gradients; one shows. */}
      <Gradient
        className={`absolute inset-0 ${screen === "desktop" ? "hidden" : screen === "phone" ? "" : "desktop:hidden"}`}
        image={SCRIM_GRADIENT[phoneScrimShape(position.phone)]}
        style={gradient}
        fadeMs={transitionMs}
      />
      <Gradient
        className={`absolute inset-0 ${screen === "desktop" ? "" : screen === "phone" ? "hidden" : "hidden desktop:block"}`}
        image={SCRIM_GRADIENT[desktopScrimShape(position.desktop)]}
        style={gradient}
        fadeMs={transitionMs}
      />
    </div>
  );
}

/**
 * The gradient behind the text. When its shape changes (the next scene's
 * text sits elsewhere), the new shape fades in over the old, which fades
 * out, so the darkening never jumps from one place to another. `fadeMs` 0
 * swaps it at once (Scroll blends its scenes with the scroll instead).
 */
function Gradient({
  image,
  className,
  style,
  fadeMs,
}: {
  image: string;
  className: string;
  style: React.CSSProperties;
  fadeMs: number;
}) {
  const [shown, setShown] = useState(image);
  const [layers, setLayers] = useState([{ id: 0, image }]);
  /** Shapes fading out: they finish, however fast new ones arrive. */
  const fading = useRef(new Set<number>());
  // A new shape: add it on top (it fades in); the ones under it fade out,
  // finishing their fade even when shapes change quickly (only a shape
  // that hasn't begun to fade is dropped).
  // With no fade (Scroll, which blends scenes with the scroll), it swaps.
  if (image !== shown) {
    setShown(image);
    setLayers((current) => {
      const added = { id: current[current.length - 1].id + 1, image };
      return fadeMs > 0
        ? [
            ...current.filter(
              (l, i) => i === current.length - 1 || fading.current.has(l.id)
            ),
            added,
          ]
        : [added];
    });
  }
  const els = useRef(new Map<number, HTMLDivElement>());
  /** Shapes already faded in: a re-render must never start that again. */
  const arrived = useRef(new Set<number>([0]));

  useEffect(() => {
    const top = layers[layers.length - 1];
    for (const layer of layers) {
      const el = els.current.get(layer.id);
      if (!el || layer === top || fading.current.has(layer.id)) continue;
      fading.current.add(layer.id);
      el.animate([{}, { opacity: 0 }], {
        duration: fadeMs,
        easing: MOTION.ease.inOut,
        fill: "forwards",
      }).onfinish = () => {
        fading.current.delete(layer.id);
        arrived.current.delete(layer.id);
        setLayers((current) => current.filter((l) => l.id !== layer.id));
      };
    }
  }, [layers, fadeMs]);

  return layers.map((layer, i) => (
    <div
      key={layer.id}
      ref={(el) => {
        if (!el) {
          els.current.delete(layer.id);
          return;
        }
        els.current.set(layer.id, el);
        if (arrived.current.has(layer.id)) return;
        arrived.current.add(layer.id);
        // Not the first shape: it arrives by fading in.
        if (i > 0 && fadeMs > 0) {
          el.animate([{ opacity: 0 }, {}], {
            duration: fadeMs,
            easing: MOTION.ease.inOut,
          });
        }
      }}
      className={className}
      style={{ ...style, backgroundImage: layer.image }}
    />
  ));
}
