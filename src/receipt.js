/** MIXTAPE° HEAT REPORT — painted onto thermal paper, then saved as a PNG. */

/**
 * @typedef {{
 *   week: string, range: string, empty: boolean,
 *   rows: Array<{ title: string, artist: string, detail: string, temp: string }>,
 *   still: string, peak: string, plays: number
 * }} ReceiptModel
 */

/**
 * @param {number} n
 */
function mulberry(n) {
  let a = n | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * @param {HTMLCanvasElement} canvas
 * @param {ReceiptModel} model
 */
export function paintReceipt(canvas, model) {
  const w = 900;
  const h = Math.max(980, 640 + model.rows.length * 118);
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  ctx.fillStyle = "#f3ecdf";
  ctx.fillRect(0, 0, w, h);

  const rand = mulberry(2026);
  const grain = ctx.getImageData(0, 0, w, h);
  for (let i = 0; i < grain.data.length; i += 16) {
    const n = (rand() - 0.5) * 22;
    grain.data[i] = Math.max(0, Math.min(255, grain.data[i] + n));
    grain.data[i + 1] = Math.max(0, Math.min(255, grain.data[i + 1] + n * 0.9));
    grain.data[i + 2] = Math.max(0, Math.min(255, grain.data[i + 2] + n * 0.7));
  }
  ctx.putImageData(grain, 0, 0);

  // A blush of heat along the bottom edge, the way thermal paper warms.
  const blush = ctx.createLinearGradient(0, h * 0.72, 0, h);
  blush.addColorStop(0, "rgba(255, 45, 111, 0)");
  blush.addColorStop(1, "rgba(255, 154, 107, 0.28)");
  ctx.fillStyle = blush;
  ctx.fillRect(0, h * 0.72, w, h * 0.28);

  ctx.globalCompositeOperation = "destination-out";
  for (let x = 36; x < w - 10; x += 40) {
    ctx.beginPath();
    ctx.arc(x, 28, 12, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = "source-over";

  ctx.fillStyle = "#1a0a22";
  ctx.textAlign = "left";
  ctx.font = "700 22px 'JetBrains Mono', ui-monospace, monospace";
  ctx.fillText("MIXTAPE°  HEAT REPORT", 64, 110);
  ctx.font = "400 18px 'JetBrains Mono', ui-monospace, monospace";
  ctx.fillText(`WEEK ${model.week}`, 64, 146);
  ctx.fillText(model.range, 64, 174);

  ctx.strokeStyle = "rgba(26, 10, 34, 0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(64, 204);
  ctx.lineTo(w - 64, 204);
  ctx.stroke();

  let y = 260;
  if (model.empty) {
    ctx.font = "italic 42px Fraunces, Georgia, serif";
    ctx.fillText("The paper stayed cool.", 64, y + 20);
    ctx.font = "400 18px 'JetBrains Mono', ui-monospace, monospace";
    ctx.fillText("NOTHING LOGGED IN THE LAST SEVEN DAYS.", 64, y + 70);
    y += 140;
  } else {
    for (const row of model.rows) {
      ctx.font = "italic 500 40px Fraunces, Georgia, serif";
      ctx.fillText(row.title, 64, y);
      ctx.font = "700 28px Fraunces, Georgia, serif";
      ctx.textAlign = "right";
      ctx.fillText(row.temp, w - 64, y);
      ctx.textAlign = "left";
      ctx.font = "400 16px 'JetBrains Mono', ui-monospace, monospace";
      ctx.fillText(row.artist.toUpperCase(), 64, y + 32);
      ctx.fillText(row.detail.toUpperCase(), 64, y + 56);
      y += 112;
    }
  }

  y += 10;
  ctx.beginPath();
  ctx.moveTo(64, y);
  ctx.lineTo(w - 64, y);
  ctx.stroke();
  y += 48;
  ctx.font = "400 16px 'JetBrains Mono', ui-monospace, monospace";
  const meta = [
    ["STILL WARM", model.still],
    ["PEAK HOUR", model.peak],
    ["PLAYS THIS WEEK", String(model.plays)],
  ];
  for (const [k, v] of meta) {
    ctx.fillText(k, 64, y);
    ctx.textAlign = "right";
    ctx.fillText(v, w - 64, y);
    ctx.textAlign = "left";
    y += 36;
  }

  y += 28;
  ctx.font = "italic 36px Newsreader, Georgia, serif";
  wrap(ctx, "fades if you don't play it again.", 64, y, w - 128, 44);
  y += 120;
  ctx.font = "400 15px 'JetBrains Mono', ui-monospace, monospace";
  wrap(ctx, "A HEAT REPORT IS A WEEKLY THERMAL RECEIPT. PRINT IT. PIN IT. LET IT FADE.", 64, y, w - 128, 24);

  // Halftone along the right margin — the riso bite from the print studies.
  ctx.save();
  ctx.globalAlpha = 0.18;
  ctx.fillStyle = "#ff2d6f";
  for (let yy = 90; yy < h - 40; yy += 7) {
    for (let xx = w - 54; xx < w - 24; xx += 7) {
      ctx.beginPath();
      ctx.arc(xx, yy, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
  return canvas;
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {string} text
 * @param {number} x
 * @param {number} y
 * @param {number} max
 * @param {number} line
 */
function wrap(ctx, text, x, y, max, line) {
  const words = text.split(" ");
  let row = "";
  let yy = y;
  for (const word of words) {
    const trial = row ? `${row} ${word}` : word;
    if (ctx.measureText(trial).width > max && row) {
      ctx.fillText(row, x, yy);
      row = word;
      yy += line;
    } else {
      row = trial;
    }
  }
  if (row) ctx.fillText(row, x, yy);
}

/** @param {HTMLCanvasElement} canvas */
export function downloadReceipt(canvas) {
  return new Promise((resolve) => {
    canvas.toBlob((blob) => {
      if (!blob) {
        resolve(false);
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "mixtape-heat-report.png";
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
      resolve(true);
    }, "image/png");
  });
}
