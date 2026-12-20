import { EASE, type Ease, mix, progress } from "./easing";

/**
 * A value that changes over the reel's time as a CSS transition would:
 * each change starts from wherever the value is at that moment and eases
 * to its target. Changes are added in time order.
 */
export class Track {
  private readonly changes: {
    at: number;
    ms: number;
    ease: Ease;
    from: number;
    to: number;
  }[] = [];

  constructor(private readonly initial: number) {}

  set(at: number, to: number, ms: number, ease: Ease = EASE.inOut) {
    this.changes.push({ at, ms, ease, from: this.value(at), to });
  }

  value(t: number): number {
    let current = this.initial;
    for (const c of this.changes) {
      if (c.at > t) break;
      current = mix(c.from, c.to, progress(t, c.at, c.ms, c.ease));
    }
    return current;
  }
}
