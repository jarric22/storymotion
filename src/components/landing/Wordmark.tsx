/**
 * The wordmark (DESIGN-SYSTEM.md → Type): Story*motion*, Gloock, *motion*
 * in (synthesized) italic. `size` is a display type style.
 */
export function Wordmark({
  className = "type-display-title",
}: {
  className?: string;
}) {
  return (
    <span className={className}>
      Story<em>motion</em>
    </span>
  );
}
