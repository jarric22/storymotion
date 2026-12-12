"use client";

import Image from "next/image";
import { useState } from "react";
import { findSong } from "@/app/edit/[storyId]/actions";
import { Button, buttonClasses } from "@/components/ui/Button";
import { MusicServiceLogo } from "@/components/ui/MusicServiceLogo";
import { SERVICE_NAME } from "@/lib/music/links";
import { mediaUrl } from "@/lib/story/media";
import type { Song } from "@/lib/story/types";
import { inputClasses } from "./field";

const NOT_FOUND: Record<string, string> = {
  "not-a-link": "That isn't a Spotify or Apple Music song link.",
  "signed-out": "You're signed out. Sign in again to find a song.",
  "not-found": "Couldn't look that up for this story.",
};

/**
 * A song page's song (PRD → The soundtrack card). A new page asks for a
 * Spotify or Apple Music link: Find song fills in the title, artist, both
 * links and cover art (copied into storage); anything not found is named,
 * with fields to fill it in. Once found, it shows as the reader will see it,
 * with its links. To change it, remove the page and add another.
 */
export function SongSetting({
  storyId,
  song,
  onChange,
}: {
  storyId: string;
  song: Song | undefined;
  onChange: (song: Song) => void;
}) {
  const [link, setLink] = useState("");
  const [finding, setFinding] = useState(false);
  const [note, setNote] = useState<string>();
  const [missing, setMissing] = useState<string[]>([]);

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
    setMissing(result.missing);
    onChange(result.song);
    if (result.missing.length) {
      setNote(`Couldn't find ${result.missing.join(", ")}.`);
    }
  };

  /** Fill in what the lookup couldn't find. */
  const edit = (patch: Partial<Song>) => {
    if (song) onChange({ ...song, ...patch });
  };
  const needsTitle = missing.includes("the song title") || song?.title === "";
  const needsArtist = missing.includes("the artist") || song?.artist === "";

  return (
    <div className="flex flex-col gap-3">
      {song && (
        // The song as the reader will see it: art, then title and artist,
        // then its links to try. To change it, remove the page and add
        // another.
        <div className="flex flex-col items-center gap-3 text-center">
          {song.artworkPath ? (
            <Image
              src={mediaUrl(song.artworkPath)}
              alt=""
              width={160}
              height={160}
              sizes="160px"
              className="size-40 rounded-sm shadow-float"
            />
          ) : (
            <span aria-hidden className="size-40 rounded-sm bg-surface-alt" />
          )}
          <div className="min-w-0">
            <p className="type-ui-heading text-ink">
              {song.title || "Untitled song"}
            </p>
            <p className="type-ui-body text-ink-muted">
              {song.artist || "Unknown artist"}
            </p>
          </div>
          <div className="flex w-full gap-2">
            {(
              [
                ["spotify", song.spotifyUrl],
                ["apple", song.appleMusicUrl],
              ] as const
            ).map(
              ([service, url]) =>
                url && (
                  <a
                    key={service}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`flex-1 gap-2 ${buttonClasses("secondary", "tool")}`}
                  >
                    <MusicServiceLogo service={service} />
                    {SERVICE_NAME[service]}
                  </a>
                )
            )}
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

      {!song && (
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
            placeholder="Spotify or Apple Music link"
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
      )}
      {note && (
        <p role="status" className="type-ui-small text-ink-muted">
          {note}
        </p>
      )}
    </div>
  );
}
