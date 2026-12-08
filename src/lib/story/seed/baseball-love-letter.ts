import type { Beat, Media, Scene, SceneSettings, Story } from "../types";

/**
 * Baseball Love Letter, by Jarric Ramos, hand-written from the docx draft
 * ("Baseball Love Letter 2"). Each photo starts a scene and the paragraphs
 * after it are that scene's beats, the same rule the importer will use.
 *
 * Photos live in the storymotion-dev Supabase `media` bucket under
 * seed/baseball-love-letter/ (not in git: the repo is public).
 */

const ID = "baseball-love-letter";
const MEDIA_DIR = `seed/${ID}`;

interface SceneSpec {
  /** File in MEDIA_DIR. */
  file: string;
  width: number;
  height: number;
  alt: string;
  focal: { x: number; y: number };
  beats: string[];
  settings?: SceneSettings;
}

const scenes: SceneSpec[] = [
  {
    file: "01.jpg",
    width: 2048,
    height: 1463,
    alt: "A grown-up and a kid-size blue Dodgers jersey, both Betts 50, laid side by side.",
    focal: { x: 0.55, y: 0.45 },
    beats: [
      "Back to back.",
      "The Dodgers won the World Series again and I’m feeling so romantic about baseball. A Fall Classic for the ages, arguably the best of all-time.",
      '"No way! Miguel Rojas!"',
      "Number 11 on 11/1 at 11:11pm. The Dodgers went on to win in the 11th. Call it a miracle. Call it destiny.",
    ],
  },
  {
    file: "02.jpg",
    width: 1958,
    height: 1374,
    alt: "A man in a Dodgers jersey and cap holds his head in both hands, overcome.",
    focal: { x: 0.45, y: 0.4 },
    beats: [
      "When it ended I found myself curled up in a ball on the living room floor of my best friend's house, sobbing.",
      "“I can’t believe we won. I just can’t believe we won.”",
    ],
  },
  {
    file: "03.jpg",
    width: 2000,
    height: 1500,
    alt: "A father and son in matching Dodgers jerseys trick-or-treating on a sunny sidewalk with a girl in purple braids.",
    focal: { x: 0.55, y: 0.6 },
    beats: [
      "The night before was Halloween, Riv and I dressed up as Benny the Jet.",
    ],
    // A step back in time, to the night before.
    settings: { transition: "dip-to-black" },
  },
  {
    file: "04.jpg",
    width: 1962,
    height: 1100,
    alt: "A toddler swings a bat in a sunlit living room while his dad kneels by the window, ready to pitch.",
    focal: { x: 0.35, y: 0.5 },
    beats: [
      "“I want to be like Benny,” he proclaims every day since I introduced him to The Sandlot.",
      "It's beautiful how obsessed a 3 year old can be over a film from the early nineties about kids in the early sixties. We watch it every single day, he recites all the lines, trash talk included.",
      "Because of The Sandlot, playing baseball became an everyday activity. It started as batting practice in the living room, balls ricocheting off the windows and the walls.",
    ],
  },
  {
    file: "05.jpg",
    width: 2000,
    height: 1428,
    alt: "A small boy in a Dodgers jacket stands at home plate on an empty Long Beach field, long shadows across the dirt.",
    focal: { x: 0.65, y: 0.6 },
    beats: [
      "We quickly outgrew the living room and ventured to find a sandlot we could call our own. We found ourselves at all the fields that I used to play at as a kid.",
      "Returning to the Little League field decades later with my son gives me chills. It brings back memories. Weirdly enough, most of my memories don’t involve organized baseball games.",
      "It’s all the other stuff.",
      "The sandlot stuff.",
      "Me, Jordan and Dad out there on a random Tuesday, hitting BP, shagging buckets of balls until the sun goes down. Doing exactly what we’re doing now.",
    ],
  },
  {
    file: "06.jpg",
    width: 2000,
    height: 1429,
    alt: "A father kneels beside his son, both in Dodgers blue, under the big LA logo on a brick wall.",
    focal: { x: 0.5, y: 0.45 },
    beats: [
      "Baseball is just a game. It doesn’t mean anything, and simultaneously means everything.",
      "It's a young boy's first obsession.",
    ],
  },
  {
    file: "07.jpg",
    width: 2000,
    height: 1734,
    alt: "A worn newspaper clipping: Wilson's Jarric Ramos slides home to score at Dodger Stadium.",
    focal: { x: 0.5, y: 0.55 },
    beats: ["It's the glory days."],
  },
  {
    file: "08.jpg",
    width: 1500,
    height: 2000,
    alt: "A boy in a Betts 50 jersey leans on the upper-deck railing, looking out over a packed Dodger Stadium.",
    focal: { x: 0.6, y: 0.55 },
    beats: ["It's the best way to spend a perfect October evening."],
  },
  {
    file: "09.jpg",
    width: 1500,
    height: 2000,
    alt: "A Polaroid of five friends in Dodgers shirts and caps squeezed together on a couch.",
    focal: { x: 0.5, y: 0.5 },
    beats: ["It's a reason to gather with friends."],
  },
  {
    file: "10.jpg",
    width: 2000,
    height: 1429,
    alt: "On a train, a woman in a Giants cap holds a toddler while a laughing boy sits beside them.",
    focal: { x: 0.55, y: 0.45 },
    beats: ["Even the Giants fans."],
  },
  {
    file: "11.jpg",
    width: 1500,
    height: 2000,
    alt: "A grinning boy in a Dodgers jersey swings a bat in front of a lit Christmas tree.",
    focal: { x: 0.55, y: 0.4 },
    beats: ["It's becoming your hero on Halloween and Christmas."],
  },
  {
    file: "12.jpg",
    width: 750,
    height: 1026,
    alt: "A toddler in a Betts 50 jersey swings at a pitch on the grass while his dad crouches behind, under a blue sky.",
    focal: { x: 0.4, y: 0.5 },
    beats: ["It’s every kid believing they could be Miggy Ro someday."],
  },
  {
    file: "13.jpg",
    width: 1920,
    height: 1080,
    alt: "Side by side: a vintage photo of a young ballplayer in a red-and-white uniform, and a toddler in flannel holding a bat the same way.",
    focal: { x: 0.5, y: 0.4 },
    beats: [
      "It's a thread that connects generations.",
      "Bob and Riv will never know each other, but they share the same name, and the same passion for the game.",
      "To quote The Sandlot.",
      '"Heroes get remembered-but legends never die."',
      'One night after a sandlot session, Riv said to me, "Daddy, I\'m a baseball player."',
      '"Yes you are, son."',
      '"I love baseball," he said.',
      '"Me too, son."',
    ],
  },
  {
    file: "14.jpg",
    width: 2000,
    height: 1429,
    alt: "A boy in a Betts 50 jersey rides on his dad's shoulders, also in Betts 50, watching the Dodgers on a bar TV.",
    focal: { x: 0.65, y: 0.35 },
    beats: [
      "Back to back.",
      "But it's not just about winning. If it was only about winning, the game is sure to break your heart.",
      "It's about falling in love with the game.",
    ],
  },
  {
    file: "15.jpg",
    width: 1920,
    height: 1080,
    alt: "A collage of three generations of family baseball photos, old and new.",
    focal: { x: 0.5, y: 0.45 },
    beats: ["How can you not be romantic about baseball?"],
  },
];

const pad = (n: number) => String(n).padStart(2, "0");

const media: Media[] = scenes.map((s, i) => ({
  id: `${ID}-media-${pad(i + 1)}`,
  kind: "image",
  storagePath: `${MEDIA_DIR}/${s.file}`,
  width: s.width,
  height: s.height,
  alt: s.alt,
  focal: s.focal,
}));

const storyScenes: Scene[] = scenes.map((s, i) => {
  const sceneId = `${ID}-sc${pad(i + 1)}`;
  const beats: Beat[] = s.beats.map((text, j) => ({
    id: `${sceneId}-bt${pad(j + 1)}`,
    text,
    settings: {},
  }));
  return {
    id: sceneId,
    mediaId: media[i].id,
    settings: s.settings ?? {},
    beats,
  };
});

export const baseballLoveLetter: Story = {
  id: ID,
  authorId: null,
  title: "Baseball Love Letter",
  byline: "Jarric Ramos",
  slug: ID,
  status: "draft",
  mode: "slide",
  coverMediaId: media[0].id,
  publishedAt: null,
  settings: {
    pace: "typer",
    beatFont: "plex-sans",
    // The Moneyball track. Resolved with `npm run song:resolve`.
    scoring: {
      kind: "song",
      title: "The Mighty Rio Grande",
      artist: "This Will Destroy You",
      spotifyUrl: "https://open.spotify.com/track/37HI0imp0t6a0MBS00lPkS",
      appleMusicUrl:
        "https://music.apple.com/us/album/the-mighty-rio-grande/266623593?i=266624571",
      artworkPath: `${MEDIA_DIR}/soundtrack.jpg`,
    },
    textPosition: { phone: "bottom", desktop: "left" },
    textAlign: "left",
  },
  scenes: storyScenes,
  media,
};
