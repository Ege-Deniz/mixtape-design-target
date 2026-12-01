# mixtape° — records leave heat

A personal listening diary that treats every record as a temperature. Play something and the room warms. Leave it and it drifts toward ultraviolet. The shelf, the night clock, the year, and a weekly thermal receipt are all the same instrument.

![mixtape° shelf](preview/overview.jpg)

## The room

- **What's still warm?** — the collection, ranked from white-hot down to night. Logging a listen raises the temperature. Neglect cools it. Toggle thermal-mapped sleeves and the original art.
- **Now warming** — a full record: diagnostic stickers, a song-heat scrubber, a one-click warm-up, and a torn-paper liner note with a favourite track. Notes stay in this browser.
- **Night clock** — a 24-hour disc. Press an hour and the listens that lived there come forward.
- **2026 ran hot in…** — a year of listens as a thermal skyline. February is the seeded peak. Press a month.
- **Heat report** — a weekly receipt drawn from what you actually logged. Save a PNG or print it. It fades if you don't play it again.
- **Lay it on the heat** — log a new album, optionally pull a sleeve, and drop it straight onto the shelf.

The field behind the interface is a live WebGL thermal volume. It follows the active record, and the pointer can leave a heat trail. If WebGL isn't available it falls back to a painted canvas or a CSS field. `prefers-reduced-motion` holds the field still and turns the trail off.

## Mark

The compact mark is a degree ring: a thermal stroke with an acid dot. It is the favicon, the nav badge, and the word `mixtape°`. The hero wordmark is Fraunces, soft and wonky, with cyan and white-hot afterglow. The old swollen X is gone.

| ° | Name | Hex | Use |
|---|---|---|---|
| 0 | Night | `#12002e` | Coldest |
| 12 | Ultraviolet | `#3b12ff` | Neglected records |
| 24 | Ice | `#8ea6ff` | Cooling |
| 36 | Heat | `#ff2d6f` | Still warm |
| 48 | Flare | `#ff9a6b` | Running hot |
| 60 | White-hot | `#fff4b8` | The peak |
| — | Cyan | `#35e3ff` | Labels only |
| — | Acid | `#e9ff3b` | Labels only |

Type is Fraunces, Newsreader, and JetBrains Mono, loaded from Google Fonts.

## Run it

```bash
npm install
npm run build
npm run lint
npm run typecheck
npm start
# http://localhost:8910
```

No build step is required to open the site. `build` checks that the seeded winter diary still reads the right temperatures and that February is the hot month. The diary itself is `localStorage` under `mixtape-heat-v1`.

## Routes

| Hash | Surface |
|---|---|
| `#/shelf` | What's still warm |
| `#/album/<id>` | Now warming |
| `#/clock` | Night clock |
| `#/year` | The listening year |
| `#/report` | Weekly heat report |
| `#/log` | Lay a record on the heat |
