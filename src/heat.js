/** Temperature, clocks, and the year — pure functions over the diary. */

import { clamp } from "./palette.js";

/** Days for the heat to fall by half. Neglect is visible; a week still smoulders. */
export const TAU_DAYS = 21;

export const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/**
 * @param {number} n
 */
export function pad(n) {
  return String(Math.trunc(Math.abs(n))).padStart(2, "0");
}

/**
 * Live temperature. `album.heat` is the temperature at `lastPlayed`; it cools from there.
 * @param {{ heat: number, lastPlayed: string }} album
 * @param {number} [now]
 */
export function temperature(album, now = Date.now()) {
  const then = new Date(album.lastPlayed).getTime();
  const days = Math.max(0, (now - then) / 86400000);
  return clamp(album.heat * Math.exp(-days / TAU_DAYS), 0, 60);
}

/** @param {number} temp */
export function band(temp) {
  if (temp >= 48) return "white-hot";
  if (temp >= 36) return "warm";
  if (temp >= 18) return "cooling";
  return "night";
}

/** @param {number} temp */
export function bandLabel(temp) {
  return {
    "white-hot": "WHITE-HOT",
    warm: "STILL WARM",
    cooling: "COOLING",
    night: "ULTRAVIOLET",
  }[band(temp)];
}

/**
 * @template {object} T
 * @param {Array<T & { title: string, heat: number, lastPlayed: string }>} albums
 * @param {number} [now]
 * @returns {Array<{ album: T & { title: string, heat: number, lastPlayed: string }, temp: number }>}
 */
export function ranked(albums, now = Date.now()) {
  return albums
    .map((album) => ({ album, temp: temperature(album, now) }))
    .sort((a, b) => b.temp - a.temp || a.album.title.localeCompare(b.album.title));
}

/**
 * @template {object} T
 * @param {Array<T & { listens: string[] }>} albums
 * @returns {Array<Array<{ album: T & { listens: string[] }, at: Date }>>}
 */
export function hourBuckets(albums) {
  /** @type {Array<Array<{ album: T & { listens: string[] }, at: Date }>>} */
  const buckets = Array.from({ length: 24 }, () => []);
  for (const album of albums) {
    for (const iso of album.listens) {
      const at = new Date(iso);
      if (Number.isNaN(at.getTime())) continue;
      buckets[at.getHours()].push({ album, at });
    }
  }
  return buckets;
}

/**
 * @param {Array<Array<{ at: Date }>>} buckets
 */
export function peakStamp(buckets) {
  let best = -1;
  let hour = 0;
  buckets.forEach((list, i) => {
    if (list.length > best) {
      best = list.length;
      hour = i;
    }
  });
  const mins = (buckets[hour] || []).map((x) => x.at.getMinutes());
  const minute = mins.length ? Math.round(mins.reduce((s, n) => s + n, 0) / mins.length) : 0;
  return {
    hour,
    minute,
    count: Math.max(0, best),
    label: `${pad(hour)}:${pad(minute)}`,
  };
}

/**
 * @template {object} T
 * @param {Array<T & { listens: string[] }>} albums
 * @param {number} [year]
 * @returns {Array<Array<{ album: T & { listens: string[] }, at: Date }>>}
 */
export function monthBuckets(albums, year = 2026) {
  /** @type {Array<Array<{ album: T & { listens: string[] }, at: Date }>>} */
  const buckets = Array.from({ length: 12 }, () => []);
  for (const album of albums) {
    for (const iso of album.listens) {
      const at = new Date(iso);
      if (Number.isNaN(at.getTime()) || at.getFullYear() !== year) continue;
      buckets[at.getMonth()].push({ album, at });
    }
  }
  return buckets;
}

/**
 * @param {Array<Array<unknown>>} buckets
 */
export function hottestMonth(buckets) {
  let best = -1;
  let index = 0;
  buckets.forEach((list, i) => {
    if (list.length > best) {
      best = list.length;
      index = i;
    }
  });
  return { index, name: MONTHS[index], count: Math.max(0, best) };
}

/**
 * @template {object} T
 * @param {Array<T & { listens: string[] }>} albums
 * @param {number} sinceMs
 * @returns {Array<{ album: T & { listens: string[] }, at: Date }>}
 */
export function listensSince(albums, sinceMs) {
  /** @type {Array<{ album: T & { listens: string[] }, at: Date }>} */
  const out = [];
  for (const album of albums) {
    for (const iso of album.listens) {
      const at = new Date(iso);
      if (!Number.isNaN(at.getTime()) && at.getTime() >= sinceMs) out.push({ album, at });
    }
  }
  out.sort((a, b) => b.at.getTime() - a.at.getTime());
  return out;
}

/** Densest 4-hour window, formatted for the sleeve. */
export function densestWindow(album) {
  const counts = Array(24).fill(0);
  for (const iso of album.listens) {
    const at = new Date(iso);
    if (!Number.isNaN(at.getTime())) counts[at.getHours()] += 1;
  }
  let best = -1;
  let start = 0;
  for (let i = 0; i < 24; i += 1) {
    let s = 0;
    for (let k = 0; k < 4; k += 1) s += counts[(i + k) % 24];
    if (s > best) {
      best = s;
      start = i;
    }
  }
  const end = (start + 3) % 24;
  return `${pad(start)}:00–${pad(end)}:00`;
}

/**
 * @param {Array<{ title: string, dur: number }>} tracks
 * @param {number} p 0–1 across the record
 */
export function trackAt(tracks, p) {
  const list = tracks.length ? tracks : [{ title: "Side A", dur: 180 }];
  const total = list.reduce((s, t) => s + t.dur, 0) || 1;
  const elapsed = clamp(p, 0, 1) * total;
  let acc = 0;
  for (const track of list) {
    const next = acc + track.dur;
    if (elapsed <= next) {
      return { track, total, elapsed, into: elapsed - acc };
    }
    acc = next;
  }
  const track = list[list.length - 1];
  return { track, total, elapsed: total, into: track.dur };
}

/** Position of the favourite track's midpoint, 0–1. */
export function positionOfFavorite(album) {
  const list = album.tracks.length ? album.tracks : [{ title: "Side A", dur: 180 }];
  const total = list.reduce((s, t) => s + t.dur, 0) || 1;
  let acc = 0;
  for (const t of list) {
    if (t.title === album.favorite) return (acc + t.dur * 0.5) / total;
    acc += t.dur;
  }
  return 0.5;
}

/** @param {number} sec */
export function fmtDur(sec) {
  const s = Math.max(0, Math.round(sec));
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
}

/** @param {number} temp */
export function fmtTemp(temp) {
  return `${Math.round(temp)}°`;
}

/** @param {Date} date */
export function isoWeek(date) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const day = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

/** @param {Date} now */
export function weekLabel(now) {
  const start = new Date(now.getTime());
  start.setDate(start.getDate() - 6);
  const fmt = (d) => `${MONTHS[d.getMonth()].slice(0, 3).toUpperCase()} ${d.getDate()}`;
  return `${fmt(start)} – ${fmt(now)}`;
}

/** @param {unknown} value */
export function esc(value) {
  return String(value).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[c]));
}

/**
 * @param {Date} date
 */
export function formatLocal(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:00`;
}

/**
 * @param {string} id
 */
export function hashSeed(id) {
  let h = 0;
  for (let i = 0; i < id.length; i += 1) h = (h * 33 + id.charCodeAt(i)) % 997;
  return 1.5 + (h % 120) / 18;
}
