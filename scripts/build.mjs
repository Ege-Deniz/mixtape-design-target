import { readFileSync, readdirSync } from "node:fs";
import { createSeed } from "../src/store.js";
import { diaryEntries } from "../src/store.js";

const html = readFileSync("index.html", "utf8");
for (const needle of ["src/app.js", "src/styles.css", "Geist", "Newsreader", "JetBrains+Mono", "assets/mark.svg"]) {
  if (!html.includes(needle)) {
    console.error(`index.html is missing ${needle}`);
    process.exit(1);
  }
}

const banned = ["records leave heat", "still warm", "white-hot", "lay it on the heat", "what's still warm", "thermal"];
const files = ["index.html", "README.md", ...readdirSync("src").filter((name) => name.endsWith(".js") || name.endsWith(".css")).map((name) => `src/${name}`)];
for (const file of files) {
  const text = readFileSync(file, "utf8").toLowerCase();
  for (const phrase of banned) {
    if (text.includes(phrase)) {
      console.error(`${file} still contains "${phrase}"`);
      process.exit(1);
    }
  }
}

const albums = createSeed();
if (albums.length < 12) {
  console.error("collection is too small");
  process.exit(1);
}
for (const album of albums) {
  if (!album.cover.startsWith("https://")) {
    console.error(`${album.id} is missing a cover`);
    process.exit(1);
  }
  if (!album.tracks.length || !album.favorite || !album.listens.length) {
    console.error(`${album.id} is missing tracks, a favorite, or listens`);
    process.exit(1);
  }
  if (album.rating < 0.5 || album.rating > 5) {
    console.error(`${album.id} rating out of range`);
    process.exit(1);
  }
}
const entries = diaryEntries(albums);
if (entries.length < 40) {
  console.error("diary is too short", entries.length);
  process.exit(1);
}
console.log(`build ok · ${albums.length} albums · ${entries.length} listens`);
