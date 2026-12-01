/** Diary persistence. The winter 2026 room is seeded once, then this browser keeps the heat. */

import { TAU_DAYS, esc, formatLocal, monthBuckets, hottestMonth, temperature } from "./heat.js";

const KEY = "mixtape-heat-v1";

/** The afternoon the seeded room was tuned for. */
export const ANCHOR = new Date(2026, 11, 1, 16, 0, 0, 0);

/**
 * @param {string} mbid
 * @param {number} [size]
 */
export function coverURL(mbid, size = 500) {
  return `https://coverartarchive.org/release-group/${mbid}/front-${size}`;
}

/**
 * @typedef {{ title: string, dur: number }} Track
 * @typedef {{
 *   id: string, title: string, artist: string, year: number, cover: string,
 *   tracks: Track[], favorite: string, note: string, feeling: number,
 *   heat: number, lastPlayed: string, listens: string[], seed: boolean
 * }} Album
 */

/**
 * @param {number} days
 * @param {number} hh
 * @param {number} mm
 */
function atDaysAgo(days, hh, mm) {
  const d = new Date(ANCHOR.getTime());
  d.setDate(d.getDate() - days);
  d.setHours(hh, mm, 0, 0);
  return d;
}

/**
 * Heat stored at lastPlayed so the record reads `target` on the anchor afternoon.
 * If the preferred gap is too long for a 60° ceiling, the last play moves closer.
 * @param {number} target
 * @param {number} preferredDays
 * @param {number} hh
 * @param {number} mm
 */
function place(target, preferredDays, hh, mm) {
  let days = preferredDays;
  let when = atDaysAgo(days, hh, mm);
  let decay = Math.exp(-(ANCHOR.getTime() - when.getTime()) / 86400000 / TAU_DAYS);
  let heat = target / decay;
  while (heat > 59.5 && days > 0) {
    days -= 1;
    when = atDaysAgo(days, hh, mm);
    decay = Math.exp(-(ANCHOR.getTime() - when.getTime()) / 86400000 / TAU_DAYS);
    heat = target / decay;
  }
  return { when, heat: Math.min(60, heat) };
}

/** @type {Array<[string, number, number, number, number]>} */
const HISTORY = [
  ["blonde", 2, 3, 3, 12], ["blonde", 2, 6, 2, 48], ["blonde", 2, 9, 3, 12],
  ["blonde", 2, 12, 1, 20], ["blonde", 2, 14, 3, 12], ["blonde", 2, 18, 4, 2],
  ["blonde", 2, 21, 3, 12], ["untrue", 2, 2, 4, 5], ["untrue", 2, 5, 4, 11],
  ["untrue", 2, 8, 3, 40], ["untrue", 2, 15, 4, 5], ["untrue", 2, 19, 2, 16],
  ["voodoo", 2, 4, 1, 10], ["voodoo", 2, 7, 0, 55], ["voodoo", 2, 11, 2, 5],
  ["voodoo", 2, 16, 1, 40], ["rainbows", 2, 10, 23, 14], ["rainbows", 2, 13, 0, 22],
  ["rainbows", 2, 22, 3, 12], ["kida", 2, 17, 3, 33], ["kida", 2, 24, 2, 2],
  ["chroma", 2, 20, 0, 41], ["tpab", 2, 25, 23, 18], ["dummy", 2, 27, 3, 5],
  ["homo", 2, 28, 1, 12],
  ["remain", 1, 4, 0, 12], ["wish", 1, 8, 21, 10], ["saw", 1, 12, 4, 40],
  ["hounds", 1, 15, 3, 5], ["mother", 1, 18, 23, 20], ["am", 1, 22, 2, 2],
  ["blonde", 3, 2, 3, 12], ["untrue", 3, 6, 4, 5], ["voodoo", 3, 9, 1, 15],
  ["rainbows", 3, 12, 22, 40], ["tpab", 3, 16, 0, 10], ["dummy", 3, 20, 2, 2],
  ["homo", 3, 24, 3, 30],
  ["kida", 4, 3, 3, 12], ["chroma", 4, 8, 1, 1], ["remain", 4, 14, 23, 50],
  ["wish", 4, 19, 22, 0], ["mother", 4, 27, 0, 30],
  ["blonde", 5, 1, 2, 50], ["blonde", 5, 12, 3, 12], ["untrue", 5, 5, 4, 8],
  ["voodoo", 5, 9, 1, 5], ["rainbows", 5, 15, 23, 11], ["tpab", 5, 18, 21, 40],
  ["dummy", 5, 22, 2, 14], ["homo", 5, 28, 0, 48],
  ["kida", 6, 4, 4, 4], ["saw", 6, 9, 3, 15], ["hounds", 6, 14, 2, 20],
  ["am", 6, 19, 1, 1], ["remain", 6, 26, 23, 23],
  ["wish", 7, 3, 21, 21], ["mother", 7, 11, 0, 5], ["chroma", 7, 18, 2, 40],
  ["tpab", 7, 25, 3, 12],
  ["blonde", 8, 2, 3, 12], ["untrue", 8, 8, 4, 4], ["voodoo", 8, 12, 1, 30],
  ["rainbows", 8, 16, 22, 18], ["dummy", 8, 21, 3, 3], ["homo", 8, 27, 1, 45],
  ["kida", 9, 3, 2, 12], ["remain", 9, 9, 0, 15], ["wish", 9, 14, 23, 5],
  ["saw", 9, 19, 4, 28], ["am", 9, 24, 2, 55],
  ["hounds", 10, 2, 3, 5], ["saw", 10, 4, 4, 44], ["am", 10, 6, 2, 20],
  ["wish", 10, 8, 21, 10], ["remain", 10, 10, 0, 30], ["mother", 10, 12, 23, 12],
  ["kida", 10, 14, 3, 40], ["homo", 10, 16, 1, 16],
  ["dummy", 11, 4, 2, 11], ["blonde", 11, 8, 3, 12], ["tpab", 11, 10, 22, 22],
  ["untrue", 11, 12, 4, 20], ["voodoo", 11, 14, 1, 5], ["rainbows", 11, 16, 23, 40],
  ["chroma", 11, 18, 0, 12],
];

/** @returns {Album[]} */
export function createSeed() {
  /** @type {Array<{
   *   id: string, title: string, artist: string, year: number, mbid: string,
   *   target: number, days: number, hh: number, mm: number, feeling: number,
 *   favorite: string, note: string, tracks: Array<[string, number]>
 * }>} */
  const books = [
    {
      id: "voodoo", title: "Voodoo", artist: "D'Angelo", year: 2000,
      mbid: "9605c075-c64c-366b-ad7f-ec98523fc162",
      target: 52, days: 0, hh: 1, mm: 40, feeling: 5,
      favorite: "Untitled (How Does It Feel)",
      note: "Played till it glowed. The room stayed warm after the needle lifted.",
      tracks: [
        ["Playa Playa", 279], ["Devil's Pie", 326], ["The Line", 262],
        ["Send It On", 340], ["One Mo' Gin", 478], ["Untitled (How Does It Feel)", 430],
        ["Africa", 373],
      ],
    },
    {
      id: "blonde", title: "Blonde", artist: "Frank Ocean", year: 2016,
      mbid: "0da340a0-6ad7-4fc2-a272-6f94393a7831",
      target: 41, days: 2, hh: 3, mm: 12, feeling: 5,
      favorite: "Nights",
      note: "Nights, seventeen times. The beat switch felt like a door closing.",
      tracks: [
        ["Nikes", 314], ["Ivy", 249], ["Pink + White", 185], ["Solo", 257],
        ["Self Control", 249], ["Nights", 307], ["White Ferrari", 248],
        ["Godspeed", 177], ["Futura Free", 564],
      ],
    },
    {
      id: "chroma", title: "CHROMAKOPIA", artist: "Tyler, The Creator", year: 2024,
      mbid: "ae229bdd-2179-440c-bc78-acf0952914d4",
      target: 37, days: 5, hh: 0, mm: 48, feeling: 4,
      favorite: "Noid",
      note: "Masks on the table. I logged it hot and haven't put it down.",
      tracks: [
        ["St. Chroma", 197], ["Rah Tah Tah", 162], ["Noid", 204],
        ["Darling, I", 228], ["Hey Jane", 248], ["Sticky", 249],
        ["Take Your Mask Off", 253], ["Tomorrow", 228],
      ],
    },
    {
      id: "untrue", title: "Untrue", artist: "Burial", year: 2007,
      mbid: "fddedc4f-7a2e-3d7d-9ec5-1705c416f3f4",
      target: 33, days: 1, hh: 4, mm: 5, feeling: 5,
      favorite: "Archangel",
      note: "Burial, always after four. The rain is the rhythm section.",
      tracks: [
        ["Archangel", 201], ["Near Dark", 234], ["Ghost Hardware", 276],
        ["Endorphin", 178], ["Etched Headplate", 336], ["Untrue", 246],
        ["Shell of Light", 274], ["Dog Shelter", 179],
      ],
    },
    {
      id: "tpab", title: "To Pimp a Butterfly", artist: "Kendrick Lamar", year: 2015,
      mbid: "d9103c72-3807-4378-9ce7-b6f3e8fdd547",
      target: 31, days: 13, hh: 23, mm: 5, feeling: 5,
      favorite: "Alright",
      note: "The whole side feels like a letter you weren't supposed to open yet.",
      tracks: [
        ["Wesley's Theory", 287], ["King Kunta", 234], ["These Walls", 301],
        ["Alright", 219], ["Hood Politics", 292], ["The Blacker the Berry", 328],
        ["i", 313], ["Mortal Man", 726],
      ],
    },
    {
      id: "rainbows", title: "In Rainbows", artist: "Radiohead", year: 2007,
      mbid: "6e335887-60ba-38f0-95af-fae7774336bf",
      target: 28, days: 4, hh: 23, mm: 10, feeling: 5,
      favorite: "Reckoner",
      note: "Reckoner in the kitchen, volume low enough to feel like a secret.",
      tracks: [
        ["15 Step", 237], ["Bodysnatchers", 242], ["Nude", 255],
        ["Weird Fishes / Arpeggi", 318], ["All I Need", 228], ["Reckoner", 290],
        ["House of Cards", 328], ["Jigsaw Falling Into Place", 249], ["Videotape", 279],
      ],
    },
    {
      id: "dummy", title: "Dummy", artist: "Portishead", year: 1994,
      mbid: "48140466-cff6-3222-bd55-63c27e43190d",
      target: 25, days: 6, hh: 2, mm: 11, feeling: 4,
      favorite: "Roads",
      note: "Roads at midnight. The vinyl crackle reads as weather.",
      tracks: [
        ["Mysterons", 302], ["Sour Times", 246], ["Strangers", 236],
        ["Wandering Star", 291], ["Roads", 304], ["Glory Box", 307],
      ],
    },
    {
      id: "homo", title: "Homogenic", artist: "Björk", year: 1997,
      mbid: "810272e0-aef1-3d85-b2d3-e512e87fc38c",
      target: 22, days: 19, hh: 1, mm: 16, feeling: 4,
      favorite: "Jóga",
      note: "I played it when I needed the room to feel like a body.",
      tracks: [
        ["Hunter", 255], ["Jóga", 301], ["Unravel", 201], ["Bachelorette", 312],
        ["All Neon Like", 355], ["Alarm Call", 264], ["All Is Full of Love", 245],
      ],
    },
    {
      id: "kida", title: "Kid A", artist: "Radiohead", year: 2000,
      mbid: "e75c0549-ad55-39e3-8025-c72c5d4a3c5d",
      target: 19, days: 23, hh: 3, mm: 40, feeling: 4,
      favorite: "Idioteque",
      note: "It cooled on the shelf. The peaks are still in there, under the frost.",
      tracks: [
        ["Everything in Its Right Place", 251], ["Kid A", 284],
        ["The National Anthem", 351], ["How to Disappear Completely", 356],
        ["Optimistic", 315], ["Idioteque", 309], ["Morning Bell", 275],
        ["Motion Picture Soundtrack", 420],
      ],
    },
    {
      id: "mother", title: "Mothership Connection", artist: "Parliament", year: 1975,
      mbid: "cb69bfc6-a15c-34cd-b1af-76b6481bf09a",
      target: 17, days: 28, hh: 22, mm: 12, feeling: 4,
      favorite: "Give Up the Funk (Tear the Roof off the Sucker)",
      note: "Warmth with a grin. The bass is a radiator.",
      tracks: [
        ["P. Funk (Wants to Get Funked Up)", 456], ["Mothership Connection", 369],
        ["Unfunky UFO", 275], ["Give Up the Funk (Tear the Roof off the Sucker)", 343],
        ["Night of the Thumpasorus Peoples", 332],
      ],
    },
    {
      id: "remain", title: "Remain in Light", artist: "Talking Heads", year: 1980,
      mbid: "f6b1b900-6108-32f0-abbd-2855af9151eb",
      target: 15, days: 34, hh: 0, mm: 30, feeling: 4,
      favorite: "Once in a Lifetime",
      note: "The band becomes a machine and I become the heat.",
      tracks: [
        ["Born Under Punches", 346], ["Crosseyed and Painless", 286],
        ["The Great Curve", 384], ["Once in a Lifetime", 259],
        ["Houses in Motion", 274], ["Listening Wind", 294], ["The Overload", 366],
      ],
    },
    {
      id: "wish", title: "Wish You Were Here", artist: "Pink Floyd", year: 1975,
      mbid: "1a272023-10d3-38ee-bab3-317b55fcc21d",
      target: 14, days: 36, hh: 21, mm: 10, feeling: 5,
      favorite: "Wish You Were Here",
      note: "The long fade. I return when I want the hour to stretch.",
      tracks: [
        ["Shine On You Crazy Diamond (1–5)", 810], ["Welcome to the Machine", 448],
        ["Have a Cigar", 308], ["Wish You Were Here", 334],
        ["Shine On You Crazy Diamond (6–9)", 744],
      ],
    },
    {
      id: "am", title: "AM", artist: "Arctic Monkeys", year: 2013,
      mbid: "a348ba2f-f8b3-4686-b928-e63d8d94d543",
      target: 12, days: 40, hh: 2, mm: 20, feeling: 3,
      favorite: "Do I Wanna Know?",
      note: "A late drive that cooled into the back half of autumn.",
      tracks: [
        ["Do I Wanna Know?", 272], ["R U Mine?", 201], ["Arabella", 207],
        ["Why'd You Only Call Me When You're High?", 161], ["Knee Socks", 258],
        ["I Wanna Be Yours", 184],
      ],
    },
    {
      id: "saw", title: "Selected Ambient Works 85–92", artist: "Aphex Twin", year: 1992,
      mbid: "6842c81d-ea77-3dfd-abf7-4323add3f4d4",
      target: 11, days: 44, hh: 4, mm: 44, feeling: 4,
      favorite: "Xtal",
      note: "Almost not there. A temperature you notice only when it leaves.",
      tracks: [
        ["Xtal", 291], ["Tha", 544], ["Pulsewidth", 228], ["Ageispolis", 323],
        ["Heliosphan", 292], ["Delphium", 336],
      ],
    },
    {
      id: "hounds", title: "Hounds of Love", artist: "Kate Bush", year: 1985,
      mbid: "017f2a37-a78f-3578-9611-fa40408e5d90",
      target: 9, days: 50, hh: 3, mm: 5, feeling: 5,
      favorite: "Running Up That Hill",
      note: "A winter record I let go cold. Running Up That Hill still knows the way back.",
      tracks: [
        ["Running Up That Hill", 298], ["Hounds of Love", 182], ["The Big Sky", 282],
        ["Cloudbusting", 309], ["And Dream of Sheep", 150], ["Waking the Witch", 258],
        ["Hello Earth", 373], ["The Morning Fog", 154],
      ],
    },
  ];

  /** @type {Map<string, Album>} */
  const byId = new Map();
  for (const book of books) {
    const placed = place(book.target, book.days, book.hh, book.mm);
    const last = formatLocal(placed.when);
    byId.set(book.id, {
      id: book.id,
      title: book.title,
      artist: book.artist,
      year: book.year,
      cover: coverURL(book.mbid),
      tracks: book.tracks.map(([title, dur]) => ({ title, dur })),
      favorite: book.favorite,
      note: book.note,
      feeling: book.feeling,
      heat: placed.heat,
      lastPlayed: last,
      listens: [last],
      seed: true,
    });
  }

  for (const [id, month, day, hh, mm] of HISTORY) {
    const album = byId.get(id);
    if (!album) continue;
    const when = new Date(2026, month - 1, day, hh, mm, 0, 0);
    if (when.getTime() >= new Date(album.lastPlayed).getTime()) continue;
    album.listens.push(formatLocal(when));
  }

  for (const album of byId.values()) {
    album.listens = [...new Set(album.listens)].sort();
  }

  return [...byId.values()];
}

function memoryStorage() {
  /** @type {Map<string, string>} */
  const map = new Map();
  return {
    /** @param {string} k */
    getItem(k) { return map.has(k) ? map.get(k) : null; },
    /** @param {string} k @param {string} v */
    setItem(k, v) { map.set(k, v); },
  };
}

function storage() {
  try {
    if (typeof localStorage === "undefined") return memoryStorage();
    return localStorage;
  } catch {
    return memoryStorage();
  }
}

/**
 * @typedef {{ version: number, art: 'thermal' | 'original', trail: boolean, albums: Album[] }} Diary
 */

/** @returns {Diary} */
export function loadState() {
  const blank = () => ({ version: 1, art: /** @type {'thermal'} */ ("thermal"), trail: true, albums: createSeed() });
  try {
    const raw = storage().getItem(KEY);
    if (!raw) {
      const fresh = blank();
      saveState(fresh);
      return fresh;
    }
    const data = JSON.parse(raw);
    if (!data || data.version !== 1 || !Array.isArray(data.albums)) {
      const fresh = blank();
      saveState(fresh);
      return fresh;
    }
    if (data.art !== "original") data.art = "thermal";
    data.trail = data.trail !== false;
    return data;
  } catch {
    return blank();
  }
}

/** @param {Diary} state */
export function saveState(state) {
  try {
    storage().setItem(KEY, JSON.stringify(state));
  } catch {
    /* a full diary is still usable for the session */
  }
}

/** @param {Diary} state @param {string} id */
export function albumById(state, id) {
  return state.albums.find((a) => a.id === id) || null;
}

/**
 * @param {Diary} state
 * @param {string} id
 * @param {Date} [when]
 */
export function logPlay(state, id, when = new Date()) {
  const album = albumById(state, id);
  if (!album) return null;
  const from = temperature(album, when.getTime());
  const bump = 3.2 + (60 - from) * 0.16;
  album.heat = Math.min(60, from + bump);
  album.lastPlayed = formatLocal(when);
  album.listens.push(album.lastPlayed);
  saveState(state);
  return { from, to: album.heat };
}

/** @param {Diary} state @param {string} id @param {string} note */
export function setNote(state, id, note) {
  const album = albumById(state, id);
  if (!album) return;
  album.note = String(note).slice(0, 600);
  saveState(state);
}

/** @param {Diary} state @param {string} id @param {string} track */
export function setFavorite(state, id, track) {
  const album = albumById(state, id);
  if (!album) return;
  if (!album.tracks.some((t) => t.title === track)) return;
  album.favorite = track;
  saveState(state);
}

/** @param {Diary} state @param {string} id @param {number} n */
export function setFeeling(state, id, n) {
  const album = albumById(state, id);
  if (!album) return;
  album.feeling = Math.max(1, Math.min(5, n | 0));
  saveState(state);
}

/** @param {Diary} state @param {string} id */
export function removeAlbum(state, id) {
  state.albums = state.albums.filter((a) => a.id !== id);
  saveState(state);
}

/** @returns {Diary} */
export function resetState() {
  const fresh = { version: 1, art: /** @type {'thermal'} */ ("thermal"), trail: true, albums: createSeed() };
  saveState(fresh);
  return fresh;
}

/**
 * @param {Diary} state
 * @param {{ title: string, artist: string, year?: string, cover?: string, note?: string, favorite?: string, hour?: string, feeling?: string }} draft
 */
export function addAlbum(state, draft) {
  const when = new Date();
  const hour = Math.max(0, Math.min(23, Number(draft.hour) || 0));
  when.setHours(hour, when.getMinutes(), 0, 0);
  const feeling = Math.max(1, Math.min(5, Number(draft.feeling) || 4));
  const favorite = (draft.favorite || "Side A").trim().slice(0, 80) || "Side A";
  const stamp = formatLocal(when);
  /** @type {Album} */
  const album = {
    id: `log-${Date.now().toString(36)}`,
    title: draft.title.trim(),
    artist: draft.artist.trim(),
    year: Number(draft.year) || when.getFullYear(),
    cover: (draft.cover || "").trim(),
    tracks: [{ title: favorite, dur: 216 }],
    favorite,
    note: (draft.note || "").trim().slice(0, 600),
    feeling,
    heat: Math.min(60, 24 + feeling * 3.4),
    lastPlayed: stamp,
    listens: [stamp],
    seed: false,
  };
  state.albums.push(album);
  saveState(state);
  return album;
}

/**
 * Confirms February is the hot month of the seeded year. Used by the build check.
 * @param {Album[]} albums
 */
export function seedKeepsFebruary(albums) {
  const hot = hottestMonth(monthBuckets(albums, 2026));
  return hot.name === "February";
}

/** Avoid an unused import warning if a bundler strips esc — kept for callers. */
export { esc };
