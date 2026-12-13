// Small props: trees, lamps, vehicles, fountain, boat, cat, light glows.
// Each returns { canvas, ax, ay }: the anchor pixel that sits on the prop's ground point.
import { C } from "./palette.js";
import { fillEllipse, fillPoly, line, makeCanvas, px, rng, shade, hexToRgb } from "./pixel.js";

export function treeRound(variant) {
  const r = rng(`tree${variant}`);
  const big = variant % 3;
  const R = 7 + big * 2;
  const { c, ctx } = makeCanvas(R * 2 + 6, R * 2 + 16);
  const ax = R + 3;
  const ay = c.height - 3;
  fillEllipse(ctx, ax + 2, ay, R - 2, 3, "rgba(3,8,16,0.45)");
  px(ctx, ax - 1, ay - 9, C.trunk, 2, 9);
  px(ctx, ax, ay - 9, shade(C.trunk, -0.3), 1, 9);
  const cy = ay - 9 - R + 2;
  fillEllipse(ctx, ax, cy, R, R - 1, C.leaf[2]);
  fillEllipse(ctx, ax - 1, cy - 1, R - 2, R - 3, C.leaf[0]);
  fillEllipse(ctx, ax - 3, cy - 3, Math.max(2, R - 5), Math.max(2, R - 6), C.leaf[1]);
  for (let i = 0; i < 14; i++) {
    const a = r() * Math.PI * 2;
    const d = r() * (R - 2);
    px(ctx, ax + Math.cos(a) * d, cy + Math.sin(a) * d, r() < 0.5 ? C.leaf[3] : C.leaf[2]);
  }
  return { canvas: c, ax, ay };
}

export function treePine(variant) {
  const H = 20 + variant * 5;
  const { c, ctx } = makeCanvas(20, H + 8);
  const ax = 10;
  const ay = c.height - 3;
  fillEllipse(ctx, ax + 2, ay, 6, 2, "rgba(3,8,16,0.45)");
  px(ctx, ax - 1, ay - 5, C.trunk, 2, 5);
  for (let tier = 0; tier < 3; tier++) {
    const top = ay - 5 - H + tier * (H / 4);
    const hh = H / 2.2;
    const w = 4 + tier * 2;
    fillPoly(ctx, [{ x: ax, y: top }, { x: ax + w + 1, y: top + hh }, { x: ax - w, y: top + hh }], C.pine[0]);
    fillPoly(ctx, [{ x: ax, y: top }, { x: ax + w + 1, y: top + hh }, { x: ax + 1, y: top + hh }], C.pine[2]);
    px(ctx, ax - 2, top + hh - 2, C.pine[1], 2, 1);
  }
  return { canvas: c, ax, ay };
}

export function bush() {
  const { c, ctx } = makeCanvas(14, 10);
  fillEllipse(ctx, 7, 6, 6, 3, C.leaf[2]);
  fillEllipse(ctx, 6, 5, 4, 2, C.leaf[0]);
  px(ctx, 4, 4, C.leaf[3]);
  px(ctx, 9, 5, "#C98A5A");
  return { canvas: c, ax: 7, ay: 8 };
}

export function lamp() {
  const { c, ctx } = makeCanvas(12, 30);
  const ax = 4;
  const ay = 28;
  px(ctx, ax - 1, ay - 1, shade(C.pole, -0.3), 3, 2);
  px(ctx, ax, ay - 22, C.pole, 1, 22);
  px(ctx, ax, ay - 23, C.pole, 5, 1);
  px(ctx, ax + 3, ay - 22, "#2B3747", 3, 1);
  px(ctx, ax + 3, ay - 21, C.litHot, 3, 1);
  return { canvas: c, ax, ay, light: { x: ax + 4, y: ay - 20 } };
}

export function bench(axis) {
  const { c, ctx } = makeCanvas(16, 10);
  const pts =
    axis === "x"
      ? [{ x: 2, y: 3 }, { x: 12, y: 8 }, { x: 10, y: 9 }, { x: 0, y: 4 }]
      : [{ x: 13, y: 3 }, { x: 3, y: 8 }, { x: 5, y: 9 }, { x: 15, y: 4 }];
  fillPoly(ctx, pts, "#5A4632");
  fillPoly(ctx, pts.map((p) => ({ x: p.x, y: p.y - 2 })), "#7A6045");
  px(ctx, axis === "x" ? 2 : 12, 5, "#2B2420", 1, 3);
  px(ctx, axis === "x" ? 11 : 4, 8, "#2B2420", 1, 2);
  return { canvas: c, ax: 8, ay: 8 };
}

export function fountain() {
  const { c, ctx } = makeCanvas(60, 44);
  const ax = 30;
  const ay = 32;
  fillEllipse(ctx, ax, ay, 26, 12, "#33475F");
  fillEllipse(ctx, ax, ay - 3, 26, 12, "#4A607A");
  fillEllipse(ctx, ax, ay - 3, 22, 10, C.water);
  fillEllipse(ctx, ax - 4, ay - 5, 12, 4, C.waterLight);
  px(ctx, ax - 3, ay - 18, "#4A607A", 6, 15);
  px(ctx, ax + 1, ay - 18, "#33475F", 2, 15);
  fillEllipse(ctx, ax, ay - 18, 8, 3, "#4A607A");
  fillEllipse(ctx, ax, ay - 18, 6, 2, C.water);
  return { canvas: c, ax, ay, spout: { x: ax, y: ay - 22 } };
}

export function boat() {
  const { c, ctx } = makeCanvas(22, 16);
  fillPoly(ctx, [{ x: 1, y: 10 }, { x: 18, y: 10 }, { x: 15, y: 14 }, { x: 4, y: 14 }], "#6B4A33");
  fillPoly(ctx, [{ x: 1, y: 10 }, { x: 18, y: 10 }, { x: 17, y: 11 }, { x: 2, y: 11 }], "#8A6545");
  px(ctx, 9, 1, "#9A8B78", 1, 9);
  fillPoly(ctx, [{ x: 10, y: 2 }, { x: 16, y: 9 }, { x: 10, y: 9 }], "#D9CBB0");
  px(ctx, 5, 9, C.lit, 1, 1);
  return { canvas: c, ax: 10, ay: 13 };
}

export function cat() {
  const { c, ctx } = makeCanvas(12, 9);
  const k = "#0A0E14";
  px(ctx, 2, 3, k, 6, 4); // body
  px(ctx, 7, 1, k, 3, 3); // head
  px(ctx, 7, 0, k, 1, 1); // ears
  px(ctx, 9, 0, k, 1, 1);
  px(ctx, 1, 1, k, 1, 3); // tail
  px(ctx, 2, 7, k, 1, 1);
  px(ctx, 6, 7, k, 1, 1);
  px(ctx, 8, 2, C.accent, 1, 1); // eyes
  px(ctx, 9, 2, C.accent, 1, 1);
  return { canvas: c, ax: 5, ay: 7 };
}

export function stake() {
  const { c, ctx } = makeCanvas(10, 12);
  px(ctx, 4, 3, "#8A6A45", 1, 7);
  px(ctx, 4, 2, C.accent, 3, 2);
  fillPoly(ctx, [{ x: 1, y: 11 }, { x: 4, y: 7 }, { x: 7, y: 11 }], C.hazard);
  px(ctx, 3, 9, "#F4E4D0", 3, 1);
  return { canvas: c, ax: 4, ay: 10 };
}

// Cars: a small iso box. dir is the screen direction of travel: NE, SE, SW, NW.
export function car(color, dir) {
  const { c, ctx } = makeCanvas(26, 20);
  const ox = 13;
  const oy = 12;
  const alongX = dir === "SE" || dir === "NW";
  const L = 0.42;
  const Wd = 0.24;
  const w = alongX ? L : Wd;
  const d = alongX ? Wd : L;
  const P = (x, y, z) => ({ x: ox + (x - y) * 32, y: oy + (x + y) * 16 - z });
  const x0 = -w / 2;
  const y0 = -d / 2;
  const box = (bx, by, bw, bd, z, h, top, left, right) => {
    fillPoly(ctx, [P(bx, by + bd, z + h), P(bx + bw, by + bd, z + h), P(bx + bw, by + bd, z), P(bx, by + bd, z)], left);
    fillPoly(ctx, [P(bx + bw, by, z + h), P(bx + bw, by + bd, z + h), P(bx + bw, by + bd, z), P(bx + bw, by, z)], right);
    fillPoly(ctx, [P(bx, by, z + h), P(bx + bw, by, z + h), P(bx + bw, by + bd, z + h), P(bx, by + bd, z + h)], top);
  };
  fillPoly(ctx, [P(x0, y0, 0), P(x0 + w + 0.06, y0, 0), P(x0 + w + 0.06, y0 + d + 0.06, 0), P(x0, y0 + d + 0.06, 0)], "rgba(3,8,16,0.5)");
  box(x0, y0, w, d, 1, 4, shade(color, 0.1), color, shade(color, -0.35));
  const cw = alongX ? w * 0.55 : w * 0.8;
  const cd = alongX ? d * 0.8 : d * 0.55;
  box(x0 + (w - cw) / 2, y0 + (d - cd) / 2, cw, cd, 5, 3, shade(color, 0.05), "#23354C", "#16243A");
  // lights on the visible end
  const front = dir === "SE" || dir === "SW";
  const lightCol = front ? C.litHot : "#FF4A3A";
  if (alongX) {
    const a = P(x0 + w, y0 + 0.04, 3);
    const b = P(x0 + w, y0 + d - 0.04, 3);
    px(ctx, a.x, a.y, lightCol);
    px(ctx, b.x, b.y, lightCol);
  } else {
    const a = P(x0 + 0.04, y0 + d, 3);
    const b = P(x0 + w - 0.04, y0 + d, 3);
    px(ctx, a.x, a.y, lightCol);
    px(ctx, b.x, b.y, lightCol);
  }
  void line;
  return { canvas: c, ax: ox, ay: oy };
}

// Light glows: stepped (dithered) rather than smooth gradients, to match the pixel art.
export function glowPool(color = C.warm, rx = 30, ry = 15) {
  const { c, ctx } = makeCanvas(rx * 2 + 2, ry * 2 + 2);
  const [r, g, b] = hexToRgb(color);
  const steps = [
    [1.0, 0.04],
    [0.72, 0.06],
    [0.45, 0.08],
  ];
  for (const [s, a] of steps) fillEllipse(ctx, rx + 1, ry + 1, Math.round(rx * s), Math.round(ry * s), `rgba(${r},${g},${b},${a})`);
  return { canvas: c, ax: rx + 1, ay: ry + 1 };
}

export function glowDot(color = C.warm, R = 5) {
  const { c, ctx } = makeCanvas(R * 2 + 1, R * 2 + 1);
  const [r, g, b] = hexToRgb(color);
  fillEllipse(ctx, R, R, R, R, `rgba(${r},${g},${b},0.14)`);
  fillEllipse(ctx, R, R, Math.ceil(R / 2), Math.ceil(R / 2), `rgba(${r},${g},${b},0.35)`);
  px(ctx, R, R, color);
  return { canvas: c, ax: R, ay: R };
}

export function pixelDot(color, w = 1, h = 1) {
  const { c, ctx } = makeCanvas(w, h);
  px(ctx, 0, 0, color, w, h);
  return { canvas: c, ax: 0, ay: 0 };
}

export function starfield(w = 256, h = 256) {
  const { c, ctx } = makeCanvas(w, h);
  const r = rng("stars");
  for (let i = 0; i < 60; i++) {
    const v = r();
    px(ctx, r() * w, r() * h, v < 0.1 ? "#A8C4D9" : v < 0.4 ? "#3A5068" : "#24364B");
  }
  return { canvas: c, ax: 0, ay: 0 };
}

export function selectionRing(w, d) {
  // a footprint diamond outline, slightly larger than the building
  const W = w + 0.3;
  const D = d + 0.3;
  const { c, ctx } = makeCanvas((W + D) * 32 + 4, (W + D) * 16 + 4);
  const P = (x, y) => ({ x: 2 + (D + x - y) * 32, y: 2 + (x + y) * 16 });
  const pts = [P(0, 0), P(W, 0), P(W, D), P(0, D)];
  for (let i = 0; i < 4; i++) line(ctx, pts[i].x, pts[i].y, pts[(i + 1) % 4].x, pts[(i + 1) % 4].y, C.accent, [4, 2]);
  const anchor = P(0.15, 0.15);
  return { canvas: c, ax: anchor.x, ay: anchor.y };
}

// ── harbour ───────────────────────────────────────────────────────
// A tiny iso box painter for multi-part props. Grid units for x/y, pixels for z.
function isoPainter(ctx, ox, oy) {
  const P = (x, y, z = 0) => ({ x: ox + (x - y) * 32, y: oy + (x + y) * 16 - z });
  const box = (x, y, w, d, z, h, top, left, right) => {
    fillPoly(ctx, [P(x, y + d, z + h), P(x + w, y + d, z + h), P(x + w, y + d, z), P(x, y + d, z)], left);
    fillPoly(ctx, [P(x + w, y, z + h), P(x + w, y + d, z + h), P(x + w, y + d, z), P(x + w, y, z)], right);
    fillPoly(ctx, [P(x, y, z + h), P(x + w, y, z + h), P(x + w, y + d, z + h), P(x, y + d, z + h)], top);
  };
  return { P, box };
}

const tri = (c) => [shade(c, 0.12), c, shade(c, -0.35)];
const CONTAINER = ["#8E3B3B", "#3E6A8E", "#C98A3A", "#4F7A5A", "#7A5A8C", "#8A96A4"];
const FWD = { SE: [1, 0], NW: [-1, 0], SW: [0, 1], NE: [0, -1] };

/** Ships: kind cargo | ferry | sail. dir is the screen heading. */
export function ship(kind, dir, wake = true) {
  const { c, ctx } = makeCanvas(150, 110);
  const ox = 75;
  const oy = 70;
  const { P, box } = isoPainter(ctx, ox, oy);
  const [fx, fy] = FWD[dir];
  const alongX = fx !== 0;
  const s = fx || fy;
  // ship-space (u along the hull, bow positive; v across) -> grid rect
  const parts = [];
  const sb = (u0, u1, v0, v1, z, h, col) => {
    const a = alongX ? [u0 * s, v0] : [v0, u0 * s];
    const b = alongX ? [u1 * s, v1] : [v1, u1 * s];
    parts.push({ x: Math.min(a[0], b[0]), y: Math.min(a[1], b[1]), w: Math.abs(b[0] - a[0]), d: Math.abs(b[1] - a[1]), z, h, col });
  };
  const at = (u, v, z) => P(alongX ? u * s : v, alongX ? v : u * s, z);
  const spec = { cargo: [1.9, 0.5], ferry: [1.4, 0.46], sail: [0.7, 0.24] }[kind];
  const [L, W] = spec;
  const r = rng(`ship:${kind}`);

  // wake behind the stern
  if (wake) {
    for (let i = 0; i < 26; i++) {
      const u = -L / 2 - 0.05 - r() * 0.7;
      const spread = (-u - L / 2) * 0.5 + 0.05;
      const p = at(u, (r() - 0.5) * 2 * spread, 0);
      px(ctx, p.x, p.y, r() < 0.5 ? "#4F86AE" : "#2E5A80", r() < 0.3 ? 2 : 1, 1);
    }
  }
  // shadow / hull
  const hullCol = kind === "ferry" ? "#B9C3CE" : kind === "sail" ? "#D8D0C0" : "#2B3340";
  fillPoly(ctx, [at(-L / 2, -W / 2, 0), at(L / 2, -W / 2, 0), at(L / 2 + 0.12, 0, 0), at(L / 2, W / 2, 0), at(-L / 2, W / 2, 0)].map((p) => ({ x: p.x + 2, y: p.y + 1 })), "rgba(3,8,16,0.5)");
  const hullH = kind === "sail" ? 3 : 7;
  sb(-L / 2, L / 2, -W / 2, W / 2, 0, kind === "sail" ? 1 : 3, kind === "cargo" ? "#6B2A2A" : "#22303F");
  sb(-L / 2, L / 2, -W / 2, W / 2, kind === "sail" ? 1 : 3, hullH - (kind === "sail" ? 1 : 3), hullCol);
  // a pointed bow: a narrower block past the hull's end
  sb(L / 2, L / 2 + 0.1, -W / 4, W / 4, 0, hullH, hullCol);

  if (kind === "cargo") {
    for (let u = -0.45; u < 0.8; u += 0.22) {
      for (const v of [-0.22, 0.0]) {
        const h = r() < 0.3 ? 4 : 8;
        sb(u, u + 0.2, v, v + 0.21, hullH, h, CONTAINER[Math.floor(r() * CONTAINER.length)]);
      }
    }
    sb(-L / 2 + 0.05, -L / 2 + 0.38, -W / 2 + 0.06, W / 2 - 0.06, hullH, 16, "#A9B3BE");
    sb(-L / 2 + 0.1, -L / 2 + 0.22, -0.06, 0.06, hullH + 16, 7, "#B5532F");
  } else if (kind === "ferry") {
    sb(-L / 2 + 0.1, L / 2 - 0.25, -W / 2 + 0.05, W / 2 - 0.05, hullH, 7, "#CDD5DE");
    sb(-L / 2 + 0.25, L / 2 - 0.45, -W / 2 + 0.1, W / 2 - 0.1, hullH + 7, 6, "#CDD5DE");
    sb(-0.05, 0.08, -0.06, 0.06, hullH + 13, 6, "#B5532F");
  }

  parts.sort((a, b) => a.z - b.z || a.x + a.w + a.y + a.d - (b.x + b.w + b.y + b.d));
  for (const p of parts) {
    const [t, l, rt] = tri(p.col);
    box(p.x, p.y, p.w, p.d, p.z, p.h, t, l, rt);
  }

  // lit windows along the visible sides
  if (kind !== "sail") {
    const rows = kind === "ferry" ? [hullH + 3, hullH + 10] : [hullH + 5, hullH + 10];
    const u0 = kind === "ferry" ? -L / 2 + 0.15 : -L / 2 + 0.08;
    const u1 = kind === "ferry" ? L / 2 - 0.3 : -L / 2 + 0.35;
    for (const z of rows) {
      for (let u = u0; u < u1; u += 0.07) {
        const side = alongX ? (s > 0 ? W / 2 - 0.05 : W / 2 - 0.05) : W / 2 - 0.05;
        const p = alongX ? at(u, side, z) : P(side, u * s, z);
        if (r() < 0.7) px(ctx, p.x, p.y, C.lit);
      }
    }
  } else {
    // mast and sail
    const m = at(0, 0, hullH);
    line(ctx, m.x, m.y, m.x, m.y - 22, "#9A8B78");
    const tip = { x: m.x, y: m.y - 21 };
    const boom = at(-0.28, 0, hullH + 2);
    fillPoly(ctx, [tip, { x: m.x, y: m.y - 2 }, { x: boom.x, y: boom.y }], "#D9D0BE");
    fillPoly(ctx, [tip, { x: m.x, y: m.y - 2 }, { x: m.x + (boom.x > m.x ? 2 : -2), y: m.y - 4 }], "#B9B0A0");
  }

  // navigation lights: masthead (white) at the bow, a warm stern light
  const bow = at(L / 2 - 0.05, 0, hullH + (kind === "cargo" ? 10 : 6));
  px(ctx, bow.x, bow.y, "#F4F1E8");
  const stern = at(-L / 2 + 0.02, 0, hullH + 2);
  px(ctx, stern.x, stern.y, C.warm);
  return { canvas: c, ax: ox, ay: oy, light: bow };
}

/** Ship-to-shore gantry crane, boom pointing toward `dir` (screen heading). */
export function gantry(dir) {
  const { c, ctx } = makeCanvas(200, 150);
  const ox = 100;
  const oy = 110;
  const { P, box } = isoPainter(ctx, ox, oy);
  const [fx, fy] = FWD[dir];
  const parts = [];
  const add = (x, y, w, d, z, h, col) => parts.push({ x, y, w, d, z, h, col });
  const col = "#B5532F";
  for (const lx of [-0.42, 0.34]) for (const ly of [-0.42, 0.34]) add(lx, ly, 0.08, 0.08, 0, 44, col);
  add(-0.42, -0.42, 0.84, 0.08, 36, 5, col);
  add(-0.42, 0.34, 0.84, 0.08, 36, 5, col);
  // boom and back-reach
  const len = 2.3;
  const back = 0.7;
  if (fx) add(fx > 0 ? -back : -len, -0.06, len + back, 0.12, 44, 4, "#C9663A");
  else add(-0.06, fy > 0 ? -back : -len, 0.12, len + back, 44, 4, "#C9663A");
  add(-0.25, -0.25, 0.5, 0.5, 48, 9, "#3A4656"); // machinery house
  parts.sort((a, b) => a.z - b.z || a.x + a.w + a.y + a.d - (b.x + b.w + b.y + b.d));
  fillPoly(ctx, [P(-0.45, -0.45), P(0.45, -0.45), P(0.5, 0.5), P(-0.45, 0.45)], "rgba(3,8,16,0.35)");
  for (const p of parts) {
    const [t, l, rt] = tri(p.col);
    box(p.x, p.y, p.w, p.d, p.z, p.h, t, l, rt);
  }
  // cable and spreader hanging over the water
  const tip = P(fx * (len - 0.4), fy * (len - 0.4), 44);
  line(ctx, tip.x, tip.y, tip.x, tip.y + 26, "#4B5563");
  px(ctx, tip.x - 3, tip.y + 26, "#D9A441", 7, 2);
  const end = P(fx * len, fy * len, 48);
  return { canvas: c, ax: ox, ay: oy, light: end };
}

/** A stack of shipping containers. axis is the long side in screen-grid terms. */
export function containers(axis, variant, stack) {
  const { c, ctx } = makeCanvas(64, 60);
  const ox = 32;
  const oy = 42;
  const { P, box } = isoPainter(ctx, ox, oy);
  const r = rng(`cont:${variant}:${stack}`);
  const w = axis === "x" ? 0.72 : 0.34;
  const d = axis === "x" ? 0.34 : 0.72;
  fillPoly(ctx, [P(-w / 2, -d / 2), P(w / 2 + 0.06, -d / 2), P(w / 2 + 0.06, d / 2 + 0.06), P(-w / 2, d / 2 + 0.06)], "rgba(3,8,16,0.45)");
  for (let i = 0; i < stack; i++) {
    const col = CONTAINER[Math.floor(r() * CONTAINER.length)];
    const [t, l, rt] = tri(shade(col, -0.25));
    box(-w / 2, -d / 2, w, d, i * 7, 7, t, l, rt);
    // corrugation on the long visible face
    const n = 8;
    for (let k = 1; k < n; k++) {
      const a = axis === "x" ? P(-w / 2 + (w * k) / n, d / 2, i * 7 + 1) : P(w / 2, -d / 2 + (d * k) / n, i * 7 + 1);
      px(ctx, a.x, a.y - 5, shade(col, -0.45), 1, 5);
    }
  }
  return { canvas: c, ax: ox, ay: oy };
}

export function lighthouse() {
  const { c, ctx } = makeCanvas(40, 96);
  const ax = 20;
  const ay = 86;
  // rocks
  fillEllipse(ctx, ax + 1, ay, 15, 6, "#262C35");
  fillEllipse(ctx, ax - 2, ay - 1, 11, 4, "#323A45");
  // tapered tower with red and white bands, lit from the left
  const H = 58;
  for (let z = 0; z < H; z++) {
    const r = Math.round(8 - z * 0.06);
    const band = Math.floor(z / 10) % 2 === 0;
    const light = band ? "#D9D2C6" : "#9E3B32";
    const dark = band ? "#8E8A84" : "#64241F";
    ctx.fillStyle = light;
    ctx.fillRect(ax - r, ay - 4 - z, r + 1, 1);
    ctx.fillStyle = dark;
    ctx.fillRect(ax + 1, ay - 4 - z, r, 1);
  }
  const top = ay - 4 - H;
  px(ctx, ax - 7, top, "#2B2F36", 15, 2); // gallery
  px(ctx, ax - 4, top - 8, "#FFD9A0", 9, 8); // lantern
  px(ctx, ax, top - 8, "#FFB86B", 4, 8);
  px(ctx, ax - 3, top - 7, "#FFF1D6", 2, 3);
  fillPoly(ctx, [{ x: ax - 5, y: top - 8 }, { x: ax + 5, y: top - 8 }, { x: ax, y: top - 14 }], "#64241F");
  px(ctx, ax - 2, ay - 18, C.lit, 2, 3); // a lit window
  return { canvas: c, ax, ay, light: { x: ax, y: top - 4 } };
}

// ── the funfair, and other secrets ──────────────────────────────────
const FAIR = ["#FF873E", "#E8EDF4", "#A8C4D9", "#FFB86B", "#B5532F", "#6A8CAF"];

/**
 * Ferris wheel standing in the iso plane along `axis` ("x": runs screen down-right).
 * `frame` of `frames` turns the wheel by one step of its 8-fold symmetry.
 */
export function ferrisWheel(axis, frame, frames = 6) {
  const { c, ctx } = makeCanvas(120, 140);
  const ax = 60;
  const ay = 122;
  const sx = axis === "x" ? 1 : -1;
  const RT = 1.15; // radius along the ground, in tiles
  const RZ = 44; // vertical radius in pixels
  const HUB = 54;
  const at = (a, rScale = 1) => {
    const d = Math.cos(a) * RT * rScale;
    return { x: ax + sx * d * 32, y: ay + d * 16 - HUB - Math.sin(a) * RZ * rScale };
  };
  const hub = at(0, 0);
  // shadow and the base
  fillEllipse(ctx, ax, ay, 30, 9, "rgba(3,8,16,0.4)");
  fillPoly(ctx, [{ x: ax - 14, y: ay - 2 }, { x: ax + 14, y: ay - 2 }, { x: ax + 10, y: ay + 3 }, { x: ax - 10, y: ay + 3 }], "#3A4656");
  // A-frame legs from each side up to the hub
  for (const k of [-1, 1]) {
    const foot = { x: ax + sx * k * 0.75 * 32, y: ay + k * 0.75 * 16 };
    line(ctx, foot.x, foot.y, hub.x, hub.y, "#8E99A8");
    line(ctx, foot.x + 1, foot.y, hub.x + 1, hub.y, "#5C6878");
  }
  const turn = (frame / frames) * (Math.PI / 4);
  // spokes and rim
  for (let i = 0; i < 8; i++) {
    const p = at(turn + (i * Math.PI) / 4);
    line(ctx, hub.x, hub.y, p.x, p.y, "#6E7B8C");
  }
  for (let i = 0; i < 64; i++) {
    const p = at((i / 64) * Math.PI * 2);
    const q = at(((i + 1) / 64) * Math.PI * 2);
    line(ctx, Math.round(p.x), Math.round(p.y), Math.round(q.x), Math.round(q.y), "#C9D2DC");
    // rim lights chase around the wheel
    if ((i + frame * 2) % 8 === 0) px(ctx, Math.round(p.x), Math.round(p.y), "#FFD9A0", 2, 2);
  }
  px(ctx, hub.x - 2, hub.y - 2, "#E8EDF4", 4, 4);
  // gondolas hang below the rim, always upright
  for (let i = 0; i < 8; i++) {
    const p = at(turn + (i * Math.PI) / 4 + Math.PI / 8);
    const col = FAIR[i % FAIR.length];
    px(ctx, Math.round(p.x), Math.round(p.y), "#8E99A8", 1, 2);
    px(ctx, Math.round(p.x) - 3, Math.round(p.y) + 2, col, 7, 4);
    px(ctx, Math.round(p.x) - 3, Math.round(p.y) + 5, shade(col, -0.35), 7, 1);
    px(ctx, Math.round(p.x) - 1, Math.round(p.y) + 3, C.lit, 2, 1);
  }
  return { canvas: c, ax, ay };
}

/** Carousel: striped tent roof, chasing lights, horses on the turn. */
export function carousel(frame) {
  const { c, ctx } = makeCanvas(64, 64);
  const ax = 32;
  const ay = 50;
  fillEllipse(ctx, ax + 2, ay + 1, 25, 10, "rgba(3,8,16,0.45)");
  // platform
  fillEllipse(ctx, ax, ay, 24, 10, "#5C4836");
  fillEllipse(ctx, ax, ay - 2, 24, 10, "#8A6545");
  // poles and horses around the ring; the back half first
  const pts = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2 + (frame / 4) * ((Math.PI * 2) / 10);
    pts.push({ x: ax + Math.cos(a) * 18, y: ay - 2 + Math.sin(a) * 7, i });
  }
  pts.sort((p, q) => p.y - q.y);
  px(ctx, ax - 1, ay - 26, "#C9D2DC", 3, 24); // centre column
  for (const p of pts) {
    px(ctx, Math.round(p.x), Math.round(p.y) - 22, "#D9A441", 1, 22);
    const bob = (p.i + frame) % 2;
    const col = FAIR[p.i % FAIR.length];
    px(ctx, Math.round(p.x) - 3, Math.round(p.y) - 9 - bob, col, 6, 3);
    px(ctx, Math.round(p.x) + 2, Math.round(p.y) - 11 - bob, col, 2, 2);
  }
  // roof: striped cone
  for (let row = 0; row < 12; row++) {
    const rx = 4 + row * 2.1;
    const y = ay - 36 + row;
    for (let x = -rx; x <= rx; x++) {
      const stripe = Math.floor((x / rx + 1) * 4) % 2;
      px(ctx, Math.round(ax + x), y, stripe ? "#FF873E" : "#E8EDF4");
    }
  }
  px(ctx, ax - 25, ay - 24, "#B5532F", 51, 2);
  // chasing bulbs on the eave
  for (let k = 0; k < 9; k++) {
    if ((k + frame) % 2) continue;
    px(ctx, ax - 24 + k * 6, ay - 23, "#FFD9A0", 2, 1);
  }
  px(ctx, ax, ay - 40, "#FFB86B", 1, 4); // flag pole
  px(ctx, ax + 1, ay - 40, "#FF873E", 3, 2);
  return { canvas: c, ax, ay };
}

/** Ticket booth with a striped awning. */
export function kiosk() {
  const { c, ctx } = makeCanvas(36, 40);
  const ax = 18;
  const ay = 32;
  fillEllipse(ctx, ax + 2, ay + 1, 12, 5, "rgba(3,8,16,0.4)");
  fillPoly(ctx, [{ x: ax - 10, y: ay - 5 }, { x: ax, y: ay }, { x: ax, y: ay - 16 }, { x: ax - 10, y: ay - 21 }], "#2F4A64");
  fillPoly(ctx, [{ x: ax, y: ay }, { x: ax + 10, y: ay - 5 }, { x: ax + 10, y: ay - 21 }, { x: ax, y: ay - 16 }], "#20354B");
  px(ctx, ax - 8, ay - 15, C.lit, 6, 4);
  for (let i = 0; i < 6; i++) {
    const col = i % 2 ? "#E8EDF4" : "#FF873E";
    fillPoly(ctx, [{ x: ax - 12 + i * 4, y: ay - 22 - (i < 3 ? 0 : 0) }, { x: ax - 8 + i * 4, y: ay - 22 }, { x: ax - 8 + i * 4, y: ay - 26 }, { x: ax - 12 + i * 4, y: ay - 26 }], col);
  }
  px(ctx, ax - 6, ay - 31, "#FFB86B", 12, 4);
  px(ctx, ax - 5, ay - 30, "#14243A", 10, 2);
  return { canvas: c, ax, ay };
}

/** A whale surfacing: frame 0 back rising, 1 full arch, 2 tail flukes. */
export function whale(frame) {
  const { c, ctx } = makeCanvas(56, 30);
  const ax = 28;
  const ay = 22;
  const body = "#2E3E52";
  const belly = "#46586E";
  // ripples around it
  fillEllipse(ctx, ax, ay + 1, 24, 6, "#123557");
  for (const [x, w] of [[-22, 6], [14, 8], [-6, 5]]) px(ctx, ax + x, ay + 4, "#3E7BAA", w, 1);
  if (frame === 0) {
    fillEllipse(ctx, ax, ay, 12, 3, body);
    px(ctx, ax - 6, ay - 2, belly, 10, 1);
  } else if (frame === 1) {
    fillEllipse(ctx, ax, ay - 1, 18, 5, body);
    fillEllipse(ctx, ax - 2, ay - 3, 12, 2, belly);
    px(ctx, ax + 6, ay - 7, body, 3, 2); // dorsal fin
    px(ctx, ax - 12, ay - 3, "#0B1424", 1, 1); // blowhole
  } else {
    // flukes
    fillPoly(ctx, [{ x: ax, y: ay }, { x: ax - 2, y: ay - 8 }, { x: ax + 2, y: ay - 8 }], body);
    fillPoly(ctx, [{ x: ax - 2, y: ay - 8 }, { x: ax - 12, y: ay - 14 }, { x: ax - 4, y: ay - 6 }], body);
    fillPoly(ctx, [{ x: ax + 2, y: ay - 8 }, { x: ax + 12, y: ay - 14 }, { x: ax + 4, y: ay - 6 }], body);
    px(ctx, ax - 11, ay - 13, belly, 4, 1);
  }
  return { canvas: c, ax, ay };
}

/** Flying saucer; frame toggles its rim lights. */
export function ufo(frame) {
  const { c, ctx } = makeCanvas(40, 20);
  const ax = 20;
  const ay = 12;
  fillEllipse(ctx, ax, ay - 5, 7, 5, "#7FA6C4");
  fillEllipse(ctx, ax - 2, ay - 7, 3, 2, "#CFE3F2");
  fillEllipse(ctx, ax, ay, 17, 4, "#8E99A8");
  fillEllipse(ctx, ax, ay - 1, 17, 3, "#B7C1CC");
  px(ctx, ax - 17, ay, "#5C6878", 34, 1);
  for (let i = 0; i < 6; i++) px(ctx, ax - 13 + i * 5, ay, (i + frame) % 2 ? "#FFB86B" : "#4A5668", 2, 1);
  fillEllipse(ctx, ax, ay + 3, 6, 1, "#5C6878");
  return { canvas: c, ax, ay };
}

/** The tractor beam under the UFO. */
export function beam() {
  const { c, ctx } = makeCanvas(40, 90);
  for (let y = 0; y < 90; y++) {
    const w = 4 + y * 0.18;
    ctx.fillStyle = `rgba(255,217,160,${0.18 * (1 - y / 110)})`;
    ctx.fillRect(Math.round(20 - w), y, Math.round(w * 2), 1);
  }
  return { canvas: c, ax: 20, ay: 0 };
}

// ── the railway ──────────────────────────────────────────────────────
export const DECK_Z = 34; // height of the viaduct's deck, in pixels
export const DECK_T = 6;
export const ROOF_Z = DECK_Z + DECK_T + 25; // top of the station canopy

// The viaduct is drawn in three layers per tile so moving things can slot between them:
// the pillar (cars pass beside it), the deck (the train rides on it, traffic passes under)
// and, at the station, the canopy (over everything, the train included).
function railPainter(axis, ctx, ox, oy) {
  const { P, box } = isoPainter(ctx, ox, oy);
  const along = (u0, u1, v0, v1, z, h, col, topCol) => {
    const [t, l, r] = tri(col);
    if (axis === "y") box(v0, u0, v1 - v0, u1 - u0, z, h, topCol || t, l, r);
    else box(u0, v0, u1 - u0, v1 - v0, z, h, topCol || t, l, r);
  };
  const T = (u, v, z) => (axis === "y" ? P(v, u, z) : P(u, v, z));
  return { P, along, T };
}

export function viaductPillar(wet) {
  const { c, ctx } = makeCanvas(40, 50);
  const ox = 20;
  const oy = 42;
  const { box } = isoPainter(ctx, ox, oy);
  if (wet) fillEllipse(ctx, ox, oy, 8, 3, "#2B5878");
  const [t, l, r] = tri("#6E7B8C");
  box(-0.06, -0.06, 0.12, 0.12, 0, DECK_Z - 4, t, l, r);
  const [t2, l2, r2] = tri("#7F8C9C");
  box(-0.1, -0.1, 0.2, 0.2, DECK_Z - 5, 5, t2, l2, r2); // pier cap under the deck
  return { canvas: c, ax: ox, ay: oy };
}

/** One tile of deck. span: no pillar under it, so a deeper girder. */
export function viaductDeck(axis, { station = false, span = false } = {}) {
  const { c, ctx } = makeCanvas(110, 100);
  const ox = 55;
  const oy = 76;
  const { P, along, T } = railPainter(axis, ctx, ox, oy);
  const W = station ? 0.62 : 0.3;
  const shadow = axis === "y" ? [P(-0.32, -0.5), P(0.32, -0.5), P(0.32, 0.5), P(-0.32, 0.5)] : [P(-0.5, -0.32), P(0.5, -0.32), P(0.5, 0.32), P(-0.5, 0.32)];
  fillPoly(ctx, shadow.map((p) => ({ x: p.x + 3, y: p.y + 2 })), "rgba(3,8,16,0.28)");
  const girder = span ? 6 : 0;
  if (span) along(-0.5, 0.5, -0.2, 0.2, DECK_Z - girder, girder, "#5C6878");
  along(-0.5, 0.5, -W, W, DECK_Z, DECK_T, "#8E99A8", "#5C6878");
  const top = DECK_Z + DECK_T;
  fillPoly(ctx, [T(-0.5, -0.17, top), T(0.5, -0.17, top), T(0.5, 0.17, top), T(-0.5, 0.17, top)], "#3E4552");
  for (let u = -0.45; u < 0.5; u += 0.15) {
    const a = T(u, -0.15, top);
    const b = T(u, 0.15, top);
    line(ctx, Math.round(a.x), Math.round(a.y), Math.round(b.x), Math.round(b.y), "#55504A");
  }
  for (const v of [-0.08, 0.08]) {
    const a = T(-0.5, v, top);
    const b = T(0.5, v, top);
    line(ctx, Math.round(a.x), Math.round(a.y), Math.round(b.x), Math.round(b.y), "#A8B4C2");
  }
  for (const v of [-W, W - 0.04]) along(-0.5, 0.5, v, v + 0.04, top, 3, "#A3AEBB");
  if (station) {
    // canopy posts at the platform edges; the roof is its own layer
    for (const v of [-W + 0.06, W - 0.1]) along(-0.03, 0.03, v, v + 0.04, top, 22, "#5C6878");
  }
  return { canvas: c, ax: ox, ay: oy };
}

/** Station canopy roof for one tile; `sign` hangs the yellow name board under it. */
export function stationRoof(axis, sign = false) {
  const { c, ctx } = makeCanvas(110, 110);
  const ox = 55;
  const oy = 96;
  const { along, T } = railPainter(axis, ctx, ox, oy);
  const W = 0.62;
  const z = ROOF_Z - 3;
  along(-0.5, 0.5, -W - 0.04, W + 0.04, z, 3, "#B5532F");
  for (const v of [-W + 0.12, W - 0.16]) {
    const a = T(-0.1, v, z);
    px(ctx, Math.round(a.x), Math.round(a.y) - 1, C.lit, 2, 1);
  }
  if (sign) {
    // a yellow-and-black name board hanging over the platform edge
    const a = T(0, W + 0.02, z - 1);
    px(ctx, Math.round(a.x) - 1, Math.round(a.y), "#2B2F36", 1, 3);
    px(ctx, Math.round(a.x) + 12, Math.round(a.y), "#2B2F36", 1, 3);
    px(ctx, Math.round(a.x) - 4, Math.round(a.y) + 3, "#1A1C20", 22, 8);
    px(ctx, Math.round(a.x) - 3, Math.round(a.y) + 4, "#E9C23A", 20, 6);
    for (const [x, w] of [[-1, 3], [3, 2], [6, 3], [10, 2], [13, 3]]) px(ctx, Math.round(a.x) + x, Math.round(a.y) + 5, "#1A1C20", w, 3);
  }
  return { canvas: c, ax: ox, ay: oy };
}

/** A suburban train car. dir: screen heading. part: head | mid | tail. */
export function trainCar(dir, part) {
  const { c, ctx } = makeCanvas(110, 110);
  const ox = 55;
  const oy = 70;
  const { P, box } = isoPainter(ctx, ox, oy);
  const [fx, fy] = FWD[dir];
  const alongX = fx !== 0;
  const s = fx || fy;
  const z0 = DECK_Z + DECK_T + 1;
  const L = 0.46;
  const W = 0.16;
  const rect = (u0, u1, v0, v1, z, h, col, topCol) => {
    const [t, l, r] = tri(col);
    const a = alongX ? [Math.min(u0 * s, u1 * s), v0] : [v0, Math.min(u0 * s, u1 * s)];
    const w = alongX ? Math.abs(u1 - u0) : v1 - v0;
    const d = alongX ? v1 - v0 : Math.abs(u1 - u0);
    box(a[0], a[1], w, d, z, h, topCol || t, l, r);
  };
  const at = (u, v, z) => (alongX ? P(u * s, v, z) : P(v, u * s, z));
  rect(-L, L, -W, W, z0, 3, "#3A3F48"); // underframe
  rect(-L, L, -W, W, z0 + 3, 11, "#D8D0C0", "#9AA3AE"); // body, grey roof
  // stripe and windows on the two visible long sides
  for (const v of [-W, W]) {
    for (let u = -L + 0.03; u < L - 0.02; u += 0.01) {
      const p = at(u, v, z0 + 6);
      px(ctx, Math.round(p.x), Math.round(p.y), "#7A3B5C");
    }
    for (let u = -L + 0.06; u < L - 0.06; u += 0.08) {
      const p = at(u, v, z0 + 10);
      px(ctx, Math.round(p.x), Math.round(p.y), C.lit, 2, 2);
    }
    // the open doors
    for (const u of [-L * 0.45, L * 0.45]) {
      const p = at(u, v, z0 + 12);
      px(ctx, Math.round(p.x), Math.round(p.y), "#1A1E26", 2, 8);
    }
  }
  if (part === "head") {
    const p = at(L - 0.02, 0, z0 + 10);
    px(ctx, Math.round(p.x) - 1, Math.round(p.y), "#2B3A4E", 4, 3); // cab window
    const hl = at(L, 0, z0 + 5);
    px(ctx, Math.round(hl.x), Math.round(hl.y), "#FFF1D6", 2, 1);
    const pan = at(L * 0.4, 0, z0 + 14);
    line(ctx, Math.round(pan.x) - 3, Math.round(pan.y) - 5, Math.round(pan.x) + 3, Math.round(pan.y), "#4B5563");
    line(ctx, Math.round(pan.x) - 3, Math.round(pan.y) - 5, Math.round(pan.x) + 4, Math.round(pan.y) - 5, "#4B5563");
  }
  if (part === "tail") {
    const tl = at(-L, 0, z0 + 5);
    px(ctx, Math.round(tl.x), Math.round(tl.y), "#FF4A3A", 2, 1);
  }
  return { canvas: c, ax: ox, ay: oy };
}

/** Autorickshaw: black body, yellow canopy, one headlamp. */
export function autoRickshaw(dir, flaps = false) {
  const { c, ctx } = makeCanvas(24, 20);
  const ox = 12;
  const oy = 13;
  const { P, box } = isoPainter(ctx, ox, oy);
  const alongX = dir === "SE" || dir === "NW";
  const L = 0.3;
  const Wd = 0.18;
  const w = alongX ? L : Wd;
  const d = alongX ? Wd : L;
  const x0 = -w / 2;
  const y0 = -d / 2;
  fillPoly(ctx, [P(x0, y0), P(x0 + w + 0.05, y0), P(x0 + w + 0.05, y0 + d + 0.05), P(x0, y0 + d + 0.05)], "rgba(3,8,16,0.5)");
  box(x0, y0, w, d, 1, 4, "#2A2E35", "#1B1E23", "#121418");
  const cw = alongX ? w * 0.75 : w;
  const cd = alongX ? d : d * 0.75;
  // the canopy covers the passenger seat at the back
  const cx = alongX ? x0 + (dir === "SE" ? 0 : w - cw) : x0;
  const cy = alongX ? y0 : y0 + (dir === "SW" ? 0 : d - cd);
  // monsoon: the rain flaps come down over the passenger seat
  if (flaps) box(cx, cy, cw, cd, 2, 3, "#2E3B4C", "#243040", "#1A2430");
  box(cx, cy, cw, cd, 5, 4, "#E9C23A", "#C9A12A", "#9C7C1E");
  const front = alongX ? P(dir === "SE" ? x0 + w : x0, 0, 3) : P(0, dir === "SW" ? y0 + d : y0, 3);
  px(ctx, Math.round(front.x), Math.round(front.y), dir === "SE" || dir === "SW" ? C.litHot : "#FF4A3A");
  return { canvas: c, ax: ox, ay: oy };
}

// ── monsoon, the shore, and the lighthouse's message ────────────────
/** A rain puddle on the road: dark water with a warm lamp reflection. */
export function puddle(variant) {
  const r = rng(`puddle${variant}`);
  const { c, ctx } = makeCanvas(24, 10);
  const rx = 7 + Math.floor(r() * 4);
  fillEllipse(ctx, 12, 5, rx, 3, "#16304C");
  fillEllipse(ctx, 11, 4, rx - 3, 2, "#20456A");
  px(ctx, 9 + Math.floor(r() * 4), 4, "#FFB86B", 2, 1);
  px(ctx, 14, 5, "#5E8DB8", 3, 1);
  return { canvas: c, ax: 12, ay: 5 };
}

/** A pedestrian sheltering under an umbrella; `frame` alternates the stride. */
export function umbrellaWalker(color, frame) {
  const { c, ctx } = makeCanvas(16, 24);
  const ax = 8;
  const ay = 22;
  fillEllipse(ctx, ax + 1, ay, 4, 1, "rgba(3,8,16,0.45)");
  // legs
  px(ctx, ax - 1, ay - 5, "#1B2230", 1, 5 - frame);
  px(ctx, ax + 1, ay - 5, "#1B2230", 1, 4 + frame);
  // body and head
  px(ctx, ax - 2, ay - 11, "#3B4A5E", 4, 6);
  px(ctx, ax - 1, ay - 13, "#C8946A", 2, 2);
  // handle and canopy
  px(ctx, ax + 1, ay - 16, "#20252C", 1, 6);
  for (let i = 0; i < 6; i++) {
    const w = Math.round(Math.sqrt(1 - ((5 - i) / 6) ** 2) * 7);
    px(ctx, ax + 1 - w, ay - 22 + i, i < 2 ? shade(color, 0.2) : color, w * 2, 1);
  }
  px(ctx, ax - 6, ay - 17, shade(color, -0.35), 14, 1);
  px(ctx, ax + 1, ay - 23, "#20252C", 1, 1);
  return { canvas: c, ax, ay };
}

/** A pixel rainbow arc, anchored at the middle of its base. */
export function rainbow() {
  const W = 460;
  const H = 236;
  const { c, ctx } = makeCanvas(W, H);
  const bands = ["#E0533A", "#FF873E", "#F2C94C", "#6FBF73", "#4FA3D9", "#5B6CC9", "#8B5CC0"];
  const R0 = 228;
  const B = 6;
  for (let y = 0; y < H; y += 2) {
    for (let x = 0; x < W; x += 2) {
      const d = Math.hypot(x + 1 - W / 2, H - (y + 1));
      const k = Math.floor((R0 - d) / B);
      if (k < 0 || k >= bands.length) continue;
      // fade the feet into the sea haze
      const a = Math.min(1, (H - y) / 100);
      ctx.globalAlpha = a;
      px(ctx, x, y, bands[k], 2, 2);
    }
  }
  ctx.globalAlpha = 1;
  return { canvas: c, ax: W / 2, ay: H, r0: R0 - bands.length * B, r1: R0 };
}

/** A corked bottle with a rolled note inside, lying on its side. */
export function bottle(floating, glint) {
  const { c, ctx } = makeCanvas(20, 12);
  const ax = 10;
  const ay = 8;
  if (floating) {
    fillEllipse(ctx, ax, ay, 8, 2, "#2C5A84");
    px(ctx, ax - 8, ay, "#5E8DB8", 3, 1);
    px(ctx, ax + 6, ay, "#5E8DB8", 3, 1);
  } else fillEllipse(ctx, ax + 1, ay + 1, 7, 2, "rgba(3,8,16,0.4)");
  const y = floating ? ay - 2 : ay - 3;
  px(ctx, ax - 6, y, "#2F6B4E", 9, 3); // body
  px(ctx, ax + 3, y + 1, "#2F6B4E", 2, 1); // neck
  px(ctx, ax + 5, y + 1, "#C9A26B", 2, 1); // cork
  px(ctx, ax - 5, y, "#6FB08A", 7, 1); // highlight
  px(ctx, ax - 4, y + 1, "#E8DCC0", 5, 1); // the note
  if (glint) px(ctx, ax - 3, y - 1, "#FFFFFF", 1, 1);
  return { canvas: c, ax, ay };
}

// ── the sea link to Lantern Isle ────────────────────────────────────
export const LINK_Z = 26; // deck height above the water

/** One tile of the sea link's deck: a two-lane road with railings and a centre line. */
export function linkDeck(axis) {
  const { c, ctx } = makeCanvas(100, 80);
  const ox = 50;
  const oy = 56;
  const { along, T } = railPainter(axis, ctx, ox, oy);
  along(-0.5, 0.5, -0.34, 0.34, LINK_Z - 4, 4, "#7F8C9C", "#5C6878");
  const top = LINK_Z;
  fillPoly(ctx, [T(-0.5, -0.3, top), T(0.5, -0.3, top), T(0.5, 0.3, top), T(-0.5, 0.3, top)], "#2A313C");
  for (const u of [-0.4, 0.1]) {
    const a = T(u, 0, top);
    const b = T(u + 0.22, 0, top);
    line(ctx, Math.round(a.x), Math.round(a.y), Math.round(b.x), Math.round(b.y), "#C9A12A");
  }
  for (const v of [-0.32, 0.32]) {
    for (let u = -0.5; u < 0.5; u += 0.25) {
      const p = T(u, v, top);
      px(ctx, Math.round(p.x), Math.round(p.y) - 3, "#A8B4C2", 1, 3);
    }
    const a = T(-0.5, v, top + 3);
    const b = T(0.5, v, top + 3);
    line(ctx, Math.round(a.x), Math.round(a.y), Math.round(b.x), Math.round(b.y), "#C3CCD6");
  }
  return { canvas: c, ax: ox, ay: oy };
}

/** A cable-stayed pylon: an A-frame straddling the deck, with fans of cables `reach` tiles each way. */
export function linkPylon(axis, reach) {
  const { c, ctx } = makeCanvas(260, 230);
  const ox = 130;
  const oy = 190;
  const { T } = railPainter(axis, ctx, ox, oy);
  const H = 118;
  fillEllipse(ctx, ox, oy, 16, 6, "#2B5878");
  // legs from the water to the apex, either side of the deck
  const leg = (v) => {
    for (let z = 0; z <= H; z += 1) {
      const k = z / H;
      const p = T(0, v * (1 - k), z);
      px(ctx, Math.round(p.x) - 2, Math.round(p.y), v < 0 ? "#C3CCD6" : "#8E99A8", 4, 1);
    }
  };
  leg(0.55);
  // stay cables: from the upper tower down to the deck edges
  for (let i = 1; i <= 6; i++) {
    const u = (reach * i) / 6;
    for (const s of [-1, 1]) {
      for (const v of [-0.3, 0.3]) {
        const a = T(0, v * 0.15, H - 6 - i * 4);
        const b = T(s * u, v, LINK_Z + 3);
        line(ctx, Math.round(a.x), Math.round(a.y), Math.round(b.x), Math.round(b.y), "rgba(214,222,232,0.75)");
      }
    }
  }
  leg(-0.55);
  // cross beam under the deck and an aviation light on top
  const l = T(0, -0.4, LINK_Z - 6);
  const r = T(0, 0.4, LINK_Z - 6);
  line(ctx, Math.round(l.x), Math.round(l.y), Math.round(r.x), Math.round(r.y), "#6E7B8C");
  const top = T(0, 0, H + 2);
  px(ctx, Math.round(top.x) - 1, Math.round(top.y) - 2, "#FF5A3C", 2, 2);
  return { canvas: c, ax: ox, ay: oy, light: { x: Math.round(top.x), y: Math.round(top.y) - 1 } };
}

/** The lantern on Lantern Isle: a slim stone tower with a warm light at the top. */
export function lantern() {
  const { c, ctx } = makeCanvas(24, 60);
  const ax = 12;
  const ay = 54;
  fillEllipse(ctx, ax + 1, ay, 8, 3, "rgba(3,8,16,0.45)");
  px(ctx, ax - 5, ay - 4, "#5E6B7C", 10, 4); // plinth
  px(ctx, ax - 3, ay - 34, "#8E99A8", 3, 30); // shaft, lit side
  px(ctx, ax, ay - 34, "#5E6B7C", 3, 30);
  px(ctx, ax - 5, ay - 36, "#3B4452", 10, 2); // gallery
  px(ctx, ax - 3, ay - 44, "#FFD9A0", 6, 8); // the lantern
  px(ctx, ax - 2, ay - 43, "#FFF1D6", 2, 3);
  fillPoly(ctx, [{ x: ax - 4, y: ay - 44 }, { x: ax + 4, y: ay - 44 }, { x: ax, y: ay - 50 }], "#3B4452");
  return { canvas: c, ax, ay, light: { x: ax, y: ay - 40 } };
}

// ── the watching statue ─────────────────────────────────────────────
const STONE = ["#C3CCD6", "#8E99A8", "#5E6B7C"];

/** A robed figure on a plinth, without its head (the head turns on its own). */
export function statueBody() {
  const { c, ctx } = makeCanvas(26, 40);
  const ax = 13;
  const ay = 34;
  fillEllipse(ctx, ax + 2, ay + 1, 11, 4, "rgba(3,8,16,0.45)");
  const { box } = isoPainter(ctx, ax, ay);
  box(-0.22, -0.22, 0.44, 0.44, 0, 9, STONE[0], STONE[1], STONE[2]); // plinth
  // robe: a narrowing column, lit on the left
  for (let i = 0; i < 14; i++) {
    const w = 4 + Math.round((14 - i) / 5);
    px(ctx, ax - w, ay - 16 - i, STONE[0], w, 1);
    px(ctx, ax, ay - 16 - i, STONE[1], w, 1);
  }
  px(ctx, ax - 6, ay - 26, STONE[1], 2, 6); // an arm, a book held to the chest
  px(ctx, ax + 2, ay - 25, "#6E7B8C", 4, 3);
  return { canvas: c, ax, ay, neck: { x: ax, y: ay - 30 } };
}

/** The statue's head, looking one of 8 ways on screen (0 = right, then clockwise). */
export function statueHead(dir) {
  const { c, ctx } = makeCanvas(9, 9);
  px(ctx, 1, 1, STONE[0], 7, 7);
  px(ctx, 5, 1, STONE[1], 3, 7);
  px(ctx, 2, 0, STONE[1], 5, 1);
  const eye = "#2A313C";
  // eyes slide toward the way it looks; from behind there are none
  const faces = {
    0: [[5, 4], [7, 4]],
    1: [[4, 4], [6, 4]],
    2: [[2, 4], [5, 4]],
    3: [[2, 4], [4, 4]],
    4: [[1, 4], [3, 4]],
    5: [[1, 3]],
    6: [],
    7: [[7, 3]],
  }[dir];
  for (const [x, y] of faces) px(ctx, x, y, eye);
  if (dir >= 1 && dir <= 3) px(ctx, 3 + (dir === 1 ? 1 : dir === 3 ? -1 : 0), 6, STONE[2], 2, 1); // mouth
  return { canvas: c, ax: 4, ay: 8 };
}

// ── the glitch tile ─────────────────────────────────────────────────
/** One frame of a tile of static, as a flat diamond. */
export function glitchTile(frame) {
  const { c, ctx } = makeCanvas(64, 32);
  const r = rng(`glitch:${frame}`);
  for (let y = 0; y < 32; y += 2) {
    const half = 32 - Math.abs(y + 1 - 16) * 2;
    for (let x = 32 - half; x < 32 + half; x += 2) {
      const v = r();
      px(ctx, x, y, v < 0.08 ? "#FF873E" : v < 0.16 ? "#5BE3D4" : v < 0.55 ? "#E8EDF4" : v < 0.8 ? "#5E6B7C" : "#14243A", 2, 2);
    }
  }
  // a torn scanline
  const s = Math.floor(r() * 12) * 2 + 4;
  px(ctx, 32 - (32 - Math.abs(s + 1 - 16) * 2), s, "#5BE3D4", 2 * (32 - Math.abs(s + 1 - 16) * 2), 1);
  return { canvas: c, ax: 32, ay: 16 };
}
