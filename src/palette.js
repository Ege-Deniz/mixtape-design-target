/** Thermal palette. 0° night → 60° white-hot. Cyan and acid are diagnostic only. */

export const NIGHT = "#12002e";
export const ULTRAVIOLET = "#3b12ff";
export const ICE = "#8ea6ff";
export const HEAT = "#ff2d6f";
export const FLARE = "#ff9a6b";
export const WHITE = "#fff4b8";
export const CYAN = "#35e3ff";
export const ACID = "#e9ff3b";
export const PAPER = "#f4efe4";

/** @type {Array<[number, [number, number, number]]>} */
export const STOPS = [
  [0, [18, 0, 46]],
  [12, [59, 18, 255]],
  [24, [142, 166, 255]],
  [36, [255, 45, 111]],
  [48, [255, 154, 107]],
  [60, [255, 244, 184]],
];

/**
 * @param {number} temp temperature 0–60
 * @returns {[number, number, number]}
 */
export function tempRGB(temp) {
  const t = Math.max(0, Math.min(60, temp));
  let i = 0;
  while (i < STOPS.length - 2 && t > STOPS[i + 1][0]) i += 1;
  const [a, ca] = STOPS[i];
  const [b, cb] = STOPS[i + 1];
  const u = b === a ? 0 : (t - a) / (b - a);
  return [
    Math.round(ca[0] + (cb[0] - ca[0]) * u),
    Math.round(ca[1] + (cb[1] - ca[1]) * u),
    Math.round(ca[2] + (cb[2] - ca[2]) * u),
  ];
}

/** @param {number} temp */
export function tempHex(temp) {
  return `#${tempRGB(temp).map((c) => c.toString(16).padStart(2, "0")).join("")}`;
}

/** @param {number} n */
export function clamp(n, min, max) {
  return Math.max(min, Math.min(max, n));
}
