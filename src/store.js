/** Album diary. Persists in this browser. */

import { formatLocal } from "./format.js";

const KEY = "mixtape-diary-v1";

/** @param {string} mbid */
export function coverURL(mbid) {
  return `https://coverartarchive.org/release-group/${mbid}/front-500`;
}

/**
 * @typedef {{ title: string, dur: number }} Track
 * @typedef {{
 *   id: string, title: string, artist: string, year: number, cover: string, glow: string,
 *   tracks: Track[], favorite: string, note: string, rating: number,
 *   listens: string[], seed: boolean
 * }} Album
 * @typedef {{ version: number, albums: Album[] }} Diary
 */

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
  const books = [
    book("voodoo", "Voodoo", "D'Angelo", 2000, "9605c075-c64c-366b-ad7f-ec98523fc162", "#6b2a22", 5, 0, 1, 40, "Untitled (How Does It Feel)", "Untitled.", [
      ["Playa Playa", 279], ["Devil's Pie", 326], ["The Line", 262], ["Send It On", 340], ["One Mo' Gin", 478], ["Untitled (How Does It Feel)", 430], ["Africa", 373],
    ]),
    book("blonde", "Blonde", "Frank Ocean", 2016, "0da340a0-6ad7-4fc2-a272-6f94393a7831", "#c4a574", 4.5, 2, 3, 12, "Nights", "Nights.", [
      ["Nikes", 314], ["Ivy", 249], ["Pink + White", 185], ["Solo", 257], ["Self Control", 249], ["Nights", 307], ["White Ferrari", 248], ["Godspeed", 177], ["Futura Free", 564],
    ]),
    book("chroma", "CHROMAKOPIA", "Tyler, The Creator", 2024, "ae229bdd-2179-440c-bc78-acf0952914d4", "#1f4d34", 4, 5, 0, 48, "Noid", "Noid.", [
      ["St. Chroma", 197], ["Rah Tah Tah", 162], ["Noid", 204], ["Darling, I", 228], ["Hey Jane", 248], ["Sticky", 249], ["Take Your Mask Off", 253], ["Tomorrow", 228],
    ]),
    book("untrue", "Untrue", "Burial", 2007, "fddedc4f-7a2e-3d7d-9ec5-1705c416f3f4", "#7ec8cf", 5, 1, 4, 5, "Archangel", "After four.", [
      ["Archangel", 201], ["Near Dark", 234], ["Ghost Hardware", 276], ["Endorphin", 178], ["Etched Headplate", 336], ["Untrue", 246], ["Shell of Light", 274], ["Dog Shelter", 179],
    ]),
    book("tpab", "To Pimp a Butterfly", "Kendrick Lamar", 2015, "d9103c72-3807-4378-9ce7-b6f3e8fdd547", "#d4a017", 5, 13, 23, 5, "Alright", "Alright.", [
      ["Wesley's Theory", 287], ["King Kunta", 234], ["These Walls", 301], ["Alright", 219], ["Hood Politics", 292], ["The Blacker the Berry", 328], ["i", 313], ["Mortal Man", 726],
    ]),
    book("rainbows", "In Rainbows", "Radiohead", 2007, "6e335887-60ba-38f0-95af-fae7774336bf", "#e24b3b", 4.5, 4, 23, 10, "Reckoner", "Reckoner.", [
      ["15 Step", 237], ["Bodysnatchers", 242], ["Nude", 255], ["Weird Fishes / Arpeggi", 318], ["All I Need", 228], ["Reckoner", 290], ["House of Cards", 328], ["Jigsaw Falling Into Place", 249], ["Videotape", 279],
    ]),
    book("dummy", "Dummy", "Portishead", 1994, "48140466-cff6-3222-bd55-63c27e43190d", "#c9b48a", 4, 6, 2, 11, "Roads", "Roads.", [
      ["Mysterons", 302], ["Sour Times", 246], ["Strangers", 236], ["Wandering Star", 291], ["Roads", 304], ["Glory Box", 307],
    ]),
    book("homo", "Homogenic", "Björk", 1997, "810272e0-aef1-3d85-b2d3-e512e87fc38c", "#2f6b4f", 4, 19, 1, 16, "Jóga", "Jóga.", [
      ["Hunter", 255], ["Jóga", 301], ["Unravel", 201], ["Bachelorette", 312], ["All Neon Like", 355], ["Alarm Call", 264], ["All Is Full of Love", 245],
    ]),
    book("kida", "Kid A", "Radiohead", 2000, "e75c0549-ad55-39e3-8025-c72c5d4a3c5d", "#d8d4c8", 4, 23, 3, 40, "Idioteque", "Idioteque.", [
      ["Everything in Its Right Place", 251], ["Kid A", 284], ["The National Anthem", 351], ["How to Disappear Completely", 356], ["Optimistic", 315], ["Idioteque", 309], ["Morning Bell", 275], ["Motion Picture Soundtrack", 420],
    ]),
    book("mother", "Mothership Connection", "Parliament", 1975, "cb69bfc6-a15c-34cd-b1af-76b6481bf09a", "#e23b2f", 4, 28, 22, 12, "Give Up the Funk (Tear the Roof off the Sucker)", "Give Up the Funk.", [
      ["P. Funk (Wants to Get Funked Up)", 456], ["Mothership Connection", 369], ["Unfunky UFO", 275], ["Give Up the Funk (Tear the Roof off the Sucker)", 343], ["Night of the Thumpasorus Peoples", 332],
    ]),
    book("remain", "Remain in Light", "Talking Heads", 1980, "f6b1b900-6108-32f0-abbd-2855af9151eb", "#f2c14e", 4, 34, 0, 30, "Once in a Lifetime", "Once in a Lifetime.", [
      ["Born Under Punches", 346], ["Crosseyed and Painless", 286], ["The Great Curve", 384], ["Once in a Lifetime", 259], ["Houses in Motion", 274], ["Listening Wind", 294], ["The Overload", 366],
    ]),
    book("wish", "Wish You Were Here", "Pink Floyd", 1975, "1a272023-10d3-38ee-bab3-317b55fcc21d", "#d7c7a2", 4.5, 36, 21, 10, "Wish You Were Here", "Long sides.", [
      ["Shine On You Crazy Diamond (1–5)", 810], ["Welcome to the Machine", 448], ["Have a Cigar", 308], ["Wish You Were Here", 334], ["Shine On You Crazy Diamond (6–9)", 744],
    ]),
    book("am", "AM", "Arctic Monkeys", 2013, "a348ba2f-f8b3-4686-b928-e63d8d94d543", "#1a1a1a", 3.5, 40, 2, 20, "Do I Wanna Know?", "Night drive.", [
      ["Do I Wanna Know?", 272], ["R U Mine?", 201], ["Arabella", 207], ["Why'd You Only Call Me When You're High?", 161], ["Knee Socks", 258], ["I Wanna Be Yours", 184],
    ]),
    book("saw", "Selected Ambient Works 85–92", "Aphex Twin", 1992, "6842c81d-ea77-3dfd-abf7-4323add3f4d4", "#e8e4dc", 4, 44, 4, 44, "Xtal", "Xtal.", [
      ["Xtal", 291], ["Tha", 544], ["Pulsewidth", 228], ["Ageispolis", 323], ["Heliosphan", 292], ["Delphium", 336],
    ]),
    book("hounds", "Hounds of Love", "Kate Bush", 1985, "017f2a37-a78f-3578-9611-fa40408e5d90", "#c45a6a", 5, 50, 3, 5, "Running Up That Hill", "Running Up That Hill.", [
      ["Running Up That Hill", 298], ["Hounds of Love", 182], ["The Big Sky", 282], ["Cloudbusting", 309], ["And Dream of Sheep", 150], ["Waking the Witch", 258], ["Hello Earth", 373], ["The Morning Fog", 154],
    ]),
  ];

  /** @type {Map<string, Album>} */
  const byId = new Map();
  for (const item of books) {
    const last = stamp(item.days, item.hh, item.mm);
    byId.set(item.id, {
      id: item.id,
      title: item.title,
      artist: item.artist,
      year: item.year,
      cover: coverURL(item.mbid),
      glow: item.glow,
      tracks: item.tracks.map(([title, dur]) => ({ title, dur })),
      favorite: item.favorite,
      note: item.note,
      rating: item.rating,
      listens: [formatLocal(last)],
      seed: true,
    });
  }

  for (const [id, month, day, hh, mm] of HISTORY) {
    const album = byId.get(id);
    if (!album) continue;
    const when = new Date(2026, month - 1, day, hh, mm, 0, 0);
    const iso = formatLocal(when);
    if (album.listens.includes(iso)) continue;
    album.listens.push(iso);
  }

  for (const album of byId.values()) album.listens.sort();
  return [...byId.values()];
}

/**
 * @param {string} id
 * @param {string} title
 * @param {string} artist
 * @param {number} year
 * @param {string} mbid
 * @param {string} glow
 * @param {number} rating
 * @param {number} days
 * @param {number} hh
 * @param {number} mm
 * @param {string} favorite
 * @param {string} note
 * @param {Array<[string, number]>} tracks
 */
function book(id, title, artist, year, mbid, glow, rating, days, hh, mm, favorite, note, tracks) {
  return { id, title, artist, year, mbid, glow, rating, days, hh, mm, favorite, note, tracks };
}

/** @param {number} days @param {number} hh @param {number} mm */
function stamp(days, hh, mm) {
  const date = new Date(2026, 11, 1, hh, mm, 0, 0);
  date.setDate(date.getDate() - days);
  return date;
}

function memory() {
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
    if (typeof localStorage === "undefined") return memory();
    return localStorage;
  } catch {
    return memory();
  }
}

/** @returns {Diary} */
export function loadState() {
  const blank = () => ({ version: 1, albums: createSeed() });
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
    return data;
  } catch {
    return blank();
  }
}

/** @param {Diary} state */
export function saveState(state) {
  try { storage().setItem(KEY, JSON.stringify(state)); } catch { /* session still works */ }
}

/** @param {Diary} state @param {string} id */
export function albumById(state, id) {
  return state.albums.find((album) => album.id === id) || null;
}

/** @param {Album} album */
export function lastListen(album) {
  if (!album.listens.length) return "";
  return album.listens.slice().sort().at(-1) || "";
}

/**
 * @param {Diary} state
 * @param {string} id
 * @param {Date} [when]
 */
export function logPlay(state, id, when = new Date()) {
  const album = albumById(state, id);
  if (!album) return null;
  const iso = formatLocal(when);
  if (!album.listens.includes(iso)) album.listens.push(iso);
  album.listens.sort();
  saveState(state);
  return album;
}

/** @param {Diary} state @param {string} id @param {string} note */
export function setNote(state, id, note) {
  const album = albumById(state, id);
  if (!album) return;
  album.note = String(note).slice(0, 400);
  saveState(state);
}

/** @param {Diary} state @param {string} id @param {string} track */
export function setFavorite(state, id, track) {
  const album = albumById(state, id);
  if (!album) return;
  if (!album.tracks.some((item) => item.title === track)) return;
  album.favorite = track;
  saveState(state);
}

/** @param {Diary} state @param {string} id @param {number} rating */
export function setRating(state, id, rating) {
  const album = albumById(state, id);
  if (!album) return;
  album.rating = Math.max(0.5, Math.min(5, Math.round(rating * 2) / 2));
  saveState(state);
}

/** @param {Diary} state @param {string} id */
export function removeAlbum(state, id) {
  state.albums = state.albums.filter((album) => album.id !== id);
  saveState(state);
}

/**
 * @param {Diary} state
 * @param {{ title: string, artist: string, year?: string, cover?: string, note?: string, favorite?: string, rating?: string, when?: string, albumId?: string }} draft
 */
export function saveListen(state, draft) {
  const when = draft.when ? new Date(`${draft.when}T${new Date().getHours()}:${String(new Date().getMinutes()).padStart(2, "0")}:00`) : new Date();
  if (Number.isNaN(when.getTime())) return null;
  const rating = Math.max(0.5, Math.min(5, Math.round((Number(draft.rating) || 4) * 2) / 2));
  const existing = draft.albumId
    ? albumById(state, draft.albumId)
    : state.albums.find((album) => album.title.toLowerCase() === draft.title.trim().toLowerCase() && album.artist.toLowerCase() === draft.artist.trim().toLowerCase());
  if (existing) {
    if (draft.note != null) existing.note = String(draft.note).slice(0, 400);
    existing.rating = rating;
    const favorite = (draft.favorite || existing.favorite || "").trim();
    if (favorite && existing.tracks.some((track) => track.title === favorite)) existing.favorite = favorite;
    else if (favorite && !existing.tracks.some((track) => track.title === favorite)) {
      existing.tracks.push({ title: favorite.slice(0, 80), dur: 180 });
      existing.favorite = favorite.slice(0, 80);
    }
    const iso = formatLocal(when);
    if (!existing.listens.includes(iso)) existing.listens.push(iso);
    existing.listens.sort();
    saveState(state);
    return existing;
  }
  const title = draft.title.trim();
  const artist = draft.artist.trim();
  if (!title || !artist) return null;
  const favorite = (draft.favorite || "Side A").trim().slice(0, 80) || "Side A";
  /** @type {Album} */
  const album = {
    id: `log-${Date.now().toString(36)}`,
    title,
    artist,
    year: Number(draft.year) || when.getFullYear(),
    cover: (draft.cover || "").trim(),
    glow: "#c8c2b8",
    tracks: [{ title: favorite, dur: 216 }],
    favorite,
    note: (draft.note || "").trim().slice(0, 400),
    rating,
    listens: [formatLocal(when)],
    seed: false,
  };
  state.albums.push(album);
  saveState(state);
  return album;
}

/** @param {Album[]} albums @param {string} query */
export function filterAlbums(albums, query) {
  const q = query.trim().toLowerCase();
  if (!q) return albums.slice();
  return albums.filter((album) => {
    const tracks = album.tracks.map((track) => track.title).join(" ");
    return `${album.title} ${album.artist} ${album.note} ${album.favorite} ${tracks}`.toLowerCase().includes(q);
  });
}

/** @param {Album[]} albums */
export function byArtist(albums) {
  return albums.slice().sort((a, b) => a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title));
}

/**
 * @param {Album[]} albums
 * @returns {Array<{ album: Album, at: string }>}
 */
export function diaryEntries(albums) {
  /** @type {Array<{ album: Album, at: string }>} */
  const rows = [];
  for (const album of albums) {
    for (const at of album.listens) rows.push({ album, at });
  }
  rows.sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0));
  return rows;
}
