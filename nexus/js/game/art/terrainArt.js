// Ground tiles, painted per orientation into one large canvas. Tiles that depend on their
// neighbours (roads, water banks, curbs) use masks in *rotated* grid terms, so the art is
// always drawn for the side of the tile that faces the camera.
import { C } from "./palette.js";
import { fillPoly, line, makeCanvas, px, rng, shade } from "./pixel.js";
import { rotateMask, rotateRect } from "../systems/iso.js";

const cache = new Map();

// tile-local point: u along screen-grid x (down-right), v along screen-grid y (down-left)
const T = (u, v) => ({ x: 32 + (u - v) * 32, y: (u + v) * 16 });
const rect = (u0, v0, u1, v1) => [T(u0, v0), T(u1, v0), T(u1, v1), T(u0, v1)];
const DIAMOND = rect(0, 0, 1, 1);

function tileCanvas(key, paint) {
  if (cache.has(key)) return cache.get(key);
  const { c, ctx } = makeCanvas(64, 32);
  paint(ctx);
  cache.set(key, c);
  return c;
}

function specks(ctx, seed, colors, n) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    const u = r();
    const v = r();
    const p = T(u, v);
    px(ctx, p.x, p.y, colors[Math.floor(r() * colors.length)]);
  }
}

const EDGE = {
  1: (a, b) => rect(0, a, 1, b), // NE edge, v = 0
  2: (a, b) => rect(1 - b, 0, 1 - a, 1), // SE edge, u = 1
  4: (a, b) => rect(0, 1 - b, 1, 1 - a), // SW edge, v = 1
  8: (a, b) => rect(a, 0, b, 1), // NW edge, u = 0
};

function grass(variant) {
  return tileCanvas(`grass${variant}`, (ctx) => {
    fillPoly(ctx, DIAMOND, C.grass[variant % C.grass.length]);
    specks(ctx, `g${variant}`, C.grassSpeck, 26);
    if (variant === 3) specks(ctx, "flowers", ["#C98A5A", "#B8A06A"], 3);
  });
}

function road(mask) {
  return tileCanvas(`road${mask}`, (ctx) => {
    fillPoly(ctx, DIAMOND, C.road);
    specks(ctx, `r${mask}`, [C.roadSpeck, "#0F1722"], 30);
    const bits = [1, 2, 4, 8].filter((b) => mask & b);
    if (bits.length >= 3) {
      // intersection: crosswalks on every connected edge
      for (const b of bits) {
        for (let s = 0.16; s < 0.84; s += 0.14) {
          let q;
          if (b === 1) q = rect(s, 0.04, s + 0.07, 0.2);
          if (b === 4) q = rect(s, 0.8, s + 0.07, 0.96);
          if (b === 2) q = rect(0.8, s, 0.96, s + 0.07);
          if (b === 8) q = rect(0.04, s, 0.2, s + 0.07);
          fillPoly(ctx, q, C.crosswalk);
        }
      }
    } else {
      // lane markings from the centre toward each connected edge
      const c = T(0.5, 0.5);
      const ends = { 1: T(0.5, 0), 2: T(1, 0.5), 4: T(0.5, 1), 8: T(0, 0.5) };
      for (const b of bits) line(ctx, c.x, c.y, ends[b].x, ends[b].y, C.roadMark, [3, 3]);
    }
    // edge lines where the road meets something else
    for (const b of [1, 2, 4, 8]) {
      if (mask & b) continue;
      fillPoly(ctx, EDGE[b](0.06, 0.1), "#2A394B");
    }
  });
}

function sidewalk(roadMask) {
  return tileCanvas(`side${roadMask}`, (ctx) => {
    fillPoly(ctx, DIAMOND, C.sidewalk);
    const a = T(0.5, 0);
    const b = T(0.5, 1);
    line(ctx, a.x, a.y, b.x, b.y, C.sidewalkLine);
    const d = T(0, 0.5);
    const e = T(1, 0.5);
    line(ctx, d.x, d.y, e.x, e.y, C.sidewalkLine);
    for (const bit of [1, 2, 4, 8]) if (roadMask & bit) fillPoly(ctx, EDGE[bit](0, 0.08), C.curb);
  });
}

function plaza(kind) {
  return tileCanvas(`plaza${kind}`, (ctx) => {
    const base = kind === "foundation" ? C.foundation : C.plaza;
    fillPoly(ctx, DIAMOND, base);
    fillPoly(ctx, rect(0.06, 0.06, 0.94, 0.94), shade(base, -0.05));
    fillPoly(ctx, rect(0.12, 0.12, 0.88, 0.88), base);
  });
}

function water(landMask, variant) {
  return tileCanvas(`water${landMask}_${variant}`, (ctx) => {
    fillPoly(ctx, DIAMOND, C.water);
    const r = rng(`w${variant}`);
    for (let i = 0; i < 5; i++) {
      const p = T(r(), r());
      px(ctx, p.x, p.y, C.waterLight, 3 + Math.floor(r() * 4), 1);
    }
    // banks: back edges show a dark earth wall, front edges a faint foam line
    if (landMask & 1) fillPoly(ctx, EDGE[1](0, 0.14), C.bank);
    if (landMask & 8) fillPoly(ctx, EDGE[8](0, 0.14), C.bank);
    if (landMask & 2) fillPoly(ctx, EDGE[2](0, 0.05), "#2B5878");
    if (landMask & 4) fillPoly(ctx, EDGE[4](0, 0.05), "#2B5878");
  });
}

function path() {
  return tileCanvas("path", (ctx) => {
    fillPoly(ctx, DIAMOND, C.path);
    specks(ctx, "path", [C.pathSpeck, "#2C3036"], 34);
  });
}

function lot() {
  return tileCanvas("lot", (ctx) => {
    fillPoly(ctx, DIAMOND, C.lot);
    specks(ctx, "lot", [C.lotSpeck, "#1E1A20", "#3A3236"], 30);
  });
}

function sea(landMask, variant) {
  return tileCanvas(`sea${landMask}_${variant}`, (ctx) => {
    fillPoly(ctx, DIAMOND, C.sea);
    const r = rng(`s${variant}`);
    for (let i = 0; i < 3; i++) {
      const p = T(r(), r());
      px(ctx, p.x, p.y, C.seaLight, 4 + Math.floor(r() * 5), 1);
    }
  });
}

function sand(variant) {
  return tileCanvas(`sand${variant}`, (ctx) => {
    fillPoly(ctx, DIAMOND, C.sand);
    specks(ctx, `sand${variant}`, C.sandSpeck, 22);
  });
}

// concrete quay; a painted safety line and bollards along the water's edge
function quay(waterMask) {
  return tileCanvas(`quay${waterMask}`, (ctx) => {
    fillPoly(ctx, DIAMOND, C.quay);
    specks(ctx, `q${waterMask}`, ["#323E4D", "#27303C"], 14);
    for (const bit of [1, 2, 4, 8]) {
      if (!(waterMask & bit)) continue;
      fillPoly(ctx, EDGE[bit](0, 0.07), "#3A4656");
      fillPoly(ctx, EDGE[bit](0.12, 0.15), C.quayEdge);
      const b = { 1: T(0.5, 0.1), 2: T(0.9, 0.5), 4: T(0.5, 0.9), 8: T(0.1, 0.5) }[bit];
      px(ctx, b.x - 1, b.y - 2, "#14181E", 3, 3);
      px(ctx, b.x - 1, b.y - 3, "#56606C", 3, 1);
    }
  });
}

// wooden pier over open water; axis is the pier's length in screen-grid terms
function dock(axis) {
  return tileCanvas(`dock${axis}`, (ctx) => {
    fillPoly(ctx, DIAMOND, C.water);
    const deck = axis === "x" ? rect(0, 0.22, 1, 0.78) : rect(0.22, 0, 0.78, 1);
    // posts showing below the deck
    for (const s of [0.15, 0.85]) {
      const a = axis === "x" ? T(s, 0.78) : T(0.78, s);
      px(ctx, a.x, a.y, C.plankDark, 2, 4);
    }
    fillPoly(ctx, deck, C.plank);
    for (let i = 0.08; i < 1; i += 0.16) {
      const q = axis === "x" ? rect(i, 0.22, i + 0.02, 0.78) : rect(0.22, i, 0.78, i + 0.02);
      fillPoly(ctx, q, C.plankDark);
    }
  });
}

// seafront promenade: pale paving with a sea wall and railing where it meets the water
function promenade(waterMask) {
  return tileCanvas(`prom${waterMask}`, (ctx) => {
    fillPoly(ctx, DIAMOND, "#3E4757");
    for (let i = 0.25; i < 1; i += 0.25) {
      fillPoly(ctx, rect(i, 0, i + 0.02, 1), "#363E4C");
      fillPoly(ctx, rect(0, i, 1, i + 0.02), "#363E4C");
    }
    for (const bit of [1, 2, 4, 8]) {
      if (!(waterMask & bit)) continue;
      fillPoly(ctx, EDGE[bit](0, 0.1), "#56606C");
      fillPoly(ctx, EDGE[bit](0.1, 0.13), "#2A313C");
    }
  });
}

// the funfair pier: planks across the whole tile, stilts where it meets the water
function boardwalk(waterMask) {
  return tileCanvas(`board${waterMask}`, (ctx) => {
    fillPoly(ctx, DIAMOND, C.water);
    fillPoly(ctx, DIAMOND, C.plank);
    for (let i = 0.1; i < 1; i += 0.2) fillPoly(ctx, rect(i, 0, i + 0.025, 1), C.plankDark);
    for (const bit of [2, 4]) {
      if (!(waterMask & bit)) continue;
      fillPoly(ctx, EDGE[bit](0, 0.04), "#5C4836");
      for (const s of [0.2, 0.7]) {
        const a = bit === 2 ? T(1, s) : T(s, 1);
        px(ctx, a.x - 1, a.y, C.plankDark, 2, 1);
      }
    }
  });
}

function tileFor(cell, r) {
  switch (cell.type) {
    case "road":
      return road(rotateMask(cell.mask, r));
    case "sidewalk":
      return sidewalk(rotateMask(cell.mask, r));
    case "plaza":
      return plaza("plaza");
    case "foundation":
      return plaza("foundation");
    case "water":
      return water(rotateMask(cell.mask, r), cell.variant % 3);
    case "sea":
      return sea(rotateMask(cell.mask, r), cell.variant % 3);
    case "sand":
      return sand(cell.variant % 3);
    case "quay":
      return quay(rotateMask(cell.mask, r));
    case "promenade":
      return promenade(rotateMask(cell.mask, r));
    case "boardwalk":
      return boardwalk(rotateMask(cell.mask, r));
    case "dock":
      return dock((cell.axis === "x") === (r % 2 === 0) ? "x" : "y");
    case "path":
      return path();
    case "lot":
      return lot();
    default:
      return grass(cell.variant % 4);
  }
}

/** Paint the whole ground for orientation r. Returns { canvas, offsetX, offsetY }. */
export function paintGround(model, r, target) {
  const N = model.size;
  const width = N * 64;
  const height = N * 32 + 24;
  const { c, ctx } = target && target.width === width ? { c: target, ctx: target.getContext("2d") } : makeCanvas(width, height);
  ctx.clearRect(0, 0, width, height);
  ctx.imageSmoothingEnabled = false;

  for (let y = 0; y < N; y++) {
    for (let x = 0; x < N; x++) {
      const cell = model.cells[y * N + x];
      const rr = rotateRect(x, y, 1, 1, r, N);
      const sx = (rr.x - rr.y) * 32 - 32 + N * 32;
      const sy = (rr.x + rr.y) * 16;
      ctx.drawImage(tileFor(cell, r), sx, sy);
    }
  }

  // diorama skirt along the two front edges of the map
  const skirt = 18;
  for (let i = 0; i < N; i++) {
    // SW edge: cells with ry = N-1
    const a = { x: (i - N) * 32 + N * 32, y: (i + N) * 16 };
    fillPoly(ctx, [a, { x: a.x + 32, y: a.y + 16 }, { x: a.x + 32, y: a.y + 16 + skirt }, { x: a.x, y: a.y + skirt }], i % 2 ? "#0E1A2A" : "#0F1C2D");
    // SE edge: cells with rx = N-1
    const b = { x: (N - i) * 32 + N * 32, y: (N + i) * 16 };
    fillPoly(ctx, [{ x: b.x - 32, y: b.y + 16 }, b, { x: b.x, y: b.y + skirt }, { x: b.x - 32, y: b.y + 16 + skirt }], i % 2 ? "#0A1422" : "#0B1524");
  }
  return { canvas: c, offsetX: -N * 32, offsetY: 0 };
}
