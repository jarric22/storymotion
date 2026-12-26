"use client";

import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import type { Screen } from "@/lib/story/types";

/** The screens the desktop editor previews on, at their real size. */
export const DEVICES: Record<Screen, { width: number; height: number }> = {
  phone: { width: 390, height: 844 },
  desktop: { width: 1280, height: 800 },
};

/**
 * A device's screen, drawn at its real size and scaled to fit the space
 * it's given (DESIGN-SYSTEM.md → Desktop editor). Inside, the story lays
 * itself out for `screen` (`data-screen`, the `desktop:` variant), however
 * wide the window is, so type, crops and places are exactly a reader's.
 */
export function DeviceFrame({
  screen,
  size,
  overlay,
  children,
}: {
  screen: Screen;
  /** Another screen size than the device's, laid out as `screen` (the
   * pitch page's ending, on a video's 9:16 screen). */
  size?: { width: number; height: number };
  /** Controls over the screen at their own size (not scaled with it), e.g.
   * the import preview's PREVIEW and close. */
  overlay?: ReactNode;
  children: ReactNode;
}) {
  const space = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState<{ width: number; height: number } | null>(
    null
  );
  useLayoutEffect(() => {
    const el = space.current;
    if (!el) return;
    const measure = () =>
      setRoom({ width: el.clientWidth, height: el.clientHeight });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const device = size ?? DEVICES[screen];
  const scale = room
    ? Math.min(room.width / device.width, room.height / device.height)
    : 0;

  return (
    <div ref={space} className="relative h-full w-full">
      {room && scale > 0 && (
        <div
          data-screen={screen}
          className="absolute overflow-hidden rounded-md shadow-float"
          style={{
            // The screen's height in 1% steps, for layouts sized to the
            // screen (the Scroll reader's svh): a frame isn't the window.
            ["--sh" as string]: `${device.height / 100}px`,
            width: device.width,
            height: device.height,
            left: (room.width - device.width * scale) / 2,
            top: (room.height - device.height * scale) / 2,
            transform: `scale(${scale})`,
            transformOrigin: "top left",
          }}
        >
          {children}
        </div>
      )}
      {room && scale > 0 && overlay && (
        <div
          // Taps go through to the screen, except on the controls, which
          // take them (`pointer-events-auto` on each).
          className="pointer-events-none absolute"
          style={{
            width: device.width * scale,
            height: device.height * scale,
            left: (room.width - device.width * scale) / 2,
            top: (room.height - device.height * scale) / 2,
          }}
        >
          {overlay}
        </div>
      )}
    </div>
  );
}
