import Image from "next/image";
import { Button, buttonClasses } from "@/components/ui/Button";
import { SERVICE_NAME, type MusicService } from "@/lib/music/links";
import { mediaUrl } from "@/lib/story/media";
import { MOTION } from "@/lib/story/motion";
import type { Scoring } from "@/lib/story/types";

export type Song = Extract<Scoring, { kind: "song" }>;

const LINK =
  "type-ui-small text-ink-muted underline underline-offset-4 hover:text-ink";

/**
 * The services this song can open. Spotify first unless the reader last used
 * Apple Music; both look the same, so neither is pushed.
 */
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

interface SoundtrackCardProps {
  song: Song;
  visible: boolean;
  /** The reader has put the song on: offer Begin. */
  ready: boolean;
  preferred: MusicService | null;
  onPutItOn: (service: MusicService) => void;
  /** Back to the Spotify / Apple Music choice. */
  onChangeApp: () => void;
  onBegin: () => void;
}

/**
 * The soundtrack page between the cover and the story, for song-scored
 * stories (PRD → The soundtrack card). "Put it on" opens the song in the
 * reader's own Spotify or Apple Music; Storymotion never plays it. Once
 * they've put it on, the page offers Begin. Or they skip the soundtrack.
 */
export function SoundtrackCard({
  song,
  visible,
  ready,
  preferred,
  onPutItOn,
  onChangeApp,
  onBegin,
}: SoundtrackCardProps) {
  const services = servicesFor(song, preferred);
  const chosen = services.find((s) => s.service === preferred) ?? services[0];

  return (
    <div
      aria-hidden={!visible}
      className={`absolute inset-0 z-10 flex items-center justify-center px-6 pt-[calc(env(safe-area-inset-top)+2rem)] pb-[calc(env(safe-area-inset-bottom)+2rem)] ${visible ? "" : "pointer-events-none"}`}
      style={{
        opacity: visible ? 1 : 0,
        transition: `opacity ${MOTION.beatInMs}ms ${MOTION.ease.inOut}`,
      }}
    >
      {/* Deeper than the reading scrim, so the card reads as a page. */}
      <div aria-hidden className="absolute inset-0 bg-scrim opacity-50" />

      <div className="relative flex w-full max-w-sm flex-col items-center text-center text-shadow-beat">
        {song.artworkPath && (
          <Image
            src={mediaUrl(song.artworkPath)}
            alt=""
            width={160}
            height={160}
            sizes="160px"
            className="size-40 rounded-sm shadow-float"
          />
        )}
        <p className="mt-6 type-label text-ink-soft">Soundtrack</p>
        <h2 className="mt-2 type-ui-heading text-ink">{song.title}</h2>
        <p className="mt-1 type-ui-body text-ink-soft">{song.artist}</p>

        {ready ? (
          <>
            <Button
              size="page"
              className="mt-8 w-full"
              onClick={onBegin}
              tabIndex={visible ? 0 : -1}
            >
              Begin
            </Button>
            <div className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-2">
              {chosen && (
                <a
                  href={chosen.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={LINK}
                  tabIndex={visible ? 0 : -1}
                  onClick={() => onPutItOn(chosen.service)}
                >
                  Open {SERVICE_NAME[chosen.service]} again
                </a>
              )}
              <button
                type="button"
                className={LINK}
                tabIndex={visible ? 0 : -1}
                onClick={onChangeApp}
              >
                Choose a different app
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="mt-8 type-ui-small text-ink-soft">
              Put it on, then come back to begin.
            </p>
            <div className="mt-3 flex w-full gap-2">
              {services.map(({ service, url }) => (
                <a
                  key={service}
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex-1 ${buttonClasses("secondary", "page")}`}
                  tabIndex={visible ? 0 : -1}
                  onClick={() => onPutItOn(service)}
                >
                  {SERVICE_NAME[service]}
                </a>
              ))}
            </div>
            <button
              type="button"
              className={`mt-5 ${LINK}`}
              tabIndex={visible ? 0 : -1}
              onClick={onBegin}
            >
              Skip soundtrack
            </button>
          </>
        )}
      </div>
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
