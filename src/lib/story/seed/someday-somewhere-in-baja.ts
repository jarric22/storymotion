import type { Beat, Media, Scene, SceneSettings, Story } from "../types";

/**
 * Someday, Somewhere in Baja, by Jarric Ramos: a Scroll story, generated
 * from the docx ("someday-somewhere-in-baja.docx"). The essay's text is
 * verbatim; each photo is paired with the passage it illustrates, and photo
 * captions from the essay are kept as captions. Section titles are heading
 * beats. The "Spotify:" line became the soundtrack.
 *
 * Photos are full-resolution originals (resized to 2400px) in the
 * storymotion-dev Supabase `media` bucket under seed/someday-somewhere-in-baja/.
 */

const ID = "someday-somewhere-in-baja";
const MEDIA_DIR = `seed/${ID}`;

interface SceneSpec {
  file: string;
  width: number;
  height: number;
  alt: string;
  focal: { x: number; y: number };
  caption?: string;
  beats: { text: string; heading?: boolean }[];
  settings?: SceneSettings;
}

const scenes: SceneSpec[] = [
  {
    file: "01.jpg",
    width: 2400,
    height: 1600,
    alt: "A red truck parked on a clifftop above a long Baja coastline, waves breaking below the mountains.",
    focal: { x: 0.3, y: 0.55 },
    beats: [
      {
        text: "For a quarter century now, I’ve traveled to the Baja Peninsula to surf. Perhaps that's a badge of honor, or perhaps I’m just getting old.",
      },
      {
        text: "It all started in the early 00’s, trips with my Dad and his crew of surfers that worked with him in the meat department. I remember driving in my Dad’s Ford Expedition, Frazzo flipping through his booklet of CDs, Joel navigating and talking his way past security guards onto private land. One vivid memory: Frazzo introduced us to Modest Mouse, their 1996 album This is a Long Drive for Someone with Nothing to Think About, the first track Dramamine played as I stared out the window and soaked in the foreign landscapes like a road trip montage.",
      },
      {
        text: "My brother and I were barely teenagers, learning the lay of the land just south of the border. Over time, we came to know all the best surf spots and taco shops from Tijuana to Ensenada, geography passed down by older generations of surfers.",
      },
      {
        text: "As we grew older, we gained the confidence to start driving down to Baja on our own, and with friends. We’d score uncrowded waves, eat cheap tacos, and demolish cases of Dos Equis on the balcony of La Fonda Hotel as sub-21 year olds. Jordan and I have continued the tradition into our late thirties, planning strike missions when the waves were good, drinking way less beers these days (except for that one time).",
      },
    ],
  },
  {
    file: "02.jpg",
    width: 2400,
    height: 1599,
    alt: "Ashley, wrapped in a striped blanket, looks out at a lighthouse and the open sea.",
    focal: { x: 0.3, y: 0.7 },
    caption: "Punta San Jose, Sept 2016",
    beats: [
      {
        text: "When Ashley and I started dating, Baja became our place too. I asked her to officially be my girlfriend on a trip to Rosarito in September of 2015. We dated long distance from 2015-2017 and probably spent more time together in Baja than any other location, coming back multiple times per year and sometimes for a week at a time.",
      },
      {
        text: "Coming to Baja with Ashley really opened me up to explorations beyond surfing. Wine country, farm to table dining, cooking classes, street carts with sea urchin tostadas; the trips have become culinary adventures as much as surfing adventures. I fell in love with a different side of Baja, as we fell in love with each other.",
      },
    ],
  },
  {
    file: "03.jpg",
    width: 2400,
    height: 1598,
    alt: "A surfer tucked into a clean, curling wave.",
    focal: { x: 0.56, y: 0.45 },
    caption: "Zippers, Sep 2019",
    beats: [
      {
        text: "While surfing is my default lens for how I view Baja, food is a new and interesting angle. What follows is not a definitive guide to eating in Baja. Rather, it’s a totally incomplete and deeply personal list of places and experiences in Baja that have mattered the most to me; places that have now become just as much a part of my Baja story as the memorable waves I’ve scored over the years.",
      },
    ],
  },
  {
    file: "04.jpg",
    width: 1800,
    height: 2400,
    alt: "Jarric and his daughter sit on stools at the Taco Surf counter.",
    focal: { x: 0.3, y: 0.65 },
    beats: [
      { text: "Taco Surf, K-38, South of Rosarito", heading: true },
      {
        text: "This iconic taco stand sits right above the famous K-38 surf break, and right below the unmissable giant Jesus statue that towers above. I remember coming to this taco stand on the very first ever Baja trip with my Dad. Carne asada and al pastor tacos con todo, devouring taco after taco while still dripping from the morning surf session; nothing better.",
      },
      {
        text: "There are now 3 generations of Ramos that have eaten at this taco stand. We took the kids here on our way to Jordan’s wedding in 2023 and the place is the exact same as it was in the early 2000’s. The familiar way they chop the carne on the wood block, pinch the onions and cilantro, sling the salsa and guac into the tacos; the lack of change is the key to its charm and why I get excited to bring my kids here.",
      },
      {
        text: "I’ll always remember the first time I took Presley here, there was a little girl the same age as Presley and they ran around the lot, playing and giggling despite speaking different languages. I can’t wait to come back now that Riv is old enough to sit up there on the stools with us; photo required to add to the evolving collection.",
      },
    ],
  },
  {
    file: "05.jpg",
    width: 2400,
    height: 1920,
    alt: "Jarric in sunglasses sips white wine under a hay-bale ramada at Deckmans.",
    focal: { x: 0.5, y: 0.4 },
    beats: [
      { text: "Valle de Guadalupe, north of Ensenada", heading: true },
      {
        text: "The Valle has been producing wine for over 100 years. In the past decade or so, it has exploded into a globally recognized food and wine scene that brings in more and more tourists every year. Here you’ll drive down bumpy dirt roads to arrive at rustic wineries and Michelin Star restaurants (5 now!) that make you wonder if this is what the Napa Valley felt like decades ago.",
      },
      {
        text: "Ashley and I first visited in 2016, with a fraction of the amount of restaurants that exist today. We were the only patrons at Deckmans (pictured below), enjoying wine and food amongst their outdoor kitchen, surrounded by haystacks and views of the valley. Amazed with how cool yet undiscovered everything was, we immediately fell in love with the area. We’ve returned year after year, most recently for Jordan & Maddie’s wedding at Trevista Vineyards in 2023.",
      },
    ],
  },
  {
    file: "06.jpg",
    width: 2400,
    height: 1600,
    alt: "Ashley in a black hat at a table under the trees, vineyard rows behind her.",
    focal: { x: 0.55, y: 0.4 },
    caption: "Our first taste of the Valle. May 2016",
    beats: [
      {
        text: "What started as a sneaky sell to get Ashley to come to Baja on a surf trip has actually become a reason to come to Baja regardless if surfing is involved or not. In 2027, the Valle will be the location for the Ramos-planned annual Commune Trip.",
      },
    ],
  },
  {
    file: "07.jpg",
    width: 2400,
    height: 1920,
    alt: "Jarric in a green apron chops herbs at a cooking class.",
    focal: { x: 0.55, y: 0.45 },
    caption: "Los Tamarindos, July 2016",
    beats: [
      { text: "Farm to Table, San Jose del Cabo", heading: true },
      {
        text: "In July of 2016, Ashley and I discovered 3 restaurants with sustainable farms in the foothills just outside San Jose del Cabo. After spending every previous trip going to the same restaurants and nightclubs in downtown Cabo San Lucas, it was super refreshing to explore a new area of Los Cabos.",
      },
      {
        text: "At Los Tamarindos we did a farm tour and cooking class. We enjoyed mango margaritas from mango trees on the farm. We chopped veggies and cooked Mexican rice in the kitchen. Then we enjoyed a farm to table dinner, the entire property all to ourselves. There is something about walking the land, seeing where the food grows, and participating in the preparation process that takes the culinary experience to the next level.",
      },
    ],
  },
  {
    file: "08.jpg",
    // Landscape that crops badly on a phone: show it fitted.
    settings: { scroll: { phoneImage: "fit" } },
    width: 2400,
    height: 1675,
    alt: "Side by side: walking the palm-lined path at Acre, years apart.",
    focal: { x: 0.5, y: 0.5 },
    beats: [
      {
        text: "We found Acre at the end of questionable dirt roads that didn’t exist on Google Maps. When we arrived, we walked through a palm grove and agave garden that revealed a stunning restaurant nestled in an oasis. The contrast of concrete and cactus wasn’t just for show, the cocktails and farm-to-table concoctions lived up to the vibe. It’s crazy to see the development and success of Acre over the many years, evolving into a full eco resort with treehouse bungalows, an animal farm, and a Michelin Green Star.",
      },
    ],
  },
  {
    file: "09.jpg",
    // Landscape that crops badly on a phone: show it fitted.
    settings: { scroll: { phoneImage: "fit" } },
    width: 2400,
    height: 1875,
    alt: "A big group of friends and kids gathered under lanterns at Flora Farms.",
    focal: { x: 0.5, y: 0.5 },
    beats: [
      {
        text: "And finally there’s Flora Farms. On our first visit in 2016, we drank craft cocktails while walking the property at sunset, we ate farm picked vegetables under string lights while listening to the live band; it was perfect. We ate there at least once a year for the next 3 years, until 2019 when at the end of another perfect dinner, on Ashley’s birthday, I asked her to marry me.",
      },
      {
        text: "In 2022 we returned to Flora Farms for the first time since our engagement, with a bunch of friends and a handful of kids. Is there anything better than a crowded table at your favorite restaurant in the world?",
      },
    ],
  },
  {
    file: "10.jpg",
    width: 2400,
    height: 1800,
    alt: "A dried fish lying among the rocks of the desert shore.",
    focal: { x: 0.55, y: 0.55 },
    caption: "Off the beaten path, where the desert meets the sea.",
    beats: [
      { text: "Catch of the Day, San Juanico", heading: true },
      {
        text: "After 25 years of traveling to Baja, frequenting the well-worn paths of Baja Norte (Rosarito/Ensenada) and Baja Sur (Los Cabos), this year I had the opportunity to visit the no man’s land area of the peninsula for the first time. One random morning on Bayshore, I bumped into my buddy Casey, and less than 24 hours later I had flights confirmed to join him for his 40th birthday in remote Baja.",
      },
      {
        text: "San Juanico is a small fishing village on the Pacific side near the middle of the Baja Peninsula. It’s home to a collection of right-hand point breaks better known to surfers as Scorpion Bay. Casey had been here once before, driving the 15 hour drive down from the border, an adventure reserved for the most core of core lords.",
      },
    ],
  },
  {
    file: "11.jpg",
    width: 2400,
    height: 1599,
    alt: "Casey casts a line from the rocks into the surf.",
    focal: { x: 0.33, y: 0.6 },
    caption: "Surf fishing in Scorpion Bay.",
    beats: [
      {
        text: "In contrast, our trip logistics were so easy it felt like cheating. We flew into Loreto and drove on paved roads from the Sea of Cortez down and across the peninsula and up the pacific side until arriving in San Juanico 3 hours later. We arrived to a stunning sunset and enjoyed views of the bay before checking into the Scorpion Bay Hotel. We ate dinner and drank Pacificos at the hotel restaurant, reminiscing about the old Little League days where Casey and I first met many years ago.",
      },
      {
        text: "The next morning we drove up the point checking the surf until we found a wave that looked enticing. My brand new 7’0 Morning of the Earth twinfin was my craft of choice for the whole trip, extracting max fun from these chest-high peelers and proving every penny of the $1100 I paid for it was worth it.",
      },
      {
        text: "We surfed a few hours in the morning, and then again for a few hours in the evening. There were no other surfers, and we would continue to surf alone and unbothered for the next 2 days until the weekend brought in more company. Casey ended his evening session a bit early so he could cast a few lines from the rocks on shore. I got a few more waves, and by the time I got to land Casey had reeled in dinner in the form of a good size corvina.",
      },
    ],
  },
  {
    file: "12.jpg",
    // Landscape that crops badly on a phone: show it fitted.
    settings: { scroll: { phoneImage: "fit" } },
    width: 2400,
    height: 1599,
    alt: "Casey walks up the rocky shore holding the corvina he just caught.",
    focal: { x: 0.55, y: 0.5 },
    caption: "Ocean to table in under an hour.",
    beats: [
      {
        text: "We threw the fish in the trunk of the van next to the surfboards and brought it back to the hotel to prepare. They made us an incredible soupy ceviche for the first course, and grilled corvina for the main; heavy on the garlic, absolutely delicious, and extra special knowing that Scorpion Bay provided us both surf and sustenance.",
      },
      {
        text: "The next day we ran it back. We surfed all morning and evening; fun waves, warm water, no one around but the flocks of pelicans flying above. Casey did more surf fishing and bagged us another corvina for the second night in a row. This time we had fried fish tacos, because when in Baja.",
      },
      {
        text: "I didn’t know it at the time, but this is exactly why you come to San Juanico. It’s not just a surf trip, but a return to a simpler life. It’s the parable of the Mexican fisherman in real life; tangible, obvious, and convincing.",
      },
    ],
  },
  {
    file: "13.jpg",
    width: 2400,
    height: 1600,
    alt: "A family walks hand in hand along the water's edge.",
    focal: { x: 0.5, y: 0.55 },
    beats: [
      { text: "Epilogue", heading: true },
      {
        text: "What I’ve really learned from 25 years of coming to Baja, which became apparent in San Juanico, is that it’s not about the perfect wave or the perfect meal, but rather a connection that you feel with a place and the people you share it with. It was never just a destination, just passing through; it was always a long-term relationship, with both place and people, that deepens with every new memory engrained into the geography.",
      },
      {
        text: "Baja is one of those rare places where I always feel close to the source. When we sit amongst the vines that grow the wine we’re drinking… When we walk the farm and see where the food comes from that we’re eating… When we spend all day in the surf and catch our own dinner… This is a real, direct connection to a place.",
      },
      {
        text: "From childhood into parenthood, Baja is a place I’ll keep coming back to. It’s a place that holds so many memories, yet still presents so much untapped land and ocean to explore. Maybe the best memories are still ahead of me: showing the kids all the places here I love, telling them the old stories and making new ones.",
      },
      { text: "I might even get married here… someday, somewhere in Baja." },
    ],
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
  ...(s.caption ? { caption: s.caption } : {}),
}));

const storyScenes: Scene[] = scenes.map((s, i) => {
  const sceneId = `${ID}-sc${pad(i + 1)}`;
  const beats: Beat[] = s.beats.map((b, j) => ({
    id: `${sceneId}-bt${pad(j + 1)}`,
    text: b.text,
    settings: b.heading ? { style: "heading" } : {},
  }));
  return {
    id: sceneId,
    mediaId: media[i].id,
    settings: s.settings ?? {},
    beats,
  };
});

export const somedaySomewhereInBaja: Story = {
  id: ID,
  authorId: null,
  title: "Someday, Somewhere in Baja",
  byline: "Jarric Ramos",
  slug: ID,
  status: "draft",
  mode: "scroll",
  coverMediaId: media[0].id,
  publishedAt: null,
  settings: {
    pace: "fade",
    beatFont: "plex-sans",
    // From the essay's own Spotify link. Resolved with `npm run song:resolve`.
    scoring: {
      kind: "song",
      title: "Dramamine",
      artist: "Modest Mouse",
      spotifyUrl: "https://open.spotify.com/track/5vtRk4rYxiy4cj95cmJ5Ma",
      appleMusicUrl:
        "https://music.apple.com/us/album/dramamine/6827359923?i=6827359924",
      artworkPath: `${MEDIA_DIR}/soundtrack.jpg`,
    },
    textPosition: { phone: "bottom", desktop: "right" },
    textAlign: "left",
  },
  scenes: storyScenes,
  media,
};
