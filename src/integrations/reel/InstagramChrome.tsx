import { useId } from "react";
import { REEL, REEL_CROP } from "./geometry";

/**
 * Instagram's own controls, drawn over the preview only (never into the
 * video), so the writer sees what will sit over their story and why the
 * text keeps where it does. Drawn on the 390 × 693 screen the story is
 * laid out on, so each sits where the margins (`FORMATS`) expect it.
 * Reel's are drawn on the phone's screen, which shows the video less
 * `REEL_CROP` each side (the preview crops it the same way).
 */

const W = REEL.width;
const H = Math.round(REEL.height);
/** The width of the Reel's screen: the video less Instagram's crop. */
export const REEL_SCREEN_W = W - 2 * REEL_CROP;
const STROKE = {
  fill: "none",
  stroke: "white",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};
const TEXT = {
  fill: "white",
  fontFamily: "-apple-system, system-ui, sans-serif",
};

/** 24 × 24 icons, outlined like Instagram's. */
function Heart() {
  return (
    <path
      {...STROKE}
      d="M12 20.5s-7.6-4.6-9.4-9.4C1.4 7.9 3.6 4.5 7 4.5c2.2 0 3.7 1.3 5 3.1 1.3-1.8 2.8-3.1 5-3.1 3.4 0 5.6 3.4 4.4 6.6-1.8 4.8-9.4 9.4-9.4 9.4z"
    />
  );
}
function Comment() {
  return (
    <path
      {...STROKE}
      d="M20.6 16.2A9 9 0 1 0 17 20l4 1-0.4-4.8z"
      transform="translate(0 -0.5)"
    />
  );
}
function Send() {
  return <path {...STROKE} d="M21.5 3 10 13.5M21.5 3 15 21l-5-7.5L2.5 9z" />;
}
function Repost() {
  return (
    <path
      {...STROKE}
      d="M17 3l3.5 3.5L17 10M3.5 12V9.5a3 3 0 0 1 3-3h14M7 21l-3.5-3.5L7 14M20.5 12v2.5a3 3 0 0 1-3 3h-14"
    />
  );
}
function Camera() {
  return (
    <g {...STROKE}>
      <rect x="2.5" y="6" width="19" height="14" rx="3.5" />
      <circle cx="12" cy="13" r="3.8" />
      <path d="M8.5 6l1.4-2.5h4.2L15.5 6" />
    </g>
  );
}
function Dots({ vertical = false }: { vertical?: boolean }) {
  const at = [6, 12, 18];
  return (
    <g fill="white">
      {at.map((n) => (
        <circle key={n} cx={vertical ? 12 : n} cy={vertical ? n : 12} r="1.6" />
      ))}
    </g>
  );
}
function Close() {
  return <path {...STROKE} d="M6 6l12 12M18 6 6 18" />;
}

function Icon({
  x,
  y,
  size = 26,
  children,
}: {
  x: number;
  y: number;
  size?: number;
  children: React.ReactNode;
}) {
  const s = size / 24;
  return (
    <g transform={`translate(${x - size / 2} ${y - size / 2}) scale(${s})`}>
      {children}
    </g>
  );
}

function Avatar({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill="rgba(255,255,255,0.28)" />
      <circle
        cx={x}
        cy={y}
        r={r}
        fill="none"
        stroke="white"
        strokeWidth="1.5"
      />
    </g>
  );
}

function StoryTop() {
  const bars = 3;
  const gap = 4;
  const left = 8;
  const width = (W - left * 2 - gap * (bars - 1)) / bars;
  return (
    <g>
      {Array.from({ length: bars }, (_, i) => (
        <rect
          key={i}
          x={left + i * (width + gap)}
          y={10}
          width={width}
          height={2.5}
          rx={1.25}
          fill={i === 0 ? "white" : "rgba(255,255,255,0.4)"}
        />
      ))}
      <Avatar x={30} y={40} r={16} />
      <text x={56} y={45} fontSize={14} fontWeight={600} {...TEXT}>
        yourname
        <tspan fontWeight={400} fill="rgba(255,255,255,0.75)">
          {"  "}2h
        </tspan>
      </text>
      <Icon x={334} y={40}>
        <Dots />
      </Icon>
      <Icon x={366} y={40}>
        <Close />
      </Icon>
    </g>
  );
}

function ReelOverlay() {
  const x = REEL_SCREEN_W - 30;
  const column: { y: number; icon: React.ReactNode; count?: string }[] = [
    { y: 404, icon: <Heart />, count: "1,204" },
    { y: 462, icon: <Comment />, count: "48" },
    { y: 520, icon: <Repost />, count: "12" },
    { y: 578, icon: <Send />, count: "30" },
    { y: 630, icon: <Dots vertical /> },
  ];
  return (
    <g>
      {/* The Reels header: Reels, then Friends, as big as Instagram's. */}
      <text x={16} y={52} fontSize={26} fontWeight={700} {...TEXT}>
        Reels
        <tspan dx={14} fontWeight={600} fill="rgba(255,255,255,0.6)">
          Friends
        </tspan>
      </text>
      <Icon x={REEL_SCREEN_W - 26} y={44}>
        <Camera />
      </Icon>

      {/* Like, comment, repost, share, more: up the right. */}
      {column.map((c) => (
        <g key={c.y}>
          <Icon x={x} y={c.y}>
            {c.icon}
          </Icon>
          {c.count && (
            <text
              x={x}
              y={c.y + 28}
              fontSize={12}
              fontWeight={600}
              textAnchor="middle"
              {...TEXT}
            >
              {c.count}
            </text>
          )}
        </g>
      ))}
      <rect
        x={x - 13}
        y={658}
        width={26}
        height={26}
        rx={6}
        fill="rgba(255,255,255,0.28)"
        stroke="white"
        strokeWidth="1.5"
      />

      {/* The account, the caption, the song: along the bottom. */}
      <Avatar x={30} y={614} r={14} />
      <text x={52} y={619} fontSize={14} fontWeight={600} {...TEXT}>
        yourname
      </text>
      <rect
        x={128}
        y={603}
        width={60}
        height={24}
        rx={7}
        fill="none"
        stroke="rgba(255,255,255,0.8)"
        strokeWidth="1.2"
      />
      <text
        x={158}
        y={619}
        fontSize={13}
        fontWeight={600}
        textAnchor="middle"
        {...TEXT}
      >
        Follow
      </text>
      <text x={16} y={650} fontSize={14} {...TEXT}>
        Your caption goes here… <tspan fill="rgba(255,255,255,0.7)">more</tspan>
      </text>
      <text
        x={16}
        y={676}
        fontSize={12.5}
        {...TEXT}
        fill="rgba(255,255,255,0.9)"
      >
        ♫ yourname · Original audio
      </text>
    </g>
  );
}

/** Over the preview: Story's header, or Reel's header, buttons and
 * caption. */
export function InstagramChrome({ format }: { format: "story" | "reel" }) {
  const shadow = useId();
  return (
    <svg
      aria-hidden
      viewBox={`0 0 ${format === "reel" ? REEL_SCREEN_W : W} ${H}`}
      className="pointer-events-none absolute inset-0 size-full"
    >
      <defs>
        <filter id={shadow} x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow
            dx="0"
            dy="0.5"
            stdDeviation="1.5"
            floodColor="black"
            floodOpacity="0.5"
          />
        </filter>
      </defs>
      <g filter={`url(#${shadow})`}>
        {format === "story" ? <StoryTop /> : <ReelOverlay />}
      </g>
    </svg>
  );
}

/** Under the Story preview: the reply bar, which on most phones sits
 * below the video rather than over it. */
export function StoryReplyBar() {
  return (
    <svg aria-hidden viewBox={`0 0 ${W} 60`} className="mt-1 block w-full">
      <rect
        x={12}
        y={10}
        width={262}
        height={40}
        rx={20}
        fill="none"
        stroke="rgba(255,255,255,0.45)"
        strokeWidth="1.2"
      />
      <text x={30} y={35} fontSize={14} {...TEXT} fill="rgba(255,255,255,0.75)">
        Send message
      </text>
      <Icon x={308} y={30}>
        <Heart />
      </Icon>
      <Icon x={354} y={30}>
        <Send />
      </Icon>
    </svg>
  );
}
