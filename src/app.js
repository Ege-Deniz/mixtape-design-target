import { tempHex } from "./palette.js";
import {
  band,
  bandLabel,
  densestWindow,
  esc,
  fmtDur,
  fmtTemp,
  hashSeed,
  hottestMonth,
  hourBuckets,
  isoWeek,
  listensSince,
  MONTHS,
  monthBuckets,
  pad,
  peakStamp,
  positionOfFavorite,
  ranked,
  temperature,
  trackAt,
  weekLabel,
} from "./heat.js";
import {
  addAlbum,
  albumById,
  loadState,
  logPlay,
  removeAlbum,
  resetState,
  saveState,
  setFavorite,
  setFeeling,
  setNote,
} from "./store.js";
import { createField } from "./field.js";
import { downloadReceipt, paintReceipt } from "./receipt.js";

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** @type {ReturnType<typeof loadState>} */
let state = loadState();

const ui = {
  hoverId: /** @type {string | null} */ (null),
  hour: /** @type {number | null} */ (null),
  month: /** @type {number | null} */ (null),
  query: "",
  band: "all",
  /** @type {Record<string, number>} */
  scrub: {},
  draft: {
    title: "",
    artist: "",
    year: "2026",
    cover: "",
    note: "",
    favorite: "",
    hour: String(new Date().getHours()),
    feeling: "4",
  },
  error: "",
  finding: false,
  armed: "",
};

const fieldCanvas = document.getElementById("field");
const field = fieldCanvas instanceof HTMLCanvasElement ? createField(fieldCanvas) : null;
const trail = document.createElement("canvas");
trail.width = 320;
trail.height = 200;
const trailCtx = trail.getContext("2d");
const pointer = {
  x: window.innerWidth * 0.62,
  y: window.innerHeight * 0.42,
  px: window.innerWidth * 0.62,
  py: window.innerHeight * 0.42,
};
let warm = 0;
let seed = 4;
let lastFrame = performance.now();
const frameStart = lastFrame;

if (reduce) document.body.classList.add("reduced");
document.body.dataset.art = state.art;

function announce(message) {
  const live = document.getElementById("live");
  if (live) live.textContent = message;
}

function syncTrailButton() {
  const btn = document.getElementById("trail-btn");
  if (!(btn instanceof HTMLButtonElement)) return;
  const on = state.trail && !reduce;
  btn.setAttribute("aria-pressed", on ? "true" : "false");
  btn.textContent = on ? "Trail on" : "Trail off";
  btn.disabled = reduce;
}

function syncNav(name) {
  const current = name === "album" ? "shelf" : name;
  document.querySelectorAll("[data-nav]").forEach((node) => {
    if (!(node instanceof HTMLElement)) return;
    const on = node.dataset.nav === current;
    node.classList.toggle("on", on);
    if (on) node.setAttribute("aria-current", "page");
    else node.removeAttribute("aria-current");
  });
}

function parseHash() {
  const parts = (location.hash || "#/shelf").replace(/^#/, "").split("/").filter(Boolean);
  const name = parts[0] || "shelf";
  const known = ["shelf", "album", "clock", "year", "report", "log"];
  if (!known.includes(name)) return { name: "shelf", id: null };
  return { name, id: parts[1] ? decodeURIComponent(parts[1]) : null };
}

function warmest() {
  return ranked(state.albums)[0]?.album || null;
}

function roomAlbum() {
  if (ui.hoverId) {
    const hovered = albumById(state, ui.hoverId);
    if (hovered) return hovered;
  }
  const route = parseHash();
  if (route.name === "album" && route.id) return albumById(state, route.id) || warmest();
  if (route.name === "clock" && ui.hour != null) {
    const ids = new Set(hourBuckets(state.albums)[ui.hour].map((item) => item.album.id));
    const row = ranked(state.albums).find(({ album }) => ids.has(album.id));
    if (row) return row.album;
  }
  if (route.name === "year" && ui.month != null) {
    const ids = new Set((monthBuckets(state.albums, 2026)[ui.month] || []).map((item) => item.album.id));
    const row = ranked(state.albums).find(({ album }) => ids.has(album.id));
    if (row) return row.album;
  }
  return warmest();
}

function portraitText() {
  if (!state.albums.length) return "Nothing on the shelf yet. The field is waiting for a record.";
  const rows = ranked(state.albums);
  const hot = rows[0];
  const cold = rows[rows.length - 1];
  const month = hottestMonth(monthBuckets(state.albums, 2026));
  const peak = peakStamp(hourBuckets(state.albums));
  const monthLine = month.count
    ? `${month.name} still hasn't cooled`
    : "the year is still quiet";
  return `${hot.album.title} is the warmest thing in the room, at ${fmtTemp(hot.temp)}. ${cold.album.title} has drifted toward ultraviolet. ${monthLine} — the night clock peaks at ${peak.label}.`;
}

function scaleMarkup() {
  const names = ["Night", "Ultraviolet", "Ice", "Heat", "Flare", "White-hot"];
  const cells = [0, 12, 24, 36, 48, 60].map((temp, i) => (
    `<div style="background:${tempHex(temp)}"><span>${temp}°</span><small>${names[i]}</small></div>`
  )).join("");
  return `<div class="scale-bar" role="img" aria-label="Thermal scale, 0 degrees night through 60 degrees white-hot">${cells}</div>
    <p class="scale-note">Colour is a temperature. Cyan and acid are only ever labels.</p>`;
}

/** @param {string} title */
function plate(title) {
  const safe = String(title).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600">
    <defs><linearGradient id="g" x1="0" y1="1" x2="1" y2="0">
      <stop offset="0" stop-color="#12002e"/><stop offset=".45" stop-color="#3b12ff"/>
      <stop offset=".72" stop-color="#ff2d6f"/><stop offset="1" stop-color="#fff4b8"/>
    </linearGradient></defs>
    <rect width="600" height="600" fill="url(#g)"/>
    <circle cx="430" cy="150" r="78" fill="none" stroke="#35e3ff" stroke-width="10"/>
    <circle cx="530" cy="64" r="28" fill="#e9ff3b"/>
    <text x="40" y="520" fill="#12002e" font-family="Georgia, serif" font-size="52" font-style="italic">${safe}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** @param {{ title: string, artist: string, cover: string }} album */
function artSrc(album) {
  return album.cover || plate(album.title);
}

function shelfEntries() {
  let list = ranked(state.albums);
  const q = ui.query.trim().toLowerCase();
  if (q) {
    list = list.filter(({ album }) => `${album.title} ${album.artist} ${album.note}`.toLowerCase().includes(q));
  }
  if (ui.band !== "all") list = list.filter(({ temp }) => band(temp) === ui.band);
  return list;
}

function shelfRows() {
  const list = shelfEntries();
  if (!list.length) {
    const empty = state.albums.length
      ? "Nothing in this band. The heat is elsewhere in the room."
      : "The room is cold.";
    return `<div class="empty paper"><p>${empty}</p><a class="acid-btn" href="#/log">Log a record</a></div>`;
  }
  return list.map(({ album, temp }, index) => {
    const name = band(temp);
    return `<a class="row is-${name}" href="#/album/${encodeURIComponent(album.id)}" data-id="${esc(album.id)}">
      <span class="rank">${pad(index + 1)}</span>
      <span class="thumb"><img crossorigin="anonymous" src="${esc(artSrc(album))}" alt="" data-title="${esc(album.title)}" width="72" height="72"></span>
      <span class="meta"><span class="title">${esc(album.title)}</span><span class="artist">${esc(album.artist)}</span></span>
      <span class="meter" style="--p:${Math.max(0.04, temp / 60).toFixed(3)}" aria-hidden="true"><span></span></span>
      <span class="temp">${fmtTemp(temp)}</span>
      <span class="band-name">${bandLabel(temp)}</span>
    </a>`;
  }).join("");
}

function viewShelf() {
  const bands = [
    ["all", "All"],
    ["white-hot", "White-hot"],
    ["warm", "Still warm"],
    ["cooling", "Cooling"],
    ["night", "Ultraviolet"],
  ];
  const chips = bands.map(([id, label]) => (
    `<button type="button" data-act="band" data-band="${id}" class="${ui.band === id ? "on" : ""}" aria-pressed="${ui.band === id}">${label}</button>`
  )).join("");
  return `<section class="hero">
      <div class="kicker"><span>mixtape° / fig. 01 — the shelf</span><span>a heat map for the records you can't stop playing</span></div>
      <h1 class="wm" aria-label="mixtape">
        <span class="wm-echo wm-a" aria-hidden="true">mixtape</span>
        <span class="wm-echo wm-b" aria-hidden="true">mixtape</span>
        <span class="wm-fill">mixtape</span>
      </h1>
      <p class="tagline">Records leave heat.</p>
      <p class="portrait">${esc(portraitText())}</p>
      ${scaleMarkup()}
    </section>
    <section class="shelf-wrap">
      <div class="tools">
        <label class="search"><span>Search the room</span>
          <input id="q" type="search" autocomplete="off" value="${esc(ui.query)}" placeholder="Title, artist, a line from a note">
        </label>
        <div class="bands" role="group" aria-label="Temperature band">${chips}</div>
        <div class="art-toggle" role="group" aria-label="Artwork">
          <button type="button" data-act="art" data-art="thermal" class="${state.art === "thermal" ? "on" : ""}" aria-pressed="${state.art === "thermal"}">Thermal</button>
          <button type="button" data-act="art" data-art="original" class="${state.art === "original" ? "on" : ""}" aria-pressed="${state.art === "original"}">Original</button>
        </div>
      </div>
      <div class="shelf-head">
        <h2>What's still warm?</h2>
        <p class="shelf-count">${shelfEntries().length} on the shelf · cold records drift ultraviolet</p>
      </div>
      <div class="shelf">${shelfRows()}</div>
    </section>`;
}

function viewAlbum(id) {
  const album = id ? albumById(state, id) : null;
  if (!album) {
    return `<section class="page narrow"><h1 class="display">That record left the room.</h1><p class="lede">It isn't in this browser's diary.</p><a class="acid-btn" href="#/shelf">Back to the shelf</a></section>`;
  }
  const temp = temperature(album);
  if (ui.scrub[album.id] == null) ui.scrub[album.id] = positionOfFavorite(album);
  const p = ui.scrub[album.id];
  const needle = trackAt(album.tracks, p);
  const total = needle.total;
  let acc = 0;
  const ticks = album.tracks.slice(0, -1).map((track) => {
    acc += track.dur;
    return `<i style="left:${(acc / total) * 100}%"></i>`;
  }).join("");
  const tracks = album.tracks.map((track) => (
    `<button type="button" data-act="fav" data-id="${esc(album.id)}" data-track="${esc(track.title)}" class="${track.title === album.favorite ? "on" : ""}">${esc(track.title)}</button>`
  )).join("");
  const armed = ui.armed === `remove:${album.id}`;
  const release = armed
    ? `<button type="button" class="texty danger" data-act="remove-yes" data-id="${esc(album.id)}">Yes — release it</button>`
    : `<button type="button" class="texty" data-act="arm" data-arm="remove:${esc(album.id)}">Release this record</button>`;
  return `<section class="album">
      <div class="kicker"><a href="#/shelf">← Shelf</a><span>fig. 03 — now warming</span><span>played ${album.listens.length}× · mostly ${esc(densestWindow(album))}</span></div>
      <div class="album-grid">
        <div class="sleeve">
          <div class="paper sleeve-card">
            <div class="thumb large"><img crossorigin="anonymous" src="${esc(artSrc(album))}" alt="${esc(album.title)} by ${esc(album.artist)}" data-title="${esc(album.title)}" width="640" height="640"></div>
            <p class="sleeve-cap"><em>${esc(album.title)}</em><span>${esc(album.artist)} · ${album.year}</span></p>
          </div>
          <div class="sticker acid"><b>${fmtTemp(temp)}</b><small>hottest point</small></div>
          <div class="sticker cyan"><b>${esc(album.favorite)}</b><small>the trace</small></div>
        </div>
        <div class="dossier">
          <p class="eyebrow">Now warming · ${bandLabel(temp)}</p>
          <h1 class="display">${esc(album.title)}</h1>
          <p class="byline">${esc(album.artist)} · ${album.year}</p>
          <p class="temp-xl" style="color:${tempHex(temp)}">${fmtTemp(temp)}</p>
          <p class="lede">Hit ${album.feeling}/5. The sleeve cools if you leave it. Logging a play puts the heat back.</p>
          <div class="scrub" data-id="${esc(album.id)}" role="slider" tabindex="0" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(p * 100)}" aria-label="Song heat scrubber">
            <div class="scrub-track">${ticks}<div class="scrub-fill" style="width:${p * 100}%"></div><div class="needle" style="left:${p * 100}%"></div></div>
            <div class="scrub-meta">
              <span>Under the needle</span>
              <strong id="scrub-title">${esc(needle.track.title)}</strong>
              <span id="scrub-time">${fmtDur(needle.elapsed)} / ${fmtDur(needle.total)}</span>
            </div>
          </div>
          <div class="actions">
            <button type="button" class="acid-btn" data-act="warm" data-id="${esc(album.id)}">+ Warm up <small>Log play</small></button>
            <a class="ghost-btn" href="#/log">Log a different record</a>
          </div>
          <label class="paper liner">
            <span class="liner-kicker">Liner note · kept on this machine</span>
            <textarea id="liner" data-id="${esc(album.id)}" maxlength="600">${esc(album.note)}</textarea>
            <span class="liner-foot"><span id="note-count">${album.note.length} / 600</span><span>fades if you don't play it again</span></span>
          </label>
          <div class="faves" role="group" aria-label="Favourite track">${tracks}</div>
          <div class="feel" role="radiogroup" aria-label="How hard it hit">
            ${[1, 2, 3, 4, 5].map((n) => `<button type="button" data-act="feel" data-id="${esc(album.id)}" data-n="${n}" aria-checked="${album.feeling === n}" class="${album.feeling >= n ? "on" : ""}">${n}</button>`).join("")}
            <span>how hard it hit</span>
          </div>
          <div class="quiet">${release}</div>
        </div>
      </div>
    </section>`;
}

function viewClock() {
  const buckets = hourBuckets(state.albums);
  const peak = peakStamp(buckets);
  const buttons = buckets.map((list, hour) => {
    const angle = (hour / 24) * Math.PI * 2 - Math.PI / 2;
    const x = 50 + Math.cos(angle) * 44;
    const y = 50 + Math.sin(angle) * 44;
    return `<button type="button" class="hour-btn ${ui.hour === hour ? "on" : ""}" data-act="hour" data-hour="${hour}" style="left:${x}%;top:${y}%" aria-pressed="${ui.hour === hour}" aria-label="${pad(hour)}:00, ${list.length} listens">${hour}</button>`;
  }).join("");
  let side = "";
  if (ui.hour == null) {
    side = `<p class="lede">Every hour is a temperature. Press one to see which records lived there.</p>
      <p class="peak-copy">Peak is <strong>${peak.label}</strong> · ${peak.count} listens in that hour across the diary.</p>`;
  } else {
    const items = buckets[ui.hour];
    const seen = new Map();
    for (const item of items) seen.set(item.album.id, item.album);
    const albums = [...seen.values()].sort((a, b) => temperature(b) - temperature(a));
    const rows = albums.length
      ? albums.map((album) => `<a class="mini" href="#/album/${encodeURIComponent(album.id)}"><img crossorigin="anonymous" src="${esc(artSrc(album))}" alt="" data-title="${esc(album.title)}" width="56" height="56"><span><strong>${esc(album.title)}</strong><em>${esc(album.artist)} · ${fmtTemp(temperature(album))}</em></span></a>`).join("")
      : `<p class="lede">Nothing logged at ${pad(ui.hour)}:00. The hour stayed night.</p>`;
    side = `<p class="eyebrow">${pad(ui.hour)}:00 · ${items.length} listens</p><div class="mini-list">${rows}</div>`;
  }
  return `<section class="page clock-page">
      <div class="kicker"><span>mixtape° / fig. 04 — the night clock</span><span>a year of listening, read as a disc</span></div>
      <h1 class="display">When the room stays up.</h1>
      <div class="clock-grid">
        <div class="disc">
          <canvas id="disc" aria-hidden="true"></canvas>
          <div class="hub">
            <span class="eyebrow">Night clock</span>
            <p class="hub-time">${peak.label}</p>
            <span class="eyebrow">Peak</span>
          </div>
          ${buttons}
        </div>
        <div class="clock-side">${side}</div>
      </div>
    </section>`;
}

function viewYear() {
  const months = monthBuckets(state.albums, 2026);
  const hot = hottestMonth(months);
  const max = Math.max(1, ...months.map((list) => list.length));
  const headline = hot.count ? `2026 ran hot in ${hot.name}.` : "2026 hasn't been played yet.";
  const cols = months.map((list, index) => {
    const h = Math.max(0.08, list.length / max);
    const temp = (list.length / max) * 60;
    return `<button type="button" class="month ${ui.month === index ? "on" : ""}" data-act="month" data-month="${index}" style="--h:${h.toFixed(3)};--c:${tempHex(temp)}" aria-pressed="${ui.month === index}">
      <span class="bloom"></span>
      <span class="mlabel">${MONTHS[index].slice(0, 3)}</span>
      <span class="mcount">${list.length}</span>
    </button>`;
  }).join("");
  let detail = `<p class="lede">Press a month. The hot spots are listens, not decoration.</p>`;
  if (ui.month != null) {
    const seen = new Map();
    for (const item of months[ui.month]) seen.set(item.album.id, item.album);
    const albums = [...seen.values()].sort((a, b) => temperature(b) - temperature(a));
    const rows = albums.length
      ? albums.map((album) => `<a class="mini" href="#/album/${encodeURIComponent(album.id)}"><img crossorigin="anonymous" src="${esc(artSrc(album))}" alt="" data-title="${esc(album.title)}" width="56" height="56"><span><strong>${esc(album.title)}</strong><em>${esc(album.artist)} · ${months[ui.month].filter((item) => item.album.id === album.id).length}× in ${MONTHS[ui.month]}</em></span></a>`).join("")
      : `<p class="lede">${MONTHS[ui.month]} stayed cool. No listens on the diary.</p>`;
    detail = `<p class="eyebrow">${MONTHS[ui.month]} · ${months[ui.month].length} listens</p><div class="mini-list">${rows}</div>`;
  }
  return `<section class="page">
      <div class="kicker"><span>mixtape° / fig. 05 — the year</span><span>not a library. a thermal camera.</span></div>
      <h1 class="display">${esc(headline)}</h1>
      <p class="lede">${hot.count ? `${hot.count} listens sit in ${hot.name}, more than any other month.` : "Log a listen and the year starts to warm."}</p>
      <div class="year-sky" role="group" aria-label="Months of 2026">${cols}</div>
      <div class="year-detail">${detail}</div>
    </section>`;
}

function receiptModel() {
  const now = new Date();
  const plays = listensSince(state.albums, now.getTime() - 7 * 86400000);
  /** @type {Map<string, { album: any, count: number, latest: Date }>} */
  const grouped = new Map();
  for (const play of plays) {
    const cur = grouped.get(play.album.id) || { album: play.album, count: 0, latest: play.at };
    cur.count += 1;
    if (play.at > cur.latest) cur.latest = play.at;
    grouped.set(play.album.id, cur);
  }
  const rows = [...grouped.values()]
    .sort((a, b) => temperature(b.album) - temperature(a.album))
    .map(({ album, count, latest }) => ({
      title: album.title,
      artist: album.artist,
      detail: `${album.favorite} · ${pad(latest.getHours())}:${pad(latest.getMinutes())} · ${count}×`,
      temp: fmtTemp(temperature(album)),
    }));
  const top = ranked(state.albums)[0];
  return {
    week: pad(isoWeek(now)),
    range: weekLabel(now),
    empty: rows.length === 0,
    rows,
    still: top ? fmtTemp(top.temp) : "—",
    peak: peakStamp(hourBuckets(state.albums)).label,
    plays: plays.length,
  };
}

function viewReport() {
  const model = receiptModel();
  const lines = model.empty
    ? `<p class="receipt-empty">The paper stayed cool.</p><p class="receipt-sub">Nothing logged in the last seven days.</p>`
    : model.rows.map((row) => `<div class="r-row"><div><strong>${esc(row.title)}</strong><em>${esc(row.artist)}</em><span>${esc(row.detail)}</span></div><b>${esc(row.temp)}</b></div>`).join("");
  const armed = ui.armed === "reset";
  const reset = armed
    ? `<button type="button" class="texty danger" data-act="reset-yes">Yes — restore the winter diary</button>`
    : `<button type="button" class="texty" data-act="arm" data-arm="reset">Reset the room to the winter diary</button>`;
  return `<section class="page report-page">
      <div class="kicker"><span>mixtape° / fig. 06 — the receipt</span><span>posters, pressings, paper</span></div>
      <h1 class="display">Print it. Pin it. Let it fade.</h1>
      <p class="lede">Every record you love has a temperature. This is the week, pulled from what you actually logged.</p>
      <div class="report-actions">
        <button type="button" class="acid-btn" data-act="save-png">Save PNG</button>
        <button type="button" class="ghost-btn" data-act="print">Print</button>
      </div>
      <article class="receipt-sheet paper" id="receipt">
        <header>
          <p>MIXTAPE° HEAT REPORT</p>
          <p>WEEK ${esc(model.week)}</p>
          <p>${esc(model.range)}</p>
        </header>
        <div class="r-rule"></div>
        ${lines}
        <div class="r-rule"></div>
        <dl>
          <div><dt>Still warm</dt><dd>${esc(model.still)}</dd></div>
          <div><dt>Peak hour</dt><dd>${esc(model.peak)}</dd></div>
          <div><dt>Plays this week</dt><dd>${model.plays}</dd></div>
        </dl>
        <p class="receipt-fade">fades if you don't play it again.</p>
        <p class="receipt-foot">A heat report is a weekly thermal receipt. You can actually print it.</p>
      </article>
      <div class="quiet">${reset}</div>
    </section>`;
}

function viewLog() {
  const d = ui.draft;
  const feelings = [1, 2, 3, 4, 5].map((n) => (
    `<button type="button" data-act="draft-feel" data-n="${n}" class="${Number(d.feeling) >= n ? "on" : ""}" aria-pressed="${d.feeling === String(n)}">${n}</button>`
  )).join("");
  const preview = d.cover
    ? `<img crossorigin="anonymous" src="${esc(d.cover)}" alt="" data-title="${esc(d.title || "sleeve")}" width="240" height="240">`
    : `<span>No sleeve yet</span>`;
  return `<section class="page log-page">
      <div class="kicker"><span>mixtape° / fig. 07 — the booth</span><span>capture a listen</span></div>
      <h1 class="display">Lay it on the heat.</h1>
      <form class="paper slip" id="log-form">
        <div class="slip-top">
          <div class="slip-cover">${preview}</div>
          <div>
            <label><span>Title</span><input name="title" required maxlength="80" value="${esc(d.title)}" autocomplete="off"></label>
            <label><span>Artist</span><input name="artist" required maxlength="80" value="${esc(d.artist)}" autocomplete="off"></label>
          </div>
        </div>
        <div class="slip-row">
          <label><span>Year</span><input name="year" inputmode="numeric" maxlength="4" value="${esc(d.year)}"></label>
          <label class="hour-label"><span>Hour · <b id="hour-out">${pad(Number(d.hour) || 0)}</b></span>
            <input name="hour" type="range" min="0" max="23" step="1" value="${esc(d.hour)}">
          </label>
        </div>
        <div class="feel" role="group" aria-label="How hard it hit">${feelings}<span>how hard it hit</span></div>
        <label><span>The track that stayed</span><input name="favorite" maxlength="80" value="${esc(d.favorite)}" placeholder="Side A"></label>
        <label><span>Liner note</span><textarea name="note" maxlength="600">${esc(d.note)}</textarea></label>
        <label><span>Cover address · optional</span><input name="cover" type="url" value="${esc(d.cover)}" placeholder="https://"></label>
        ${ui.error ? `<p class="form-error" role="alert">${esc(ui.error)}</p>` : ""}
        <div class="actions">
          <button type="submit" class="acid-btn">Lay it on the heat</button>
          <button type="button" class="ghost-btn" data-act="find-cover" ${ui.finding ? "disabled" : ""}>${ui.finding ? "Looking…" : "Find the sleeve"}</button>
        </div>
      </form>
    </section>`;
}

function view(route) {
  if (route.name === "album") return viewAlbum(route.id);
  if (route.name === "clock") return viewClock();
  if (route.name === "year") return viewYear();
  if (route.name === "report") return viewReport();
  if (route.name === "log") return viewLog();
  return viewShelf();
}

let lastKey = "";
/** @param {boolean} fromRoute */
function render(fromRoute) {
  const route = parseHash();
  const key = `${route.name}/${route.id || ""}`;
  const jumped = key !== lastKey;
  lastKey = key;
  const app = document.getElementById("app");
  if (!app) return;
  document.body.dataset.art = state.art;
  app.innerHTML = view(route);
  syncNav(route.name);
  paintDisc();
  if (jumped) window.scrollTo(0, 0);
  if (jumped && fromRoute) {
    const heading = app.querySelector("h1");
    if (heading instanceof HTMLElement) heading.setAttribute("tabindex", "-1");
  }
}

function paintScrub(id, value) {
  const album = albumById(state, id);
  if (!album) return;
  const p = Math.max(0, Math.min(1, value));
  ui.scrub[id] = p;
  const info = trackAt(album.tracks, p);
  const title = document.getElementById("scrub-title");
  const time = document.getElementById("scrub-time");
  const bar = document.querySelector(".scrub");
  if (title) title.textContent = info.track.title;
  if (time) time.textContent = `${fmtDur(info.elapsed)} / ${fmtDur(info.total)}`;
  const fill = document.querySelector(".scrub-fill");
  const needle = document.querySelector(".needle");
  if (fill instanceof HTMLElement) fill.style.width = `${p * 100}%`;
  if (needle instanceof HTMLElement) needle.style.left = `${p * 100}%`;
  if (bar) bar.setAttribute("aria-valuenow", String(Math.round(p * 100)));
}

function paintDisc() {
  const canvas = document.getElementById("disc");
  if (!(canvas instanceof HTMLCanvasElement)) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const css = canvas.clientWidth || 480;
  const size = Math.max(32, Math.round(css * dpr));
  canvas.width = size;
  canvas.height = size;
  const buckets = hourBuckets(state.albums);
  const counts = buckets.map((list) => list.length);
  const max = Math.max(1, ...counts);
  const cx = size / 2;
  const slices = 144;
  for (let i = 0; i < slices; i += 1) {
    const hourPos = (i / slices) * 24;
    const h0 = Math.floor(hourPos) % 24;
    const h1 = (h0 + 1) % 24;
    const f = hourPos - Math.floor(hourPos);
    const count = counts[h0] * (1 - f) + counts[h1] * f;
    const a0 = (i / slices) * Math.PI * 2 - Math.PI / 2;
    const a1 = ((i + 1) / slices) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(cx, cx);
    ctx.arc(cx, cx, size * 0.5, a0, a1);
    ctx.closePath();
    ctx.fillStyle = tempHex((count / max) * 60);
    ctx.fill();
  }
  ctx.globalCompositeOperation = "destination-in";
  ctx.beginPath();
  ctx.arc(cx, cx, size * 0.5 - 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalCompositeOperation = "source-over";
  if (ui.hour != null) {
    const a0 = (ui.hour / 24) * Math.PI * 2 - Math.PI / 2;
    const a1 = ((ui.hour + 1) / 24) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.arc(cx, cx, size * 0.46, a0, a1);
    ctx.strokeStyle = "#e9ff3b";
    ctx.lineWidth = Math.max(4, size * 0.016);
    ctx.stroke();
  }
}

/** @param {HTMLElement} el */
function onClick(el) {
  const act = el.dataset.act;
  if (!act) return;
  if (act === "band") {
    ui.band = el.dataset.band || "all";
    const shelf = document.querySelector(".shelf");
    const count = document.querySelector(".shelf-count");
    if (shelf) shelf.innerHTML = shelfRows();
    if (count) count.textContent = `${shelfEntries().length} on the shelf · cold records drift ultraviolet`;
    document.querySelectorAll("[data-act='band']").forEach((node) => {
      if (!(node instanceof HTMLElement)) return;
      const on = node.dataset.band === ui.band;
      node.classList.toggle("on", on);
      node.setAttribute("aria-pressed", on ? "true" : "false");
    });
    return;
  }
  if (act === "art") {
    state.art = el.dataset.art === "original" ? "original" : "thermal";
    saveState(state);
    render(false);
    return;
  }
  if (act === "warm") {
    const result = logPlay(state, el.dataset.id || "");
    if (result) {
      announce(`Logged a play. ${fmtTemp(result.from)} rose to ${fmtTemp(result.to)}.`);
      render(false);
    }
    return;
  }
  if (act === "fav") {
    const id = el.dataset.id || "";
    const track = el.dataset.track || "";
    setFavorite(state, id, track);
    const album = albumById(state, id);
    if (album) ui.scrub[id] = positionOfFavorite(album);
    render(false);
    return;
  }
  if (act === "feel") {
    setFeeling(state, el.dataset.id || "", Number(el.dataset.n));
    render(false);
    return;
  }
  if (act === "hour") {
    const hour = Number(el.dataset.hour);
    ui.hour = ui.hour === hour ? null : hour;
    render(false);
    return;
  }
  if (act === "month") {
    const month = Number(el.dataset.month);
    ui.month = ui.month === month ? null : month;
    render(false);
    return;
  }
  if (act === "arm") {
    ui.armed = el.dataset.arm || "";
    render(false);
    return;
  }
  if (act === "remove-yes") {
    removeAlbum(state, el.dataset.id || "");
    ui.armed = "";
    announce("Released from the diary.");
    location.hash = "#/shelf";
    return;
  }
  if (act === "reset-yes") {
    state = resetState();
    ui.armed = "";
    ui.hour = null;
    ui.month = null;
    ui.scrub = {};
    announce("The winter diary is back in the room.");
    render(false);
    return;
  }
  if (act === "draft-feel") {
    ui.draft.feeling = el.dataset.n || "4";
    render(false);
    return;
  }
  if (act === "find-cover") {
    findCover();
    return;
  }
  if (act === "save-png") {
    savePng();
    return;
  }
  if (act === "print") {
    window.print();
  }
}

async function findCover() {
  const title = ui.draft.title.trim();
  const artist = ui.draft.artist.trim();
  if (!title || !artist) {
    ui.error = "Title and artist first — then the sleeve can be found.";
    render(false);
    return;
  }
  ui.finding = true;
  ui.error = "";
  render(false);
  try {
    const q = encodeURIComponent(`${title} ${artist}`);
    const res = await fetch(`https://itunes.apple.com/search?term=${q}&entity=album&limit=8`);
    if (!res.ok) throw new Error("search failed");
    const data = await res.json();
    const results = Array.isArray(data.results) ? data.results : [];
    const hit = results.find((row) => String(row.collectionName || "").toLowerCase().includes(title.toLowerCase().slice(0, 4))) || results[0];
    if (!hit || !hit.artworkUrl100) {
      ui.error = "No sleeve came back. Paste an image address, or leave it and a plate will be printed.";
    } else {
      ui.draft.cover = String(hit.artworkUrl100).replace("100x100bb", "600x600bb");
      ui.error = "";
    }
  } catch {
    ui.error = "The sleeve search didn't answer. You can still log the listen.";
  }
  ui.finding = false;
  render(false);
}

async function savePng() {
  const canvas = document.createElement("canvas");
  if (document.fonts?.ready) {
    try { await document.fonts.ready; } catch { /* draw with fallbacks */ }
  }
  paintReceipt(canvas, receiptModel());
  const ok = await downloadReceipt(canvas);
  announce(ok ? "Heat report saved." : "Could not save the report.");
}

function readDraft(form) {
  /** @type {Array<keyof typeof ui.draft>} */
  const keys = ["title", "artist", "year", "cover", "note", "favorite", "hour"];
  for (const key of keys) {
    const el = form.elements.namedItem(key);
    if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) ui.draft[key] = el.value;
  }
}

function bind() {
  document.body.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const el = target.closest("[data-act]");
    if (el instanceof HTMLElement) onClick(el);
  });
  document.body.addEventListener("input", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    if (target.id === "q" && target instanceof HTMLInputElement) {
      ui.query = target.value;
      const shelf = document.querySelector(".shelf");
      const count = document.querySelector(".shelf-count");
      if (shelf) shelf.innerHTML = shelfRows();
      if (count) count.textContent = `${shelfEntries().length} on the shelf · cold records drift ultraviolet`;
      return;
    }
    if (target.id === "liner" && target instanceof HTMLTextAreaElement) {
      setNote(state, target.dataset.id || "", target.value);
      const count = document.getElementById("note-count");
      if (count) count.textContent = `${target.value.length} / 600`;
      return;
    }
    if (target instanceof HTMLFormElement || target.closest("#log-form")) {
      const form = target.closest("#log-form");
      if (form instanceof HTMLFormElement) readDraft(form);
      if (target instanceof HTMLInputElement && target.name === "hour") {
        const out = document.getElementById("hour-out");
        if (out) out.textContent = pad(Number(target.value) || 0);
      }
    }
  });
  document.body.addEventListener("submit", (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement) || form.id !== "log-form") return;
    event.preventDefault();
    readDraft(form);
    if (!ui.draft.title.trim() || !ui.draft.artist.trim()) {
      ui.error = "A record needs a title and an artist.";
      render(false);
      return;
    }
    const album = addAlbum(state, ui.draft);
    ui.error = "";
    ui.draft = {
      title: "", artist: "", year: "2026", cover: "", note: "", favorite: "",
      hour: String(new Date().getHours()), feeling: "4",
    };
    announce(`${album.title} is on the heat.`);
    location.hash = `#/album/${encodeURIComponent(album.id)}`;
  });
  document.body.addEventListener("pointerover", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const row = target.closest(".row");
    if (row instanceof HTMLElement && row.dataset.id) ui.hoverId = row.dataset.id;
  });
  document.body.addEventListener("pointerout", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const row = target.closest(".row");
    if (!(row instanceof HTMLElement)) return;
    const next = event.relatedTarget instanceof Element ? event.relatedTarget.closest(".row") : null;
    if (!next) ui.hoverId = null;
  });
  document.body.addEventListener("pointerdown", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const bar = target.closest(".scrub");
    if (!(bar instanceof HTMLElement)) return;
    event.preventDefault();
    const id = bar.dataset.id || "";
    const move = (ev) => {
      const rect = bar.getBoundingClientRect();
      const p = rect.width ? (ev.clientX - rect.left) / rect.width : 0;
      paintScrub(id, p);
    };
    move(event);
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
  });
  document.body.addEventListener("keydown", (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement) || !target.classList.contains("scrub")) return;
    const id = target.dataset.id || "";
    const cur = ui.scrub[id] ?? 0;
    if (event.key === "ArrowRight") {
      event.preventDefault();
      paintScrub(id, cur + 0.02);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      paintScrub(id, cur - 0.02);
    }
  });
  document.body.addEventListener("error", (event) => {
    const img = event.target;
    if (!(img instanceof HTMLImageElement) || img.dataset.fallback === "1") return;
    img.dataset.fallback = "1";
    img.src = plate(img.dataset.title || "mixtape");
  }, true);
  window.addEventListener("hashchange", () => render(true));
  window.addEventListener("resize", () => {
    resizeField();
    paintDisc();
  });
  document.getElementById("trail-btn")?.addEventListener("click", () => {
    if (reduce) return;
    state.trail = !state.trail;
    saveState(state);
    syncTrailButton();
  });
}

function resizeField() {
  if (!(fieldCanvas instanceof HTMLCanvasElement)) return;
  const dpr = Math.min(1.5, window.devicePixelRatio || 1);
  const scale = reduce ? 0.55 : 0.78;
  const w = Math.max(1, Math.round(window.innerWidth * dpr * scale));
  const h = Math.max(1, Math.round(window.innerHeight * dpr * scale));
  if (fieldCanvas.width !== w) fieldCanvas.width = w;
  if (fieldCanvas.height !== h) fieldCanvas.height = h;
}

function depositTrail(dt) {
  if (!trailCtx || reduce || !state.trail) return;
  pointer.px += (pointer.x - pointer.px) * Math.min(1, dt * 8);
  pointer.py += (pointer.y - pointer.py) * Math.min(1, dt * 8);
  trailCtx.globalCompositeOperation = "source-over";
  trailCtx.fillStyle = `rgba(0,0,0,${Math.min(1, dt * 1.15)})`;
  trailCtx.fillRect(0, 0, trail.width, trail.height);
  trailCtx.globalCompositeOperation = "lighter";
  const x = (pointer.px / Math.max(1, window.innerWidth)) * trail.width;
  const y = (pointer.py / Math.max(1, window.innerHeight)) * trail.height;
  const glow = trailCtx.createRadialGradient(x, y, 0, x, y, 28);
  glow.addColorStop(0, `rgba(255,255,255,${Math.min(1, dt * 8)})`);
  glow.addColorStop(1, "rgba(255,255,255,0)");
  trailCtx.fillStyle = glow;
  trailCtx.beginPath();
  trailCtx.arc(x, y, 28, 0, Math.PI * 2);
  trailCtx.fill();
}

function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  const album = roomAlbum();
  const temp = album ? temperature(album) : 18;
  const warmTarget = (temp / 60) * 0.36 - 0.16;
  const seedTarget = album ? hashSeed(album.id) : 4.2;
  const glide = reduce ? 1 : 1 - Math.pow(0.025, dt);
  warm += (warmTarget - warm) * glide;
  seed += (seedTarget - seed) * glide * 0.65;
  depositTrail(dt);
  const u = pointer.px / Math.max(1, window.innerWidth);
  const v = 1 - pointer.py / Math.max(1, window.innerHeight);
  const trailOn = state.trail && !reduce;
  field?.draw({
    time: reduce ? 9.5 : (now - frameStart) / 1000,
    warm,
    seed,
    trail: trailOn ? trail : null,
    trailAmt: trailOn ? 0.55 : 0,
    spots: [
      { u: 0.46, v: 0.62, r: 0.38, s: 0.18 + warm * 0.45 },
      { u: 0.74, v: 0.38, r: 0.26, s: 0.08 + warm * 0.2 },
      { u, v, r: 0.09, s: trailOn ? 0.22 : 0 },
      { u: 0.08, v: 0.12, r: 0.3, s: -0.22 },
      { u: 0.92, v: 0.9, r: 0.28, s: -0.16 },
      { u: 0.5, v: 0.08, r: 0.22, s: -0.08 },
    ],
  });
  const readout = document.getElementById("room-temp");
  if (readout) {
    readout.textContent = fmtTemp(temp);
    readout.style.color = tempHex(temp);
  }
  const mark = document.querySelector(".wm");
  if (mark instanceof HTMLElement && !reduce) {
    const dx = pointer.x / Math.max(1, window.innerWidth) - 0.5;
    const dy = pointer.y / Math.max(1, window.innerHeight) - 0.5;
    mark.style.setProperty("--shx", `${dx * 14}px`);
    mark.style.setProperty("--shy", `${dy * 10}px`);
  }
  if (!document.hidden) requestAnimationFrame(frame);
  else hidden = true;
}

let hidden = false;
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && hidden) {
    hidden = false;
    lastFrame = performance.now();
    requestAnimationFrame(frame);
  }
});

window.addEventListener("pointermove", (event) => {
  pointer.x = event.clientX;
  pointer.y = event.clientY;
});

function installGrain() {
  const canvas = document.createElement("canvas");
  canvas.width = 140;
  canvas.height = 140;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const image = ctx.createImageData(140, 140);
  for (let i = 0; i < image.data.length; i += 4) {
    const v = 80 + Math.random() * 140;
    image.data[i] = v;
    image.data[i + 1] = v;
    image.data[i + 2] = v;
    image.data[i + 3] = 255;
  }
  ctx.putImageData(image, 0, 0);
  document.documentElement.style.setProperty("--grain", `url("${canvas.toDataURL()}")`);
}

if (!location.hash) history.replaceState(null, "", "#/shelf");
installGrain();
syncTrailButton();
bind();
resizeField();
render(false);
requestAnimationFrame(frame);
