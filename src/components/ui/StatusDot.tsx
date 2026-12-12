type Status = "live" | "draft" | "attention";

const DOT: Record<Status, string> = {
  live: "bg-live shadow-ring-live",
  draft: "bg-draft",
  attention: "bg-attention",
};

const LABEL: Record<Status, string> = {
  live: "text-ink",
  draft: "text-ink-muted",
  attention: "text-attention",
};

/**
 * A round dot with a mono label for a story's or scene's state
 * (DESIGN-SYSTEM.md → StatusDot). The label carries the meaning, so the dot
 * is never alone.
 */
export function StatusDot({
  status,
  label,
}: {
  status: Status;
  label: string;
}) {
  return (
    <span className="inline-flex items-center gap-2">
      <span
        aria-hidden
        className={`size-2 shrink-0 rounded-full ${DOT[status]}`}
      />
      <span className={`type-label uppercase ${LABEL[status]}`}>{label}</span>
    </span>
  );
}
