import { readFileSync } from "node:fs";
import { createSeed, ANCHOR } from "../src/store.js";
import { monthBuckets, hottestMonth, temperature, listensSince } from "../src/heat.js";

const html = readFileSync("index.html", "utf8");
for (const needle of ["src/app.js", "src/styles.css", "Fraunces", "Newsreader", "JetBrains+Mono", "assets/mark.svg"]) {
  if (!html.includes(needle)) {
    console.error(`index.html is missing ${needle}`);
    process.exit(1);
  }
}

const albums = createSeed();
const now = ANCHOR.getTime();
const byId = Object.fromEntries(albums.map((album) => [album.id, album]));
const expect = { voodoo: 52, blonde: 41, untrue: 33, hounds: 9, kida: 19 };
for (const [id, target] of Object.entries(expect)) {
  const temp = temperature(byId[id], now);
  if (Math.abs(temp - target) > 0.75) {
    console.error(`${id} reads ${temp.toFixed(2)}°, expected ${target}°`);
    process.exit(1);
  }
}

for (const album of albums) {
  const temp = temperature(album, now);
  if (temp < 0 || temp > 60) {
    console.error(`${album.id} temperature out of range: ${temp}`);
    process.exit(1);
  }
  if (!album.cover.startsWith("https://")) {
    console.error(`${album.id} is missing a cover`);
    process.exit(1);
  }
}

const months = monthBuckets(albums, 2026);
const hot = hottestMonth(months);
if (hot.name !== "February") {
  console.error("hottest month", hot.name, months.map((list) => list.length).join(","));
  process.exit(1);
}

const week = listensSince(albums, ANCHOR.getTime() - 7 * 86400000);
if (week.length < 4) {
  console.error("seed week is too quiet", week.length);
  process.exit(1);
}

console.log(`build ok · ${albums.length} records · February ${hot.count} listens · week ${week.length}`);
