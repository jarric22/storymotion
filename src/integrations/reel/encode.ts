import {
  BufferTarget,
  CanvasSource,
  canEncodeVideo,
  Mp4OutputFormat,
  Output,
  Quality,
} from "mediabunny";
import { Painter } from "./frame";
import { pixelHeight, pixelWidth, REEL } from "./geometry";
import type { ReelPhotos } from "./photos";
import type { Director } from "./slide";

/**
 * Whether this browser can make a reel: it encodes H.264 video itself
 * (WebCodecs: Safari 16.4 and later, Chrome, Edge; not Firefox on
 * Android).
 */
export async function canMakeReels(): Promise<boolean> {
  if (typeof window === "undefined" || !("VideoEncoder" in window)) {
    return false;
  }
  try {
    return await canEncodeVideo("avc", {
      width: pixelWidth,
      height: pixelHeight,
      quality: new Quality({ bitrate: REEL.bitrate }),
    });
  } catch {
    return false;
  }
}

/** Give the page a moment to show progress (and stay responsive). */
const breathe = () => new Promise((r) => setTimeout(r, 0));

/**
 * Draws every frame of the reel and encodes it as an MP4, in memory on
 * the device (nothing is uploaded). Faster than real time on a recent
 * phone. `onProgress` gets 0–1.
 */
export async function makeReel({
  director,
  photos,
  onProgress,
  signal,
}: {
  director: Director;
  photos: ReelPhotos;
  onProgress: (done: number) => void;
  signal: AbortSignal;
}): Promise<Blob> {
  const canvas = document.createElement("canvas");
  const painter = new Painter(canvas, photos);
  const target = new BufferTarget();
  const output = new Output({
    format: new Mp4OutputFormat({ fastStart: "in-memory" }),
    target,
  });
  const source = new CanvasSource(canvas, {
    codec: "avc",
    quality: new Quality({ bitrate: REEL.bitrate }),
    keyFrameInterval: 2,
  });
  output.addVideoTrack(source, { frameRate: REEL.fps });
  await output.start();

  const frames = Math.ceil((director.duration / 1000) * REEL.fps);
  try {
    for (let f = 0; f < frames; f++) {
      if (signal.aborted) throw new DOMException("Stopped", "AbortError");
      const t = (f * 1000) / REEL.fps;
      const needed = director.photosAt(t);
      await photos.ready(needed);
      photos.keepOnly(needed);
      painter.paint(director.frameAt(t));
      await source.add(f / REEL.fps, 1 / REEL.fps);
      if (f % 15 === 0) {
        onProgress(f / frames);
        await breathe();
      }
    }
    await output.finalize();
  } catch (error) {
    await output.cancel().catch(() => {});
    throw error;
  }
  onProgress(1);
  if (!target.buffer) throw new Error("No video was made");
  return new Blob([target.buffer], { type: "video/mp4" });
}
