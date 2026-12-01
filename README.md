# Mixtape

A personal album diary. Sleeves, a listening log, and a place to write a short note.

![Collection](preview/overview.jpg)

## Views

- **Shelf** — the collection as jackets. Move the pointer across a sleeve.
- **Showcase** — one record at a time. Arrow keys, drag, or the wheel.
- **Diary** — listens in order, with the date, rating, favorite track, and note.
- **Album** — sleeve, tracklist, rating, note, and listen dates.
- **Log listen** — add an album or another listen. Stored in this browser.

Light and dark sit in the top bar. Search is ⌘K.

## Run

```bash
npm install
npm run build
npm run lint
npm run typecheck
npm start
```

Open http://localhost:8910. No build step is required to view the site. `build` checks that the seeded collection, covers, and diary are intact.
