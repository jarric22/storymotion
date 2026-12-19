/**
 * A loading skeleton's grey stand-in for text or a control
 * (DESIGN-SYSTEM.md → Bone): a `surface` block pulsing gently (still with
 * reduced motion). Sized and shaped by `className`, as what it stands for.
 */
export function Bone({ className }: { className: string }) {
  return (
    <span
      aria-hidden
      // Its own corners when it says so (a round button), else `radius-sm`.
      className={`block bg-surface motion-safe:animate-pulse ${/\brounded-/.test(className) ? "" : "rounded-sm"} ${className}`}
    />
  );
}
