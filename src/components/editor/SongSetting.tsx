"use client";

import Image from "next/image";
import { useState } from "react";
import { appleMusicChoices, findSong } from "@/app/edit/[storyId]/actions";
import { Button, buttonClasses } from "@/components/ui/Button";
import { MusicServiceLogo } from "@/components/ui/MusicServiceLogo";
import {
  appleMusicSearchUrl,
  isSearchLink,
  SERVICE_NAME,
  splitSpotifyTitle,
} from "@/lib/music/links";
import type { AppleChoice } from "@/lib/music/resolve";
import { mediaUrl } from "@/lib/story/media";
import type { Song } from "@/lib/story/types";
import { inputClasses } from "./field";

const NOT_FOUND: Record<string, string> = {
  "not-a-link": "That isn't a Spotify or Apple Music song link.",
  "signed-out": "You're signed out. Sign in again to find a song.",
  "not-found": "Couldn't look that up for this story.",
};

const LINK =
  "cursor-pointer self-center type-ui-small text-ink-muted underline underline-offset-4 hover:text-ink disabled:cursor-default disabled:opacity-50";

/**
 * What Find song said beyond the song itself, kept by the editor so it
 * survives the new page's sheet taking over from the new-song sheet.
 */
export interface SongFound {
  note?: string;
  missing: string[];
  /** Apple Music songs to choose from: the match wasn't sure. */
  choices?: AppleChoice[];
}

/**
 * A song page's song (PRD → The soundtrack card). A new page asks for a
 * Spotify or Apple Music link: Find song fills in the title, artist, both
 * links and cover art (copied into storage); anything not found is named,
 * with fields to fill it in. Once found, it shows as the reader will see it,
 * with its links. When the Apple Music match isn't sure, a few songs are
 * offered to pick from; Change the Apple Music song offers them again. To
 * change the song, remove the page and add another.
 */
export function SongSetting({
  storyId,
  song,
  found,
  onChange,
}: {
  storyId: string;
  song: Song | undefined;
  /** What the lookup that made this page said (just found). */
  found?: SongFound;
  onChange: (song: Song, found?: SongFound) => void;
}) {
  const [link, setLink] = useState("");
  const [finding, setFinding] = useState(false);
  const [note, setNote] = useState(found?.note);
  const [missing, setMissing] = useState<string[]>(found?.missing ?? []);
  /** The Apple Music songs on offer, while the writer picks. */
  const [choices, setChoices] = useState<AppleChoice[] | null>(
    found?.choices?.length ? found.choices : null
  );
  const [loadingChoices, setLoadingChoices] = useState(false);

  /** Offer the Apple Music songs for this title and artist again. */
  const changeApple = async () => {
    if (!song || loadingChoices) return;
    setLoadingChoices(true);
    setNote(undefined);
    const result = await appleMusicChoices(
      storyId,
      song.title,
      song.artist
    ).catch(() => null);
    setLoadingChoices(false);
    if (!result?.ok) {
      setNote(
        result?.reason === "signed-out"
          ? NOT_FOUND["signed-out"]
          : "Couldn't reach Apple Music. Try again."
      );
      return;
    }
    if (!result.choices.length) {
      // The link stays as it is: nothing better to offer.
      setNote(
        isSearchLink(song.appleMusicUrl)
          ? "Nothing by that artist on Apple Music: its button searches."
          : "No other versions on Apple Music."
      );
      return;
    }
    setChoices(result.choices);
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
    const said: SongFound = {
      missing: result.missing,
      ...(result.missing.length && {
        note: `Couldn't find ${result.missing.join(", ")}.`,
      }),
      ...(result.appleChoices && { choices: result.appleChoices }),
    };
    setMissing(said.missing);
    setNote(said.note);
    setChoices(said.choices ?? null);
    onChange(result.song, said);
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
          {choices ? (
            <fieldset className="flex w-full flex-col gap-2 text-left">
              <legend className="mb-2 type-label text-ink-muted">
                WHICH ONE ON APPLE MUSIC?
              </legend>
              {choices.map((choice) => {
                const picked = choice.url === song.appleMusicUrl;
                return (
                  <button
                    key={choice.url}
                    type="button"
                    aria-pressed={picked}
                    onClick={() => {
                      edit({ appleMusicUrl: choice.url });
                      setChoices(null);
                    }}
                    className={`flex min-h-11 cursor-pointer flex-col justify-center rounded-md border px-4 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-accent ${picked ? "border-accent" : "border-border hover:border-border-strong"}`}
                  >
                    <span className="type-ui-body text-ink">
                      {choice.title}
                    </span>
                    {(choice.album || choice.year) && (
                      <span className="type-ui-small text-ink-muted">
                        {[choice.album, choice.year]
                          .filter(Boolean)
                          .join(" · ")}
                      </span>
                    )}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => {
                  edit({
                    appleMusicUrl: appleMusicSearchUrl(
                      splitSpotifyTitle(song.title).base,
                      song.artist
                    ),
                  });
                  setChoices(null);
                }}
                className={LINK}
              >
                None of these: search for it
              </button>
            </fieldset>
          ) : (
            // Only for a song found from Spotify (its own track link): one
            // brought from Apple Music is the writer's exact choice there.
            song.title &&
            song.artist &&
            song.spotifyUrl &&
            !isSearchLink(song.spotifyUrl) && (
              <button
                type="button"
                onClick={() => void changeApple()}
                disabled={loadingChoices}
                className={LINK}
              >
                {loadingChoices
                  ? "Finding…"
                  : isSearchLink(song.appleMusicUrl) || !song.appleMusicUrl
                    ? "Find it on Apple Music"
                    : "Change the Apple Music song"}
              </button>
            )
          )}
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
