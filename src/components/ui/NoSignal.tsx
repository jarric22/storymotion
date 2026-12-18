/**
 * No signal (DESIGN-SYSTEM.md → Not found and errors): faint scanlines over
 * the page and a lighter band rolling down it, like a TV with nothing on
 * this channel; the cover player's look (`MovingCover`), quieter. Behind
 * everything, decorative; the band stops with reduced motion.
 */
export function NoSignal() {
  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-0 overflow-hidden"
    >
      <div className="no-signal-scanlines absolute inset-0" />
      <div className="no-signal-roll absolute inset-x-0 top-0 h-1/4" />
    </div>
  );
}
