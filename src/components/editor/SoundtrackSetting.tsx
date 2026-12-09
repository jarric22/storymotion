"use client";

import Image from "next/image";
import { useState } from "react";
import { findSong } from "@/app/edit/[storyId]/actions";
import { Button } from "@/components/ui/Button";
import { Segmented } from "@/components/ui/Segmented";
import { mediaUrl } from "@/lib/story/media";
import type { Scoring } from "@/lib/story/types";
import { inputClasses } from "./field";
import { SCORING_OPTIONS } from "./options";

type Song = Extract<Scoring, { kind: "song" }>;

const NOT_FOUND: Record<string, string> = {
  "not-a-link": "That isn't a Spotify or Apple Music song link.",
  "signed-out": "You're signed out. Sign in again to find a song.",
  "not-found": "Couldn't look that up for this story.",
};

/**
 * The story's soundtrack: silent, or a song the reader puts on in their own
 * Spotify or Apple Music app (PRD → The soundtrack card). Paste a link and
 * Find song fills in the title, artist, both links and cover art (copied
 * into storage). Anything not found is named, with fields to fill it in.
 */
export function SoundtrackSetting({
  storyId,
  scoring,
  onChange,
}: {
  storyId: string;
  scoring: Scoring;
  onChange: (scoring: Scoring) => void;
}) {
  // Song chosen but none found yet, before the first link.
  const [wantSong, setWantSong] = useState(scoring.kind === "song");
  // Kept when switching to Silent, so switching back restores it.
  const [lastSong, setLastSong] = useState<Song | undefined>(
    scoring.kind === "song" ? scoring : undefined
  );
  const [link, setLink] = useState("");
  const [finding, setFinding] = useState(false);
  const [note, setNote] = useState<string>();
  const [missing, setMissing] = useState<string[]>([]);

  const song = scoring.kind === "song" ? scoring : undefined;
  const kind = song || wantSong ? "song" : "silent";

  const choose = (next: "silent" | "song") => {
    setNote(undefined);
    if (next === "silent") {
      if (song) setLastSong(song);
      setWantSong(false);
      onChange({ kind: "silent" });
    } else {
      setWantSong(true);
      if (lastSong) onChange(lastSong);
    }
  };

  const find = async () => {
    if (!link.trim() || finding) return;
    setFinding(true);
    setNote(undefined);
    const result = await findSong(storyId, link).catch(() => null);
    setFinding(false);
    if (!result) {
      setNote("Couldn't reach the music services. Try again.");
      return;
    }
    if (!result.ok) {
      setNote(NOT_FOUND[result.reason]);
      return;
    }
    setLink("");
    setLastSong(result.scoring);
    setMissing(result.missing);
    onChange(result.scoring);
    if (result.missing.length) {
      setNote(`Couldn't find ${result.missing.join(", ")}.`);
    }
  };

  /** Fill in what the lookup couldn't find. */
  const edit = (patch: Partial<Song>) => {
    if (!song) return;
    const next = { ...song, ...patch };
    setLastSong(next);
    onChange(next);
  };
  const needsTitle = missing.includes("the song title") || song?.title === "";
  const needsArtist = missing.includes("the artist") || song?.artist === "";

  return (
    <div className="flex flex-col gap-3">
      <Segmented<"silent" | "song">
        label="Soundtrack"
        value={kind}
        options={SCORING_OPTIONS}
        onChange={choose}
      />

      {kind === "song" && (
        <>
          {song && (
            <div className="flex items-center gap-3">
              {song.artworkPath ? (
                <Image
                  src={mediaUrl(song.artworkPath)}
                  alt=""
                  width={56}
                  height={56}
                  sizes="56px"
                  className="size-14 shrink-0 rounded-sm"
                />
              ) : (
                <span
                  aria-hidden
                  className="size-14 shrink-0 rounded-sm bg-surface-alt"
                />
              )}
              <div className="min-w-0">
                <p className="truncate type-ui-button text-ink">
                  {song.title || "Untitled song"}
                </p>
                <p className="truncate type-ui-small text-ink-muted">
                  {song.artist || "Unknown artist"}
                </p>
                <p className="mt-0.5 type-label-small text-ink-muted">
                  {[
                    song.spotifyUrl && "Spotify",
                    song.appleMusicUrl && "Apple Music",
                  ]
                    .filter(Boolean)
                    .join(" · ")}
                </p>
              </div>
            </div>
          )}

          {song && needsTitle && (
            <label className="flex flex-col gap-1.5 type-label text-ink-muted">
              Song title
              <input
                className={inputClasses}
                value={song.title}
                maxLength={300}
                onChange={(event) => edit({ title: event.target.value })}
              />
            </label>
          )}
          {song && needsArtist && (
            <label className="flex flex-col gap-1.5 type-label text-ink-muted">
              Artist
              <input
                className={inputClasses}
                value={song.artist}
                maxLength={300}
                onChange={(event) => edit({ artist: event.target.value })}
              />
            </label>
          )}

          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              void find();
            }}
          >
            <input
              className={inputClasses}
              type="url"
              inputMode="url"
              placeholder={
                song
                  ? "Change song: paste a link"
                  : "Spotify or Apple Music link"
              }
              aria-label="Spotify or Apple Music link"
              value={link}
              onChange={(event) => setLink(event.target.value)}
            />
            <Button
              type="submit"
              variant="secondary"
              size="tool"
              className="shrink-0"
              disabled={!link.trim() || finding}
            >
              {finding ? "Finding…" : "Find song"}
            </Button>
          </form>
          {note && (
            <p role="status" className="type-ui-small text-ink-muted">
              {note}
            </p>
          )}
        </>
      )}
    </div>
  );
}
