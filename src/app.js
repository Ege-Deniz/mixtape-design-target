import { dateInputValue, esc, fmtClock, fmtDate, fmtDur, ratingLabel, totalSeconds } from "./format.js";
import {
  albumById,
  byArtist,
  diaryEntries,
  filterAlbums,
  lastListen,
  loadState,
  logPlay,
  removeAlbum,
  saveListen,
  setFavorite,
  setNote,
  setRating,
} from "./store.js";

const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
/** @type {ReturnType<typeof loadState>} */
let state = loadState();

const ui = {
  query: "",
  panel: false,
  sheet: false,
  /** @type {string | null} */
  sheetAlbum: null,
  showcase: 0,
  /** @type {Record<string, boolean>} */
  spin: {},
  armed: "",
  error: "",
  finding: false,
};

const themeKey = "mixtape-theme";
const storedTheme = (() => {
  try { return localStorage.getItem(themeKey); } catch { return null; }
})();
document.documentElement.dataset.theme = storedTheme === "dark" ? "dark" : "light";

function announce(message) {
  const live = document.getElementById("live");
  if (live) live.textContent = message;
}

function syncChrome(name) {
  document.querySelectorAll("[data-nav]").forEach((node) => {
    if (!(node instanceof HTMLElement)) return;
    const on = node.dataset.nav === name;
    node.classList.toggle("on", on);
    if (on) node.setAttribute("aria-current", "page");
    else node.removeAttribute("aria-current");
  });
  const themeBtn = document.getElementById("theme-btn");
  const dark = document.documentElement.dataset.theme === "dark";
  if (themeBtn) {
    themeBtn.textContent = dark ? "Light" : "Dark";
    themeBtn.setAttribute("aria-label", dark ? "Light" : "Dark");
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", dark ? "#0A0A0B" : "#F6F5F1");
  const input = document.getElementById("q");
  if (input instanceof HTMLInputElement && input.value !== ui.query) input.value = ui.query;
}

function parseHash() {
  const parts = (location.hash || "#/shelf").replace(/^#/, "").split("/").filter(Boolean);
  const name = parts[0] || "shelf";
  if (!["shelf", "showcase", "diary", "album"].includes(name)) return { name: "shelf", id: null };
  return { name, id: parts[1] ? decodeURIComponent(parts[1]) : null };
}

function visibleAlbums() {
  return byArtist(filterAlbums(state.albums, ui.query));
}

/** @param {string} title */
function plate(title) {
  const safe = String(title).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c]));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600"><rect width="600" height="600" fill="#e6e1d8"/><text x="36" y="520" fill="#111" font-family="Inter, sans-serif" font-size="42">${safe}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** @param {{ title: string, cover: string }} album */
function art(album) {
  return album.cover || plate(album.title);
}

/**
 * @param {import("./store.js").Album} album
 * @param {{ open?: boolean, spin?: boolean, caption?: boolean }} [opts]
 */
function vinyl(album, opts = {}) {
  const open = opts.open ? " is-open" : "";
  const spin = opts.spin ? " is-spinning" : "";
  const src = esc(art(album));
  const caption = opts.caption === false ? "" : `<div class="caption"><p>${esc(album.artist)}</p><h3>${esc(album.title)}</h3><p class="mono">${album.year}</p></div>`;
  return `<article class="vinyl-piece${open}${spin}" style="--glow:${esc(album.glow)}" data-id="${esc(album.id)}">
    <div class="sleeve-stage">
      <div class="disc-wrap" aria-hidden="true">
        <div class="disc">
          <div class="disc-sheen"></div>
          <div class="disc-label" style="background-image:url('${src}')"></div>
          <div class="disc-hole"></div>
        </div>
      </div>
      <div class="jacket">
        <img crossorigin="anonymous" src="${src}" alt="" data-title="${esc(album.title)}" data-glow="1" width="640" height="640">
        <span class="jacket-sheen"></span>
        <span class="jacket-edge"></span>
        <span class="spine"></span>
      </div>
    </div>
    ${caption}
  </article>`;
}

function viewShelf() {
  const albums = visibleAlbums();
  const cards = albums.length
    ? albums.map((album) => `<a class="shelf-card" href="#/album/${encodeURIComponent(album.id)}" aria-label="${esc(album.title)}, ${esc(album.artist)}, ${album.year}">${vinyl(album)}</a>`).join("")
    : `<p class="empty">No albums</p>`;
  return `<section class="page shelf-page">
    <header class="page-head"><h1>Collection</h1><p class="count">${albums.length} albums</p></header>
    <div class="shelf-grid">${cards}</div>
  </section>`;
}

function viewShowcase() {
  const albums = visibleAlbums();
  if (!albums.length) {
    return `<section class="page"><header class="page-head"><h1>Showcase</h1></header><p class="empty">No albums</p></section>`;
  }
  ui.showcase = ((ui.showcase % albums.length) + albums.length) % albums.length;
  const slides = albums.map((album, index) => {
    let offset = index - ui.showcase;
    if (offset > albums.length / 2) offset -= albums.length;
    if (offset < -albums.length / 2) offset += albums.length;
    if (Math.abs(offset) > 2) return "";
    const center = offset === 0;
    return `<button type="button" class="slide" data-act="focus" data-index="${index}" data-offset="${offset}" aria-label="${esc(album.title)}">${vinyl(album, { open: center, spin: center && ui.spin[album.id], caption: false })}</button>`;
  }).join("");
  const current = albums[ui.showcase];
  return `<section class="showcase">
    <div class="carousel" id="carousel">${slides}</div>
    <div class="showcase-caption">
      <p>${esc(current.artist)}</p>
      <h1>${esc(current.title)}</h1>
      <p class="mono">${current.year} · ${ratingLabel(current.rating)}</p>
    </div>
    <div class="showcase-nav">
      <button type="button" data-act="prev" aria-label="Previous">Prev</button>
      <button type="button" data-act="next" aria-label="Next">Next</button>
      <a href="#/album/${encodeURIComponent(current.id)}">Open</a>
    </div>
  </section>`;
}

function viewDiary() {
  const rows = diaryEntries(visibleAlbums());
  const items = rows.length
    ? rows.map(({ album, at }) => `<li>
      <a class="diary-row" href="#/album/${encodeURIComponent(album.id)}">
        <span class="diary-thumb"><img crossorigin="anonymous" src="${esc(art(album))}" alt="" data-title="${esc(album.title)}" width="72" height="72"></span>
        <span class="diary-copy">
          <time class="mono" datetime="${esc(at)}">${esc(fmtDate(at))} · ${esc(fmtClock(at))}</time>
          <strong>${esc(album.title)}</strong>
          <em>${esc(album.artist)}</em>
          ${album.note ? `<span class="note">${esc(album.note)}</span>` : ""}
        </span>
        <span class="diary-side">
          <span class="mono">${ratingLabel(album.rating)}</span>
          <span class="badge">${esc(album.favorite)}</span>
        </span>
      </a>
    </li>`).join("")
    : `<p class="empty">No listens</p>`;
  return `<section class="page diary-page">
    <header class="page-head"><h1>Diary</h1><p class="count">${rows.length} listens</p></header>
    <ol class="diary">${items}</ol>
  </section>`;
}

function viewAlbum(id) {
  const album = id ? albumById(state, id) : null;
  if (!album) {
    return `<section class="page"><h1>Album</h1><p class="empty">Not in the collection.</p><a class="text-link" href="#/shelf">Collection</a></section>`;
  }
  const spinning = Boolean(ui.spin[album.id]);
  const seconds = totalSeconds(album.tracks);
  const tracks = album.tracks.map((track, index) => {
    const on = track.title === album.favorite;
    return `<button type="button" class="track${on ? " on" : ""}" data-act="fav" data-id="${esc(album.id)}" data-track="${esc(track.title)}" aria-pressed="${on}">
      <span class="mono">${String(index + 1).padStart(2, "0")}</span>
      <span>${esc(track.title)}</span>
      ${on ? `<span class="badge">Favorite</span>` : `<span></span>`}
      <span class="mono">${fmtDur(track.dur)}</span>
    </button>`;
  }).join("");
  const listens = album.listens.slice().sort().reverse().map((iso) => `<li class="mono">${esc(fmtDate(iso))} · ${esc(fmtClock(iso))}</li>`).join("");
  const armed = ui.armed === album.id;
  const remove = armed
    ? `<button type="button" class="text-btn" data-act="remove" data-id="${esc(album.id)}">Remove this album</button>`
    : `<button type="button" class="text-btn" data-act="arm" data-id="${esc(album.id)}">Remove</button>`;
  return `<section class="detail">
    <a class="text-link back" href="#/shelf">Collection</a>
    <div class="detail-stage" style="--glow:${esc(album.glow)}">
      ${vinyl(album, { open: true, spin: spinning, caption: false })}
    </div>
    <div class="detail-copy">
      <p class="artist">${esc(album.artist)}</p>
      <h1>${esc(album.title)}</h1>
      <p class="mono meta-line">${album.year} · ${album.tracks.length} tracks · ${fmtDur(seconds)} · ${ratingLabel(album.rating)}</p>
      <p class="meta-line">${album.listens.length} listens${lastListen(album) ? ` · ${esc(fmtDate(lastListen(album)))}` : ""}</p>
      <div class="detail-actions">
        <button type="button" data-act="spin" data-id="${esc(album.id)}">${spinning ? "Stop" : "Spin"}</button>
        <button type="button" data-act="quick-log" data-id="${esc(album.id)}">Log listen</button>
      </div>
      <label class="rating-field">Rating
        <input type="range" min="1" max="10" step="1" value="${Math.round(album.rating * 2)}" data-act="rate" data-id="${esc(album.id)}" aria-valuetext="${ratingLabel(album.rating)}">
        <span class="mono" id="rating-out">${ratingLabel(album.rating)}</span>
      </label>
      <h2>Tracks</h2>
      <div class="tracks">${tracks}</div>
      <h2>Note</h2>
      <textarea id="note" data-id="${esc(album.id)}" maxlength="400" rows="4">${esc(album.note)}</textarea>
      <h2>Listens</h2>
      <ul class="listen-list">${listens}</ul>
      <div class="quiet">${remove}</div>
    </div>
  </section>`;
}

function view(route) {
  if (route.name === "album") return viewAlbum(route.id);
  if (route.name === "showcase") return viewShowcase();
  if (route.name === "diary") return viewDiary();
  return viewShelf();
}

function renderSheet() {
  const root = document.getElementById("sheet-root");
  if (!root) return;
  if (!ui.sheet) {
    root.innerHTML = "";
    return;
  }
  const album = ui.sheetAlbum ? albumById(state, ui.sheetAlbum) : null;
  const today = dateInputValue("");
  const title = album ? album.title : "";
  const artist = album ? album.artist : "";
  const year = album ? String(album.year) : "2026";
  const note = album ? album.note : "";
  const favorite = album ? album.favorite : "";
  const rating = album ? String(album.rating) : "4";
  const cover = album ? album.cover : "";
  root.innerHTML = `<div class="sheet-backdrop" data-act="close-sheet"></div>
    <form class="sheet" id="log-form">
      <header><h2>${album ? "Log listen" : "Log listen"}</h2><button type="button" data-act="close-sheet">Close</button></header>
      ${album ? `<p class="sheet-album">${esc(album.title)}<span>${esc(album.artist)}</span></p><input type="hidden" name="albumId" value="${esc(album.id)}">` : ""}
      <label>Title<input name="title" required maxlength="80" value="${esc(title)}" ${album ? "readonly" : ""} autocomplete="off"></label>
      <label>Artist<input name="artist" required maxlength="80" value="${esc(artist)}" ${album ? "readonly" : ""} autocomplete="off"></label>
      <div class="sheet-row">
        <label>Year<input name="year" inputmode="numeric" maxlength="4" value="${esc(year)}" ${album ? "readonly" : ""}></label>
        <label>Date<input name="when" type="date" value="${today}" required></label>
      </div>
      <label>Rating
        <input name="rating" type="range" min="0.5" max="5" step="0.5" value="${esc(rating)}">
        <span class="mono" id="sheet-rating">${ratingLabel(Number(rating))}</span>
      </label>
      <label>Favorite track<input name="favorite" maxlength="80" value="${esc(favorite)}"></label>
      <label>Note<textarea name="note" maxlength="400" rows="3">${esc(note)}</textarea></label>
      ${album ? "" : `<label>Cover<input name="cover" type="url" value="${esc(cover)}" placeholder="https://"></label>`}
      ${ui.error ? `<p class="form-error" role="alert">${esc(ui.error)}</p>` : ""}
      <div class="sheet-actions">
        <button type="submit" class="solid">Save</button>
        ${album ? "" : `<button type="button" data-act="find-cover" ${ui.finding ? "disabled" : ""}>${ui.finding ? "Searching" : "Find cover"}</button>`}
      </div>
    </form>`;
  const form = document.getElementById("log-form");
  if (form) requestAnimationFrame(() => form.classList.add("open"));
  const backdrop = root.querySelector(".sheet-backdrop");
  if (backdrop) requestAnimationFrame(() => backdrop.classList.add("open"));
}

let lastKey = "";
/** @param {boolean} [routeChange] */
function render(routeChange) {
  const route = parseHash();
  const key = `${route.name}/${route.id || ""}`;
  const jumped = key !== lastKey;
  lastKey = key;
  const app = document.getElementById("app");
  if (app) app.innerHTML = view(route);
  syncChrome(route.name === "album" ? "shelf" : route.name);
  renderSearchPanel();
  paintGlows();
  if (jumped && routeChange) window.scrollTo(0, 0);
}

function renderSearchPanel() {
  const panel = document.getElementById("search-panel");
  if (!(panel instanceof HTMLElement)) return;
  if (!ui.panel || !ui.query.trim()) {
    panel.hidden = true;
    panel.innerHTML = "";
    return;
  }
  const matches = filterAlbums(state.albums, ui.query).slice(0, 8);
  panel.hidden = false;
  panel.innerHTML = matches.length
    ? matches.map((album) => `<a href="#/album/${encodeURIComponent(album.id)}">${esc(album.title)}<span>${esc(album.artist)}</span></a>`).join("")
    : `<p>No albums</p>`;
}

function paintGlows() {
  document.querySelectorAll("img[data-glow]").forEach((node) => {
    if (!(node instanceof HTMLImageElement)) return;
    const piece = node.closest(".vinyl-piece");
    if (!(piece instanceof HTMLElement)) return;
    const apply = () => {
      if (!node.naturalWidth) return;
      const canvas = document.createElement("canvas");
      canvas.width = 8;
      canvas.height = 8;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;
      try {
        ctx.drawImage(node, 0, 0, 8, 8);
        const data = ctx.getImageData(0, 0, 8, 8).data;
        let r = 0;
        let g = 0;
        let b = 0;
        const count = data.length / 4;
        for (let i = 0; i < data.length; i += 4) {
          r += data[i];
          g += data[i + 1];
          b += data[i + 2];
        }
        piece.style.setProperty("--glow", `rgb(${Math.round(r / count)}, ${Math.round(g / count)}, ${Math.round(b / count)})`);
      } catch {
        /* remote cover blocked the sample; the seed color remains */
      }
    };
    if (node.complete) apply();
    else node.addEventListener("load", apply, { once: true });
  });
}

function shiftShowcase(delta) {
  const albums = visibleAlbums();
  if (!albums.length) return;
  ui.showcase = (ui.showcase + delta + albums.length) % albums.length;
  render(false);
}

function openSheet(albumId) {
  ui.sheet = true;
  ui.sheetAlbum = albumId;
  ui.error = "";
  renderSheet();
}

function closeSheet() {
  ui.sheet = false;
  ui.sheetAlbum = null;
  ui.error = "";
  renderSheet();
}

/** @param {HTMLElement} el */
function onClick(el) {
  const act = el.dataset.act;
  if (!act) return;
  if (act === "prev") shiftShowcase(-1);
  if (act === "next") shiftShowcase(1);
  if (act === "focus") {
    const index = Number(el.dataset.index);
    const albums = visibleAlbums();
    if (index === ui.showcase && albums[index]) {
      go(`#/album/${encodeURIComponent(albums[index].id)}`);
      return;
    }
    ui.showcase = index;
    render(false);
  }
  if (act === "spin") {
    const id = el.dataset.id || "";
    ui.spin[id] = !ui.spin[id];
    render(false);
  }
  if (act === "quick-log") {
    openSheet(el.dataset.id || null);
  }
  if (act === "fav") {
    setFavorite(state, el.dataset.id || "", el.dataset.track || "");
    render(false);
  }
  if (act === "arm") {
    ui.armed = el.dataset.id || "";
    render(false);
  }
  if (act === "remove") {
    removeAlbum(state, el.dataset.id || "");
    ui.armed = "";
    announce("Removed.");
    location.hash = "#/shelf";
  }
  if (act === "close-sheet") closeSheet();
  if (act === "find-cover") findCover();
}

async function findCover() {
  const form = document.getElementById("log-form");
  if (!(form instanceof HTMLFormElement)) return;
  const title = String(new FormData(form).get("title") || "").trim();
  const artist = String(new FormData(form).get("artist") || "").trim();
  if (!title || !artist) {
    ui.error = "Title and artist required.";
    renderSheet();
    return;
  }
  ui.finding = true;
  ui.error = "";
  renderSheet();
  try {
    const res = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(`${title} ${artist}`)}&entity=album&limit=6`);
    if (!res.ok) throw new Error("search");
    const data = await res.json();
    const results = Array.isArray(data.results) ? data.results : [];
    const hit = results.find((row) => String(row.collectionName || "").toLowerCase().includes(title.toLowerCase().slice(0, 4))) || results[0];
    const cover = hit && hit.artworkUrl100 ? String(hit.artworkUrl100).replace("100x100bb", "600x600bb") : "";
    ui.finding = false;
    renderSheet();
    const input = document.querySelector("#log-form input[name='cover']");
    const titleInput = document.querySelector("#log-form input[name='title']");
    const artistInput = document.querySelector("#log-form input[name='artist']");
    if (input instanceof HTMLInputElement) input.value = cover;
    if (titleInput instanceof HTMLInputElement) titleInput.value = title;
    if (artistInput instanceof HTMLInputElement) artistInput.value = artist;
    if (!cover) ui.error = "No cover found.";
  } catch {
    ui.finding = false;
    ui.error = "Cover search failed.";
    renderSheet();
  }
}

function toggleTheme(event) {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  const apply = () => {
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem(themeKey, next); } catch { /* ignore */ }
    syncChrome(parseHash().name === "album" ? "shelf" : parseHash().name);
  };
  const reduced = reduce || !document.startViewTransition;
  if (reduced) {
    apply();
    return;
  }
  document.documentElement.dataset.vt = "theme";
  const x = event instanceof MouseEvent ? event.clientX : window.innerWidth - 80;
  const y = event instanceof MouseEvent ? event.clientY : 40;
  const transition = document.startViewTransition(apply);
  transition.ready.then(() => {
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
    document.documentElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
      { duration: 520, easing: "cubic-bezier(.22,.8,.2,1)", pseudoElement: "::view-transition-new(root)" },
    );
  }).catch(() => {});
  transition.finished.finally(() => { delete document.documentElement.dataset.vt; });
}

function go(hash) {
  const apply = () => { location.hash = hash; };
  if (reduce || !document.startViewTransition) {
    apply();
    return;
  }
  document.documentElement.dataset.vt = "route";
  const transition = document.startViewTransition(() => {
    apply();
    render(true);
  });
  transition.finished.finally(() => { delete document.documentElement.dataset.vt; });
}

/** @param {HTMLFormElement} form */
function readFields(form) {
  const draft = { title: "", artist: "", year: "", cover: "", note: "", favorite: "", rating: "4", when: "", albumId: "" };
  for (const name of /** @type {Array<keyof typeof draft>} */ (Object.keys(draft))) {
    const el = form.elements.namedItem(name);
    if (el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement) draft[name] = el.value;
  }
  return draft;
}

function bind() {
  document.body.addEventListener("click", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const link = target.closest("a[href^='#/']");
    if (link instanceof HTMLAnchorElement && !event.metaKey && !event.ctrlKey && !event.shiftKey && event.button === 0) {
      event.preventDefault();
      ui.panel = false;
      go(link.getAttribute("href") || "#/shelf");
      return;
    }
    const el = target.closest("[data-act]");
    if (el instanceof HTMLElement) onClick(el);
  });
  document.body.addEventListener("input", (event) => {
    const target = event.target;
    if (target instanceof HTMLInputElement && target.id === "q") {
      ui.query = target.value;
      ui.panel = true;
      ui.showcase = 0;
      render(false);
      target.focus();
      return;
    }
    if (target instanceof HTMLTextAreaElement && target.id === "note") {
      setNote(state, target.dataset.id || "", target.value);
      return;
    }
    if (target instanceof HTMLInputElement && target.dataset.act === "rate") {
      const rating = Number(target.value) / 2;
      setRating(state, target.dataset.id || "", rating);
      const out = document.getElementById("rating-out");
      if (out) out.textContent = ratingLabel(rating);
      const meta = document.querySelector(".meta-line");
      if (meta) {
        const album = albumById(state, target.dataset.id || "");
        if (album) meta.textContent = `${album.year} · ${album.tracks.length} tracks · ${fmtDur(totalSeconds(album.tracks))} · ${ratingLabel(album.rating)}`;
      }
      return;
    }
    if (target instanceof HTMLInputElement && target.name === "rating") {
      const out = document.getElementById("sheet-rating");
      if (out) out.textContent = ratingLabel(Number(target.value));
    }
  });
  document.body.addEventListener("submit", (event) => {
    const form = event.target;
    if (!(form instanceof HTMLFormElement)) return;
    if (form.id === "search-form") {
      event.preventDefault();
      const first = filterAlbums(state.albums, ui.query)[0];
      if (first) go(`#/album/${encodeURIComponent(first.id)}`);
      return;
    }
    if (form.id !== "log-form") return;
    event.preventDefault();
    const draft = readFields(form);
    if (!draft.title.trim() || !draft.artist.trim()) {
      ui.error = "Title and artist required.";
      renderSheet();
      return;
    }
    const album = saveListen(state, draft);
    if (!album) {
      ui.error = "Could not save.";
      renderSheet();
      return;
    }
    closeSheet();
    announce("Saved.");
    go(`#/album/${encodeURIComponent(album.id)}`);
  });
  document.body.addEventListener("pointermove", (event) => {
    if (!window.matchMedia("(hover: hover)").matches) return;
    const target = event.target;
    if (!(target instanceof Element)) return;
    const piece = target.closest(".vinyl-piece");
    if (!(piece instanceof HTMLElement)) return;
    const rect = piece.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - 0.5;
    const y = (event.clientY - rect.top) / rect.height - 0.5;
    piece.style.setProperty("--rx", `${(-y * 6).toFixed(2)}deg`);
    piece.style.setProperty("--ry", `${(x * 8).toFixed(2)}deg`);
    piece.style.setProperty("--gx", `${50 + x * 36}%`);
    piece.style.setProperty("--gy", `${36 + y * 28}%`);
  });
  document.body.addEventListener("pointerout", (event) => {
    const target = event.target;
    if (!(target instanceof Element)) return;
    const piece = target.closest(".vinyl-piece");
    if (!(piece instanceof HTMLElement)) return;
    const next = event.relatedTarget instanceof Element ? event.relatedTarget.closest(".vinyl-piece") : null;
    if (next === piece) return;
    piece.style.setProperty("--rx", "0deg");
    piece.style.setProperty("--ry", "0deg");
  });
  document.body.addEventListener("keydown", (event) => {
    const key = event.key.toLowerCase();
    if ((event.metaKey || event.ctrlKey) && key === "k") {
      event.preventDefault();
      const input = document.getElementById("q");
      if (input instanceof HTMLInputElement) {
        input.focus();
        input.select();
        ui.panel = true;
        renderSearchPanel();
      }
      return;
    }
    if (event.key === "Escape") {
      if (ui.sheet) closeSheet();
      else if (ui.panel) {
        ui.panel = false;
        renderSearchPanel();
      }
      return;
    }
    const typing = event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement;
    if (typing || parseHash().name !== "showcase") return;
    if (event.key === "ArrowRight") shiftShowcase(1);
    if (event.key === "ArrowLeft") shiftShowcase(-1);
  });
  const carouselWheel = (event) => {
    const carousel = document.getElementById("carousel");
    if (!carousel || !(event.target instanceof Node) || !carousel.contains(event.target)) return;
    event.preventDefault();
    const now = Date.now();
    if (now - carouselWheel.last < 520) return;
    const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
    if (Math.abs(delta) < 8) return;
    carouselWheel.last = now;
    shiftShowcase(delta > 0 ? 1 : -1);
  };
  carouselWheel.last = 0;
  document.addEventListener("wheel", carouselWheel, { passive: false });

  let drag = /** @type {{ x: number, y: number } | null} */ (null);
  document.body.addEventListener("pointerdown", (event) => {
    const carousel = document.getElementById("carousel");
    if (!carousel || !(event.target instanceof Node) || !carousel.contains(event.target)) return;
    if (event.target instanceof Element && event.target.closest("a, button")) return;
    drag = { x: event.clientX, y: event.clientY };
  });
  document.body.addEventListener("pointerup", (event) => {
    if (!drag) return;
    const dx = event.clientX - drag.x;
    drag = null;
    if (Math.abs(dx) > 48) shiftShowcase(dx < 0 ? 1 : -1);
  });

  document.getElementById("theme-btn")?.addEventListener("click", toggleTheme);
  document.getElementById("log-btn")?.addEventListener("click", () => openSheet(null));
  document.getElementById("q")?.addEventListener("focus", () => {
    ui.panel = true;
    renderSearchPanel();
  });
  document.body.addEventListener("error", (event) => {
    const img = event.target;
    if (!(img instanceof HTMLImageElement) || img.dataset.fallback === "1") return;
    img.dataset.fallback = "1";
    img.src = plate(img.dataset.title || "Album");
  }, true);
  window.addEventListener("hashchange", () => {
    if (document.documentElement.dataset.vt === "route") return;
    render(true);
  });
}

if (!location.hash) history.replaceState(null, "", "#/shelf");
bind();
syncChrome("shelf");
render(false);
