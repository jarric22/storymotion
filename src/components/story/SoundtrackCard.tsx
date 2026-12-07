import Image from "next/image";
import { Button, buttonClasses } from "@/components/ui/Button";
import {
  SERVICE_NAME,
  youtubeSearchUrl,
  type MusicService,
} from "@/lib/music/links";
import { mediaUrl } from "@/lib/story/media";
import type { Scoring } from "@/lib/story/types";

export type Song = Extract<Scoring, { kind: "song" }>;

const LINK =
  "type-ui-small text-ink-muted underline underline-offset-4 hover:text-ink";

/** Which services this song can open, the reader's preferred one first. */
function servicesFor(song: Song, preferred: MusicService | null) {
  const urls: Partial<Record<MusicService, string>> = {
    spotify: song.spotifyUrl,
    apple: song.appleMusicUrl,
  };
  const order: MusicService[] =
    preferred === "apple" ? ["apple", "spotify"] : ["spotify", "apple"];
  return order.flatMap((service) =>
    urls[service] ? [{ service, url: urls[service] }] : []
  );
}

function SongInfo({ song }: { song: Song }) {
  return (
    <div className="flex items-center gap-3">
      {song.artworkPath && (
        <Image
          src={mediaUrl(song.artworkPath)}
          alt=""
          width={56}
          height={56}
          sizes="56px"
          className="size-14 shrink-0 rounded-sm"
        />
      )}
      <div className="min-w-0 text-left">
        <p className="type-label text-ink-soft">Soundtrack</p>
        <p className="truncate type-ui-body text-ink">{song.title}</p>
        <p className="truncate type-ui-small text-ink-soft">{song.artist}</p>
      </div>
    </div>
  );
}

interface SoundtrackCardProps {
  song: Song;
  /** The reader came back from their music app: offer Begin. */
  ready: boolean;
  preferred: MusicService | null;
  onPutItOn: (service: MusicService) => void;
  onBegin: () => void;
}

/**
 * The soundtrack on a song-scored cover (PRD → The soundtrack card). "Put it
 * on" opens the song in the reader's own Spotify or Apple Music; Storymotion
 * never plays it. Coming back, the reader gets Begin. Fallbacks: read in
 * silence, or find the song on YouTube.
 */
export function SoundtrackCard({
  song,
  ready,
  preferred,
  onPutItOn,
  onBegin,
}: SoundtrackCardProps) {
  const services = servicesFor(song, preferred);
  const chosen = services.find((s) => s.service === preferred) ?? services[0];

  return (
    <div className="mt-8 flex flex-col items-start gap-4">
      <SongInfo song={song} />

      {ready ? (
        <>
          <Button size="page" onClick={onBegin}>
            Begin
          </Button>
          {chosen && (
            <a
              href={chosen.url}
              target="_blank"
              rel="noopener noreferrer"
              className={LINK}
              onClick={() => onPutItOn(chosen.service)}
            >
              Open {SERVICE_NAME[chosen.service]} again
            </a>
          )}
        </>
      ) : (
        <>
          <p className="type-ui-small text-ink-soft">
            Put it on, then come back to begin.
          </p>
          <div className="flex flex-wrap gap-2">
            {services.map(({ service, url }, i) => (
              <a
                key={service}
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className={buttonClasses(i === 0 ? "primary" : "secondary")}
                onClick={() => onPutItOn(service)}
              >
                {SERVICE_NAME[service]}
              </a>
            ))}
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2">
            <button type="button" className={LINK} onClick={onBegin}>
              Read in silence
            </button>
            <a
              href={youtubeSearchUrl(song.title, song.artist)}
              target="_blank"
              rel="noopener noreferrer"
              className={LINK}
            >
              Open in YouTube
            </a>
          </div>
        </>
      )}
    </div>
  );
}

/** The soundtrack credit on the end card. */
export function SoundtrackCredit({ song }: { song: Song }) {
  return (
    <p className="type-ui-small text-ink-soft">
      <span aria-hidden>♪ </span>
      {song.title} · {song.artist}
    </p>
  );
}
