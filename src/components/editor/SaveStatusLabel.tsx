import type { SaveStatus } from "@/hooks/useAutosave";

/** The autosave status in the editor header ("Every change saves itself"). */
export function SaveStatusLabel({
  status,
  onRetry,
}: {
  status: SaveStatus;
  onRetry: () => void;
}) {
  return (
    <span role="status" aria-live="polite">
      {status === "saved" && <span className="text-saved">SAVED</span>}
      {status === "saving" && "SAVING…"}
      {status === "error" && (
        <button
          type="button"
          onClick={onRetry}
          className="text-attention underline"
        >
          NOT SAVED · RETRY
        </button>
      )}
      {status === "signed-out" && (
        <button
          type="button"
          onClick={onRetry}
          className="text-attention underline"
        >
          SIGNED OUT · RETRY
        </button>
      )}
      {status === "conflict" && (
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="text-attention underline"
        >
          CHANGED ELSEWHERE · RELOAD
        </button>
      )}
    </span>
  );
}
