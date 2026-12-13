// Pixel-exact canvas primitives. Everything is filled with integer rects so the art
// stays crisp: no anti-aliased paths anywhere.

export function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  const ctx = c.getContext("2d", { willReadFrequently: false });
  ctx.imageSmoothingEnabled = false;
  return { c, ctx };
}

// Scanline polygon fill sampled at pixel centres. With 2:1 edges this produces the
// classic two-pixel iso staircase.
export function fillPoly(ctx, pts, color) {
  if (color) ctx.fillStyle = color;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of pts) {
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }
  const y0 = Math.floor(minY);
  const y1 = Math.ceil(maxY);
  const n = pts.length;
  const xs = [];
  for (let y = y0; y < y1; y++) {
    const sy = y + 0.5;
    xs.length = 0;
    for (let i = 0; i < n; i++) {
      const a = pts[i];
      const b = pts[(i + 1) % n];
      if ((a.y <= sy && b.y > sy) || (b.y <= sy && a.y > sy)) {
        xs.push(a.x + ((sy - a.y) * (b.x - a.x)) / (b.y - a.y));
      }
    }
    xs.sort((m, k) => m - k);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const xa = Math.round(xs[i]);
      const xb = Math.round(xs[i + 1]);
      if (xb > xa) ctx.fillRect(xa, y, xb - xa, 1);
    }
  }
}

export function px(ctx, x, y, color, w = 1, h = 1) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), w, h);
}

// Bresenham line, optionally dashed (dash = [on, off]).
export function line(ctx, x0, y0, x1, y1, color, dash) {
  x0 = Math.round(x0);
  y0 = Math.round(y0);
  x1 = Math.round(x1);
  y1 = Math.round(y1);
  ctx.fillStyle = color;
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;
  let i = 0;
  for (;;) {
    if (!dash || i % (dash[0] + dash[1]) < dash[0]) ctx.fillRect(x0, y0, 1, 1);
    i++;
    if (x0 === x1 && y0 === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      x0 += sx;
    }
    if (e2 <= dx) {
      err += dx;
      y0 += sy;
    }
  }
}

// Iso line along a 2:1 slope: exactly two pixels across per pixel down.
export function isoLine(ctx, x, y, len, dir, color, dash) {
  // dir: +1 down-right, -1 down-left (moving right for +1 means x increases)
  ctx.fillStyle = color;
  for (let i = 0; i < len; i++) {
    if (dash && i % (dash[0] + dash[1]) >= dash[0]) continue;
    ctx.fillRect(Math.round(x + i * dir), Math.round(y + Math.floor(i / 2)), 1, 1);
  }
}

export function fillEllipse(ctx, cx, cy, rx, ry, color) {
  ctx.fillStyle = color;
  for (let y = -ry; y <= ry; y++) {
    const t = 1 - (y * y) / (ry * ry + 0.0001);
    if (t < 0) continue;
    const half = Math.round(rx * Math.sqrt(t));
    ctx.fillRect(Math.round(cx - half), Math.round(cy + y), half * 2 + 1, 1);
  }
}

// ── colour helpers ────────────────────────────────────────────────
export function hexToRgb(hex) {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/./g, "$&$&") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex([r, g, b]) {
  const c = (v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0");
  return `#${c(r)}${c(g)}${c(b)}`;
}

export function mix(a, b, t) {
  const A = hexToRgb(a);
  const B = hexToRgb(b);
  return rgbToHex([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t]);
}

export const shade = (hex, amt) => (amt >= 0 ? mix(hex, "#ffffff", amt) : mix(hex, "#000000", -amt));

export function desaturate(hex, t) {
  const [r, g, b] = hexToRgb(hex);
  const l = r * 0.3 + g * 0.59 + b * 0.11;
  return rgbToHex([r + (l - r) * t, g + (l - g) * t, b + (l - b) * t]);
}

export function rgba(hex, a) {
  const [r, g, b] = hexToRgb(hex);
  return `rgba(${r},${g},${b},${a})`;
}

// Deterministic RNG so the city looks the same on every visit.
export function rng(seed) {
  let s = typeof seed === "string" ? hashStr(seed) : seed >>> 0;
  return () => {
    s |= 0;
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashStr(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

// 1px silhouette outline of a canvas' opaque pixels, in `color`. Returned canvas is
// 2px larger in each dimension (offset by -1,-1).
export function outlineOf(src, color) {
  const w = src.width;
  const h = src.height;
  const data = src.getContext("2d").getImageData(0, 0, w, h).data;
  const { c, ctx } = makeCanvas(w + 2, h + 2);
  ctx.fillStyle = color;
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && data[(y * w + x) * 4 + 3] > 40;
  for (let y = -1; y <= h; y++) {
    for (let x = -1; x <= w; x++) {
      if (solid(x, y)) continue;
      if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) {
        ctx.fillRect(x + 1, y + 1, 1, 1);
      }
    }
  }
  return c;
}
