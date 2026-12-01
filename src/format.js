/** Quiet formatting for dates, runtimes, and ratings. */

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

/** @param {number} n */
export function pad(n) {
  return String(Math.trunc(Math.abs(n))).padStart(2, "0");
}

/** @param {Date} date */
export function formatLocal(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}:00`;
}

/** @param {string} iso */
export function fmtDate(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/** @param {string} iso */
export function fmtClock(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** @param {number} sec */
export function fmtDur(sec) {
  const s = Math.max(0, Math.round(sec));
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
}

/** @param {Array<{ dur: number }>} tracks */
export function totalSeconds(tracks) {
  return tracks.reduce((sum, track) => sum + track.dur, 0);
}

/** @param {number} rating */
export function ratingLabel(rating) {
  const n = Math.max(0.5, Math.min(5, Math.round(rating * 2) / 2));
  return n.toFixed(1);
}

/** @param {string} iso */
export function dateInputValue(iso) {
  const date = iso ? new Date(iso) : new Date();
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
