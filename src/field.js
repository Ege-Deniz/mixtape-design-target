/**
 * Live thermal field.
 * Adapted from the mixtape° reference: a domain-warped heat volume, a pointer
 * trail, and per-record warmth. WebGL when the machine allows it; a canvas of
 * soft thermal blooms when it does not.
 */

import { tempHex } from "./palette.js";

/**
 * @typedef {{ u: number, v: number, r: number, s: number }} Spot
 * @typedef {{
 *   time: number, warm: number, seed: number, spots: Spot[],
 *   trail: HTMLCanvasElement | null, trailAmt: number
 * }} DrawOpts
 */

const VERT = `
attribute vec2 aPos;
void main() {
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG = `
precision mediump float;
uniform vec2 uRes;
uniform float uTime;
uniform float uWarm;
uniform float uSeed;
uniform float uContrast;
uniform float uGrain;
uniform float uDither;
uniform float uVig;
uniform float uScale;
uniform float uTrailAmt;
uniform sampler2D uTrail;
uniform vec4 uSpot0;
uniform vec4 uSpot1;
uniform vec4 uSpot2;
uniform vec4 uSpot3;
uniform vec4 uSpot4;
uniform vec4 uSpot5;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x),
    mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
    u.y
  );
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 5; i++) {
    v += a * noise(p);
    p = p * 2.02 + vec2(1.7, 9.2);
    a *= 0.5;
  }
  return v;
}

vec3 ramp(float t) {
  t = clamp(t, 0.0, 1.0);
  vec3 c0 = vec3(0.0706, 0.0000, 0.1804);
  vec3 c1 = vec3(0.2314, 0.0706, 1.0000);
  vec3 c2 = vec3(0.5569, 0.6510, 1.0000);
  vec3 c3 = vec3(1.0000, 0.1765, 0.4353);
  vec3 c4 = vec3(1.0000, 0.6039, 0.4196);
  vec3 c5 = vec3(1.0000, 0.9569, 0.7216);
  if (t < 0.20) return mix(c0, c1, smoothstep(0.0, 0.20, t));
  if (t < 0.40) return mix(c1, c2, smoothstep(0.20, 0.40, t));
  if (t < 0.60) return mix(c2, c3, smoothstep(0.40, 0.60, t));
  if (t < 0.80) return mix(c3, c4, smoothstep(0.60, 0.80, t));
  return mix(c4, c5, smoothstep(0.80, 1.0, t));
}

float spot(vec4 s, vec2 uv) {
  float d = distance(uv, s.xy);
  return s.w * exp(-pow(d / max(s.z, 0.001), 2.0));
}

void main() {
  vec2 uv = gl_FragCoord.xy / uRes;
  float t = uTime * 0.045;
  vec2 p = uv * uScale + vec2(uSeed, uSeed * 0.37);
  vec2 q = vec2(fbm(p + t), fbm(p + vec2(5.2, 1.3) - t * 0.8));
  vec2 r = vec2(
    fbm(p + 2.15 * q + vec2(1.7, 9.2) + t * 0.35),
    fbm(p + 2.15 * q + vec2(8.3, 2.8) - t * 0.2)
  );
  float f = fbm(p + 2.6 * r);

  f += spot(uSpot0, uv) + spot(uSpot1, uv) + spot(uSpot2, uv);
  f += spot(uSpot3, uv) + spot(uSpot4, uv) + spot(uSpot5, uv);

  float trail = texture2D(uTrail, vec2(uv.x, uv.y)).r;
  f += trail * uTrailAmt;

  f = (f - 0.5) * uContrast + 0.5 + uWarm;
  vec3 col = ramp(f);

  float bayer = hash(floor(gl_FragCoord.xy / 2.0));
  col += (bayer - 0.5) * uDither;
  col += (hash(gl_FragCoord.xy + fract(uTime) * 17.0) - 0.5) * uGrain;

  vec2 centered = uv - 0.5;
  float vig = smoothstep(0.35, 1.15, length(centered * vec2(1.05, 1.15)));
  col *= 1.0 - vig * uVig;

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

/**
 * @param {WebGLRenderingContext} gl
 * @param {number} type
 * @param {string} source
 */
function compile(gl, type, source) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

/**
 * @param {HTMLCanvasElement} canvas
 */
function mountGL(canvas) {
  const gl = canvas.getContext("webgl", {
    alpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    premultipliedAlpha: false,
  });
  if (!gl) return null;
  const vs = compile(gl, gl.VERTEX_SHADER, VERT);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAG);
  if (!vs || !fs) return null;
  const prog = gl.createProgram();
  if (!prog) return null;
  gl.attachShader(prog, vs);
  gl.attachShader(prog, fs);
  gl.bindAttribLocation(prog, 0, "aPos");
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return null;

  const buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  const trailTex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, trailTex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
  const blank = document.createElement("canvas");
  blank.width = 2;
  blank.height = 2;
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, blank);

  const loc = (name) => gl.getUniformLocation(prog, name);
  const spots = ["uSpot0", "uSpot1", "uSpot2", "uSpot3", "uSpot4", "uSpot5"].map(loc);

  return {
    /**
     * @param {DrawOpts} opts
     */
    draw(opts) {
      const spotsIn = opts.spots.slice(0, 6);
      while (spotsIn.length < 6) spotsIn.push({ u: 0, v: 0, r: 0.2, s: 0 });
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(prog);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.enableVertexAttribArray(0);
      gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      gl.uniform2f(loc("uRes"), canvas.width, canvas.height);
      gl.uniform1f(loc("uTime"), opts.time);
      gl.uniform1f(loc("uWarm"), opts.warm);
      gl.uniform1f(loc("uSeed"), opts.seed);
      gl.uniform1f(loc("uContrast"), 1.45);
      gl.uniform1f(loc("uGrain"), 0.07);
      gl.uniform1f(loc("uDither"), 0.045);
      gl.uniform1f(loc("uVig"), 0.28);
      gl.uniform1f(loc("uScale"), 2.35);
      gl.uniform1f(loc("uTrailAmt"), opts.trail && opts.trailAmt ? opts.trailAmt : 0);
      spots.forEach((slot, i) => {
        const s = spotsIn[i];
        gl.uniform4f(slot, s.u, s.v, s.r, s.s);
      });
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, trailTex);
      if (opts.trail) {
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, opts.trail);
      }
      gl.uniform1i(loc("uTrail"), 0);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
  };
}

/**
 * @param {CanvasRenderingContext2D} ctx
 * @param {number} w
 * @param {number} h
 * @param {DrawOpts} opts
 */
function drawFallback(ctx, w, h, opts) {
  ctx.clearRect(0, 0, w, h);
  const base = ctx.createLinearGradient(0, 0, w, h);
  base.addColorStop(0, "#12002e");
  base.addColorStop(0.45, "#3b12ff");
  base.addColorStop(1, "#ff2d6f");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);

  const warmTemp = 30 + opts.warm * 80;
  const blooms = [
    { u: 0.42, v: 0.42, r: 0.48, temp: warmTemp },
    { u: 0.78, v: 0.62, r: 0.36, temp: warmTemp + 10 },
    { u: 0.15, v: 0.75, r: 0.32, temp: 16 },
    { u: 0.7, v: 0.18, r: 0.28, temp: 48 },
  ];
  for (const spot of opts.spots) {
    if (Math.abs(spot.s) < 0.01) continue;
    blooms.push({
      u: spot.u,
      v: 1 - spot.v,
      r: spot.r,
      temp: clampTemp(warmTemp + spot.s * 40),
    });
  }
  for (const b of blooms) {
    const rad = b.r * Math.max(w, h);
    const x = b.u * w;
    const y = b.v * h;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, tempHex(b.temp));
    g.addColorStop(1, "rgba(18,0,46,0)");
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalCompositeOperation = "source-over";
}

/** @param {number} t */
function clampTemp(t) {
  return Math.max(0, Math.min(60, t));
}

/**
 * CSS field used when the canvas cannot be drawn into (no WebGL, and the
 * canvas is already claimed or 2D is unavailable).
 * @param {DrawOpts} opts
 */
function applyCssField(opts) {
  const warm = Math.max(0, Math.min(60, 30 + opts.warm * 80));
  const a = tempHex(Math.max(0, warm - 16));
  const b = tempHex(warm);
  const c = tempHex(Math.min(60, warm + 14));
  const drift = Math.sin(opts.time * 0.3) * 4;
  document.documentElement.style.setProperty(
    "--field",
    `radial-gradient(42% 42% at ${48 + drift}% 40%, ${c}, transparent 70%), radial-gradient(34% 36% at 76% 66%, ${b}, transparent 72%), radial-gradient(28% 30% at 14% 78%, ${a}, transparent 70%), linear-gradient(165deg, #12002e, #3b12ff 42%, #ff2d6f)`,
  );
  document.body.classList.add("css-field");
}

/**
 * @param {HTMLCanvasElement} canvas
 */
export function createField(canvas) {
  const glField = mountGL(canvas);
  if (glField) {
    return {
      gl: true,
      /** @param {DrawOpts} opts */
      draw(opts) { glField.draw(opts); },
    };
  }
  const ctx2d = canvas.getContext("2d");
  if (ctx2d) {
    return {
      gl: false,
      /** @param {DrawOpts} opts */
      draw(opts) { drawFallback(ctx2d, canvas.width, canvas.height, opts); },
    };
  }
  canvas.style.display = "none";
  return {
    gl: false,
    /** @param {DrawOpts} opts */
    draw(opts) { applyCssField(opts); },
  };
}
