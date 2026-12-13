// The Patch: a pop-up paper farm the visitor walks through, built with the papercraft kit (lib/, harness.js: MIT,
// xikhar/papercraft). Scrolling walks a paper farmer down a lane; each stop on the lane is a section of the site.
//
// PAPER SPEC
// BRIEF      Swap's portfolio (handle crisplettuce): a shared lettuce patch everyone waters, grown into a small farm
//            you walk through. Late afternoon, calm, handmade; warm and a little wonky like the site's Fraunces type.
//            Must: lettuce is the hero piece, the soil is dark (the site is dark loam), the copy sits in HTML cards
//            over it. Must not: lawn, saturated video-game green, sky or horizon. References: none (spec is the target).
// SUBJECT    a tilled farm seen from just above, a packed-earth lane curving through it; the twist: one big shared
//            lettuce that grows with the world's waterings, and every stop folds up out of the page as you reach it.
// STOCK      matte cardstock for the pieces (fibre 1, quiet), kraft backs; the ground a dark printed sheet.
// PALETTE    ground soil #625a56 / ridge #716862 / trough #4c4541, authored grey: the warm grade and stock land it
//            near the site's loam on screen (dark floor the brief names: pieces lighter than it); the lane packed
//            earth #8c7d6a, verges dry grass #7d7a48; lead family lettuce greens: outer #4b8547, mid #7cb067, heart
//            #cfe4a6; accents: cream #f2ecd2, water-drop blue #5fa3c7 (the site's watering colour), wine #8a3445
//            (red-tipped lettuce, the barn, the farmer's shirt); wood #8a6a48; ink #2a1c12; shadow leak #6a3818.
// LIGHT      warm late-afternoon key from the left, ~65 deg off the camera axis, ~40 deg up; frontal fill
//            ~0.27 of the key; shadows fall right and behind onto the soil in warm umber.
// LENS       ~28 deg fov, pitch 46, the camera follows the farmer from behind (azimuth ~0, dist 40).
// FORMAT     the home page, full screen: 16:9-16:10 desktop, ~9:19 phones (the harness keeps the lens on the short side).
// GROUND     tilled soil: mottle, clods, straw in drifts; the lane a torn band of paler packed earth with ruts and
//            dry-grass verges; beds as torn patches with furrow ridges.
// LAYOUT     the lane runs from the gate (near, +z) away from the camera (-z) in an S. Stops in order: gate and
//            signboard (name, pitch), the shared lettuce, three work beds, the potting shed (projects), the barn
//            (education), the scarecrow (about), the mailbox (contact). Tufts and fences along the verges.
// MOTION     hinge pop-ups: a piece rises when the farmer comes within reach of it and folds flat again if you scroll
//            back past it; idle sway 0.5-1.5 deg; the farmer's legs swing with the distance walked.
// LIFE       (later) cabbage-white butterflies at the lettuces, a crow on the scarecrow, a snail on the lane.
// TYPES      lettuce: layered stack; tufts, fences, signs, props, scarecrow, mailbox: facing cards; shed and barn:
//            box folds; the farmer: a small model (front card, profile card, legs on hip pivots).
// SOUND      the harness's paper flaps once the visitor has interacted; none by default on the site.
// BANNED     look.md section 12 tells; a lawn; neon green; a sticker halo; tone-on-tone lettuce with no accent.
// QA         ?test (material cards), ?diag=key, ?u=0..1 (a point on the walk) at 1600x900 and 390x844.

import * as P2 from "papercraft/lib/paperkit-2d.js";
import { makeCard, boxFold } from "papercraft/lib/paperkit-3d.js";
import { polarCameraPos } from "papercraft/lib/paper-motion.js";
import { createHarness } from "./harness.js";

const Q = new URLSearchParams(location.search);
const IS_TEST = Q.has("test");
const D = P2.draw2;

const C = {
  soil: "#625a56", soilB: "#5a524e", soilC: "#6a625c", ridge: "#716862", trough: "#4c4541",
  clod: "#433c38", clodLit: "#80766d", straw: "#d8c79a",
  lane: "#8c7d6a", laneDk: "#77695a", verge: "#7d7a48", vergeDk: "#66643a",
  outer: "#4b8547", mid: "#7cb067", heart: "#cfe4a6", vein: "#f2ecd2", cream: "#efe3c2",
  drop: "#5fa3c7", wine: "#8a3445", stem: "#4f7a33", ink: "#2a1c12",
  wood: "#8a6a48", woodLt: "#a8875e", woodDk: "#5e4630", roof: "#4f4744", hay: "#d6b65e",
  grass: "#8d8a4e", grassDk: "#6c6a3a", denim: "#3f5f7a", skin: "#e6c6a2", hair: "#5a3a24",
};

// ---- the lane: one curve drives the print, the placement, the walk and the camera ----------------------------------
const LANE = P2.pathLine([[-4, 18], [-2, 7], [4, -5], [6, -16], [0, -27], [-6, -38], [-5, -49], [2, -60], [7, -71], [4, -82], [-2, -94]], { step: 0.5 });
const LP = LANE.pts;
const CUM = [0];
for (let i = 1; i < LP.length; i++) CUM.push(CUM[i - 1] + Math.hypot(LP[i][0] - LP[i - 1][0], LP[i][1] - LP[i - 1][1]));
const LEN = CUM[CUM.length - 1];
const clamp01 = (v) => Math.min(1, Math.max(0, v));
// the point u (0..1 of the lane's length) along the lane, and the way it runs there (a unit tangent)
function laneAt(u) {
  const s = clamp01(u) * LEN;
  let lo = 0, hi = CUM.length - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (CUM[m] <= s) lo = m; else hi = m; }
  const t = (s - CUM[lo]) / (CUM[hi] - CUM[lo] || 1), [ax, az] = LP[lo], [bx, bz] = LP[hi], L = Math.hypot(bx - ax, bz - az) || 1;
  return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, tx: (bx - ax) / L, tz: (bz - az) / L };
}
// how far along the lane (0..1) a point lies: its nearest lane point
function laneU(x, z) {
  let best = 0, d = Infinity;
  for (let i = 0; i < LP.length; i++) { const dd = (LP[i][0] - x) ** 2 + (LP[i][1] - z) ** 2; if (dd < d) { d = dd; best = i; } }
  return CUM[best] / LEN;
}
// a spot beside the lane: side +1 is the walker's right (screen right while he walks away from the camera)
function beside(u, side, off, along = 0) {
  const p = laneAt(u);
  return [p.x - p.tz * side * off + p.tx * along, p.z + p.tx * side * off + p.tz * along];
}

// the stops, in walking order: the HTML cards anchor to these (u along the lane, which side the piece stands)
// (u: where the farmer stands when its card shows; its pieces stand LEAD further on, ahead of him in the sharp band)
export const STOPS = [
  { id: "gate", u: 0.0 },
  { id: "lettuce", u: 0.14 },
  { id: "work", u: 0.31 },
  { id: "shed", u: 0.53 },
  { id: "barn", u: 0.67 },
  { id: "scarecrow", u: 0.81 },
  { id: "mailbox", u: 0.95 },
];
const LEAD = 0.045;
const at = (id) => STOPS.find((s) => s.id === id).u + LEAD;

// beds (torn patches with furrows), oriented along the lane: centre u, side, offset, length, depth, rows
const bedAt = (u, side, off, len, dep, rows) => {
  const p = laneAt(u), [cx, cz] = beside(u, side, off);
  return { u, side, cx, cz, tx: p.tx, tz: p.tz, nx: -p.tz, nz: p.tx, len, dep, rows };
};
const BEDS = [
  bedAt(at("lettuce"), 1, 9.5, 13, 9, 3),           // the shared lettuce's bed
  bedAt(at("work") - 0.02, -1, 9, 12, 7.5, 3),      // work rows
  bedAt(at("work") + 0.05, 1, 9, 12, 7.5, 3),
  bedAt(at("work") + 0.12, -1, 9, 12, 7.5, 3),
  bedAt(at("scarecrow"), 1, 8.5, 10, 7, 2),         // the scarecrow's patch
];
// a point in a bed's frame: a along the lane, b across it (b > 0 away from the lane)
const bedPt = (B, a, b) => [B.cx + B.tx * a + B.nx * B.side * b, B.cz + B.tz * a + B.nz * B.side * b];
const bedPoly = (B, a0, a1, b0, b1) => [bedPt(B, a0, b0), bedPt(B, a1, b0), bedPt(B, a1, b1), bedPt(B, a0, b1)];

const H = createHarness({
  ground: C.soil,
  stock: "#f3ece0",
  // key swung well to the side (~65 deg off the camera axis, ~40 deg up) so camera-facing cards throw their shadows
  // sideways onto the soil instead of straight behind themselves
  light: { leak: "#6a3818", keyDir: [-0.95, 0.85, 0.22], ...(Q.has("lite") ? { mapSize: Number(Q.get("lite")) || 2048 } : {}) },
  view: IS_TEST ? { pitch: 47, dist: 52, target: [3, 1.5, -6] } : { pitch: 46, dist: 40, target: [LP[0][0], 1.4, LP[0][1] - 4] },
  bounds: IS_TEST ? { x0: -56, x1: 56, z0: -54, z1: 30 } : { x0: -52, x1: 52, z0: -116, z1: 34 },
  autoOpen: IS_TEST,
  maxPixels: 1.5e6,   // past ~1.5 M drawn pixels the post's cost wins over sharpness the lens blurs anyway (benchmarked)
  roam: !IS_TEST,
  crossTurn: 40,
});

// ---- ground ---------------------------------------------------------------------------------------------------------
const ROW_GAP = 6.5;
const rowX = (k) => (z) => k * ROW_GAP - z * 0.55 + Math.sin(z * 0.13 + k * 0.7) * 1.6 + Math.sin(z * 0.21 + 1.3) * 1.1;
const NONE = "rgba(0,0,0,0)";

H.printGround(({ g, ppu, rnd, washes, torn, band, bandOf, line, drifts }) => {
  washes([C.soil, C.soil, C.soilB, C.soilC, C.soil]);
  if (IS_TEST) {
    for (let k = -14; k <= 14; k++) {
      torn(band(rowX(k), () => 1.3), P2.rgba(C.trough, 0.55), NONE);
      torn(band((z) => rowX(k)(z) + ROW_GAP / 2, (z) => 1.6 + Math.sin(z * 0.4 + k) * 0.25), P2.rgba(C.ridge, 0.5), NONE);
    }
  } else {
    // beds: a darker worked patch, then ridges running along the lane with troughs between
    for (const B of BEDS) {
      const hl = B.len / 2, hd = B.dep / 2;
      torn(bedPoly(B, -hl - 0.6, hl + 0.6, -hd - 0.6, hd + 0.6), P2.rgba(C.trough, 0.7), NONE);
      const n = B.rows, pitch = B.dep / n;
      for (let r = 0; r < n; r++) {
        const b = -hd + pitch * (r + 0.5);
        torn(bedPoly(B, -hl, hl, b - pitch * 0.28, b + pitch * 0.28), P2.rgba(C.ridge, 0.75), NONE);
      }
    }
  }
  drifts((px, py) => {
    const big = rnd() < 0.3, r = (big ? 0.22 : 0.11) * ppu * (0.7 + rnd() * 0.6);
    g.fillStyle = rnd() < 0.55 ? C.clod : C.clodLit;
    g.beginPath();
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2, rr = r * (0.75 + rnd() * 0.4);
      g.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr * 0.75);
    }
    g.fill();
  }, { n: 6000, inside: 0.45 });
  drifts((px, py) => {
    const l = (0.35 + rnd() * 0.4) * ppu, a = rnd() * Math.PI;
    g.strokeStyle = P2.rgba(C.straw, 0.75); g.lineWidth = 0.07 * ppu; g.lineCap = "round";
    g.beginPath(); g.moveTo(px - Math.cos(a) * l / 2, py - Math.sin(a) * l / 2); g.lineTo(px + Math.cos(a) * l / 2, py + Math.sin(a) * l / 2); g.stroke();
  }, { n: 2500, inside: 0.25, threshold: 0.74 });
  if (!IS_TEST) {
    // the lane: dry-grass verges, then the packed earth (a torn band, pale fibrous edge), two wheel ruts down it
    torn(bandOf(LP, (t) => 3.6 + Math.sin(t * 23) * 0.35 + Math.sin(t * 61) * 0.2), C.verge, NONE);
    torn(bandOf(LP, (t) => 3.0 + Math.sin(t * 37 + 1) * 0.3), C.vergeDk, NONE);
    torn(bandOf(LP, (t) => 2.2 + Math.sin(t * 29) * 0.2), C.lane, P2.rgba(C.cream, 0.35));
    for (const s of [-1, 1]) {
      const rut = LP.map(([x, z], i) => { const [ax, az] = LP[Math.max(0, i - 1)], [bx, bz] = LP[Math.min(LP.length - 1, i + 1)], L = Math.hypot(bx - ax, bz - az) || 1; return [x - (bz - az) / L * s * 0.85, z + (bx - ax) / L * s * 0.85]; });
      line(rut, 0.38, P2.rgba(C.laneDk, 0.8));
    }
  }
});

// ---- the lettuce and the seedling (the hero pieces) ----------------------------------------------------------------

// A lettuce head is three parallel cards (structures.md section 2, layered): the outer leaves splayed up behind, the
// pale heart in the middle, a low skirt of leaves in front. Each nearer card is lower and lighter.
const crown = (seed, w, h, lobes, depth) => P2.shape.mound(P2.rng(seed), { w, h, lobes, depth });

// Fan of bold cream veins from the foot (one per leaf lobe), each with a pair of side ribs: chunky, not doodled.
function veins(P, n, { spread = 1.1, reach = 0.85, alpha = 0.72 } = {}) {
  const { box, U } = P, cx = (box.x0 + box.x1) / 2;
  P.draw((g) => {
    g.strokeStyle = P2.rgba(C.vein, alpha); g.lineCap = "round";
    for (let i = 0; i < n; i++) {
      const t = n === 1 ? 0 : i / (n - 1) - 0.5, a = Math.PI / 2 - t * 2 * spread, len = box.h * reach * (1 - Math.abs(t) * 0.35);
      const x0 = cx + t * box.w * 0.08, y0 = box.y0, x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len;
      g.lineWidth = U * 0.05;
      g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 + Math.cos(a) * len * 0.5 - t * U * 0.15, y0 + Math.sin(a) * len * 0.55, x1, y1); g.stroke();
      g.lineWidth = U * 0.03;
      for (const f of [0.45, 0.7]) for (const sd of [-1, 1]) {
        const px = x0 + (x1 - x0) * f, py = y0 + (y1 - y0) * f, b = a + sd * 0.75, l = len * 0.2;
        g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(b) * l, py + Math.sin(b) * l); g.stroke();
      }
    }
  });
}

function dew(P, n, area = [0.3, 0.75]) {
  const { box, r, U } = P, cx = (box.x0 + box.x1) / 2;
  P.layer((g) => {
    for (let i = 0; i < n; i++) {
      const x = cx + (r() - 0.5) * box.w * 0.6, y = box.y0 + box.h * (area[0] + r() * (area[1] - area[0])), sz = U * (0.06 + r() * 0.025);
      g.beginPath(); g.ellipse(x, y, sz, sz * 1.2, 0, 0, Math.PI * 2); g.fill();
    }
  }, C.drop, { lip: 1, shadow: 0.8, depth: 0.6 });
}

// The ruffled edge band printed along the crown: a deeper or wine tone just inside the cut.
function edgeBand(P, color, alpha = 0.75) {
  P.draw((g) => {
    g.strokeStyle = P2.rgba(color, alpha); g.lineWidth = P.U * 0.09; g.lineJoin = "round";
    g.beginPath(); P.pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.stroke();
  });
}

const paintOuter = ({ redTip, drops }) => (P) => {
  P.gradient(P2.shade(C.outer, 0.1), P2.shade(C.outer, -0.2), 0.5); P.felt(1);
  if (redTip) edgeBand(P, C.wine, 0.85); else edgeBand(P, P2.shade(C.outer, -0.25), 0.5);
  veins(P, 7, { spread: 1.15 });
  dew(P, Math.ceil(drops / 2), [0.55, 0.8]);
  P.innerShade(P2.shade(C.outer, -0.6), { alpha: 0.3, blurPx: 10 });
};
const paintHeart = () => (P) => {
  const { box } = P, cx = (box.x0 + box.x1) / 2;
  P.gradient(P2.shade(C.heart, 0.06), P2.shade(C.mid, 0.05), 0.3); P.felt(1);
  // cupped inner leaves as glued layers, palest in the middle
  P.layer((g) => {
    for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * box.w * 0.2, box.y0 + box.h * 0.45, box.w * 0.24, box.h * 0.42, s * -0.35, 0, Math.PI * 2); g.fill(); }
  }, P2.mix(C.mid, C.heart, 0.45), { lip: 0.9 });
  P.layer((g) => { g.beginPath(); g.ellipse(cx, box.y0 + box.h * 0.5, box.w * 0.2, box.h * 0.4, 0, 0, Math.PI * 2); g.fill(); }, C.heart, { lip: 0.9, depth: 0.8 });
  veins(P, 3, { spread: 0.5, reach: 0.7, alpha: 0.6 });
  P.innerShade(P2.shade(C.mid, -0.55), { alpha: 0.25, blurPx: 8 });
};
const paintSkirt = ({ redTip, drops }) => (P) => {
  P.gradient(P2.shade(C.mid, 0.08), P2.shade(C.outer, 0.02), 0.4); P.felt(1);
  if (redTip) edgeBand(P, C.wine, 0.8);
  veins(P, 5, { spread: 1.25, reach: 0.9 });
  dew(P, Math.floor(drops / 2), [0.3, 0.6]);
  P.innerShade(P2.shade(C.outer, -0.5), { alpha: 0.25, blurPx: 8 });
};

function lettuce(x, z, { size = 5, seed = 1, redTip = false, drops = 2, ...o } = {}) {
  const W = size * 1.3, Hh = size;
  return H.stack(x, z, [
    { pts: crown(seed, W, Hh, 11, 0.13), paint: paintOuter({ redTip, drops }), d: -Hh * 0.1 },
    { pts: crown(seed + 1, W * 0.55, Hh * 0.85, 6, 0.09), paint: paintHeart(), d: 0 },
    { pts: crown(seed + 2, W * 0.95, Hh * 0.42, 8, 0.16), paint: paintSkirt({ redTip, drops }), d: Hh * 0.1 },
  ], { sway: 0.6, ...o });
}

// Lettuces that repeat (bed rows) share a few prints: each design printed once at a base size and stamped at any
// size (popup's `materials`); a stack's layers laid out as H.stack does, along its normal toward the camera.
const LETTUCE_BASE = 2.4, LETTUCE_PRINTS = new Map();
function rowLettuce(x, z, { size = 2.4, seed = 1, redTip = false, drops = 1, yaw = 0 } = {}) {
  const key = `${seed}|${redTip}|${drops}`;
  if (!LETTUCE_PRINTS.has(key)) {
    const W = LETTUCE_BASE * 1.3, Hh = LETTUCE_BASE;
    LETTUCE_PRINTS.set(key, [
      [crown(seed, W, Hh, 11, 0.13), paintOuter({ redTip, drops }), -Hh * 0.1],
      [crown(seed + 1, W * 0.55, Hh * 0.85, 6, 0.09), paintHeart(), 0],
      [crown(seed + 2, W * 0.95, Hh * 0.42, 8, 0.16), paintSkirt({ redTip, drops }), Hh * 0.1],
    ].map(([pts, paint, d]) => ({ pts, d, materials: H.printed(pts, paint) })));
  }
  const k = size / LETTUCE_BASE, nx = Math.sin(yaw), nz = Math.cos(yaw);
  return LETTUCE_PRINTS.get(key).map((L) => H.popup(L.pts, null, { x: x + nx * L.d * k, z: z + nz * L.d * k, yaw, scale: k, materials: L.materials, sway: 0.6 }));
}

// A seedling: two fat cotyledons on a short stem, a clod of soil at the foot.
const seedlingShape = () => [[-0.55, 0], [0.55, 0], [0.5, 0.25], [0.12, 0.45], [0.9, 0.9], [0.75, 1.35], [0.15, 1.05], [0, 1.2], [-0.15, 1.05], [-0.75, 1.35], [-0.9, 0.9], [-0.12, 0.45], [-0.5, 0.25]];
function paintSeedling() {
  return (P) => {
    const { box, U } = P, cx = (box.x0 + box.x1) / 2;
    P.fill(C.stem); P.felt(1);
    P.layer((g) => {
      for (const s of [-1, 1]) { g.beginPath(); g.ellipse(cx + s * 0.42, box.y0 + 1.05, 0.42, 0.22, s * 0.45, 0, Math.PI * 2); g.fill(); }
    }, C.mid, { lip: 1 });
    P.draw((g) => {
      g.strokeStyle = P2.rgba(C.vein, 0.65); g.lineWidth = U * 0.05; g.lineCap = "round";
      for (const s of [-1, 1]) { g.beginPath(); g.moveTo(cx + s * 0.12, box.y0 + 0.95); g.lineTo(cx + s * 0.7, box.y0 + 1.2); g.stroke(); }
    });
    P.layer((g) => { g.beginPath(); g.ellipse(cx, box.y0 + 0.12, 0.55, 0.18, 0, 0, Math.PI * 2); g.fill(); }, C.ridge, { lip: 0.7, depth: 0.6 });
    P.innerShade(P2.shade(C.stem, -0.6), { alpha: 0.25, blurPx: 6 });
  };
}
const seedling = (x, z, o = {}) => H.popup(seedlingShape(), paintSeedling(), { x, z, sway: 1.2, scale: 1.6, ...o });

// ---- the farm's props: each a drawn cut-out (drawnPiece: every fill its own glued layer) ----------------------------

// a clump of broad leaves fanning from one foot (fat ellipses, round tips: never a comb of spikes)
const tuftPiece = (seed) => P2.drawnPiece((g, ink) => {
  const r = P2.rng(seed), leaf = (a, L, w) => D.ell(g, Math.sin(a) * L * 0.5, 0.08 + Math.cos(a) * L * 0.5, w, L * 0.5, -a);
  g.fillStyle = ink(C.grassDk);
  for (const a of [-0.75, -0.3, 0.15, 0.6]) leaf(a + (r() - 0.5) * 0.15, 1.05 + r() * 0.3, 0.17);
  g.fillStyle = ink(C.grass);
  for (const a of [-0.5, 0, 0.45]) leaf(a + (r() - 0.5) * 0.15, 0.75 + r() * 0.2, 0.16);
  g.fillStyle = ink(P2.shade(C.grass, -0.25), "print");
  for (const a of [-0.5, 0, 0.45]) { g.save(); g.translate(0, 0.08); g.rotate(-a); D.rect(g, -0.02, 0.1, 0.04, 0.5); g.restore(); }
  g.fillStyle = ink(C.grassDk); D.ell(g, 0, 0.08, 0.32, 0.1);
}, { w: 2.2, h: 1.6, name: "tuft" });

const fencePiece = (len) => P2.drawnPiece((g, ink) => {
  const n = Math.max(2, Math.round(len / 2.2) + 1), step = len / (n - 1);
  g.fillStyle = ink(C.wood);
  D.rect(g, -len / 2 - 0.1, 0.55, len + 0.2, 0.26, 0.05); D.rect(g, -len / 2 - 0.1, 1.15, len + 0.2, 0.26, 0.05);
  g.fillStyle = ink(C.woodLt);
  for (let i = 0; i < n; i++) { const x = -len / 2 + i * step; D.rect(g, x - 0.17, 0, 0.34, 1.75, 0.05); D.ell(g, x, 1.75, 0.17, 0.1); }
  g.fillStyle = ink(C.woodDk, "print");
  for (let i = 0; i < n; i++) { const x = -len / 2 + i * step; D.ell(g, x, 1.32, 0.04, 0.04); D.ell(g, x, 0.7, 0.04, 0.04); }
}, { w: len + 0.6, h: 1.95, name: "fence" });

const postPiece = () => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(C.woodLt); D.rect(g, -0.26, 0, 0.52, 3.1, 0.06);
  g.fillStyle = ink(C.woodDk); D.rect(g, -0.34, 3.0, 0.68, 0.26, 0.06);
  g.fillStyle = ink(C.drop); D.ell(g, 0, 3.5, 0.26, 0.26);              // a blue glass ball on the gatepost
  g.fillStyle = ink(C.cream, "print"); D.ell(g, -0.08, 3.58, 0.07, 0.07);
  g.fillStyle = ink(C.wood, "print"); D.rect(g, -0.05, 0.3, 0.1, 2.4);
}, { w: 0.9, h: 3.85, name: "gatepost" });

const signPiece = () => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(C.woodDk); D.rect(g, -1.7, 0, 0.3, 2.2, 0.05); D.rect(g, 1.4, 0, 0.3, 2.2, 0.05);
  g.fillStyle = ink(C.wood); D.rect(g, -2.3, 1.4, 4.6, 2.1, 0.18);
  g.fillStyle = ink(C.cream); D.rect(g, -2.05, 1.62, 4.1, 1.66, 0.12);
  // a painted lettuce emblem on the left, three painted lines of lettering on the right (the name lives in HTML)
  g.fillStyle = ink(C.outer); D.ell(g, -1.25, 2.45, 0.55, 0.5);
  g.fillStyle = ink(C.heart); D.ell(g, -1.25, 2.4, 0.3, 0.32);
  g.fillStyle = ink(C.wine, "print"); D.rect(g, -0.45, 2.75, 2.1, 0.2, 0.08); D.rect(g, -0.45, 2.35, 1.6, 0.16, 0.07);
  g.fillStyle = ink(C.outer, "print"); D.rect(g, -0.45, 1.98, 1.9, 0.16, 0.07);
}, { w: 4.8, h: 3.6, name: "signboard" });

const canPiece = () => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(P2.shade(C.drop, -0.2)); D.poly(g, [[0.55, 0.55], [0.7, 0.7], [1.45, 1.35], [1.3, 1.5]]);   // the spout
  D.ell(g, 1.42, 1.45, 0.17, 0.12, 0.7);
  g.fillStyle = ink(P2.shade(C.drop, -0.1)); D.rect(g, -0.55, 1.1, 0.95, 0.3, 0.12); D.rect(g, -0.62, 0.55, 0.18, 0.7, 0.08); // handle
  g.fillStyle = ink(C.drop); D.rect(g, -0.7, 0, 1.3, 1.15, 0.16);
  g.fillStyle = ink(C.cream, "print"); D.rect(g, -0.7, 0.5, 1.3, 0.16);
}, { w: 3.4, h: 1.7, name: "watering can" });

const markerPiece = (leaf) => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(C.woodLt); D.rect(g, -0.08, 0, 0.16, 1.6, 0.04);
  g.fillStyle = ink(C.cream); D.rect(g, -0.45, 0.85, 0.9, 1.05, 0.06);
  g.fillStyle = ink(leaf); D.ell(g, 0, 1.45, 0.26, 0.22);
  g.fillStyle = ink(C.wine, "print"); D.rect(g, -0.32, 1.0, 0.64, 0.1, 0.04);
}, { w: 1.1, h: 2.0, name: "row marker" });

const cratePiece = () => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(C.outer); for (let i = 0; i < 4; i++) D.ell(g, -0.75 + i * 0.5, 1.15, 0.32, 0.28);
  g.fillStyle = ink(C.mid); for (let i = 0; i < 3; i++) D.ell(g, -0.5 + i * 0.5, 1.2, 0.22, 0.2);
  g.fillStyle = ink(C.woodLt); D.rect(g, -1.05, 0, 2.1, 1.1, 0.06);
  g.fillStyle = ink(C.wood, "print"); D.rect(g, -1.05, 0.5, 2.1, 0.1); D.rect(g, -0.06, 0, 0.12, 1.1);
}, { w: 2.4, h: 1.6, name: "crate" });

const balePiece = () => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(C.hay); D.rect(g, -1.2, 0, 2.4, 1.35, 0.22);
  g.fillStyle = ink(P2.shade(C.hay, -0.18), "print"); D.rect(g, -0.7, 0, 0.12, 1.35); D.rect(g, 0.58, 0, 0.12, 1.35);
  g.fillStyle = ink(P2.shade(C.hay, 0.12), "print"); for (let i = 0; i < 5; i++) D.rect(g, -1.0 + i * 0.45, 0.85 + (i % 2) * 0.2, 0.3, 0.06);
}, { w: 2.6, h: 1.5, name: "hay bale" });

const scarecrowPiece = () => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(C.woodDk); D.rect(g, -0.12, 0, 0.24, 3.4, 0.04); D.rect(g, -1.5, 2.5, 3.0, 0.2, 0.05);
  g.fillStyle = ink(C.hay); D.poly(g, [[-1.9, 2.35], [-1.45, 2.4], [-1.45, 2.8], [-1.9, 2.85]]); D.poly(g, [[1.9, 2.35], [1.45, 2.4], [1.45, 2.8], [1.9, 2.85]]);
  g.fillStyle = ink(C.wine); D.rect(g, -1.5, 2.3, 3.0, 0.58, 0.1); D.poly(g, [[-0.62, 1.4], [0.62, 1.4], [0.55, 2.85], [-0.55, 2.85]]);
  g.fillStyle = ink(C.denim); D.poly(g, [[-0.5, 1.1], [0.5, 1.1], [0.42, 1.95], [-0.42, 1.95]]);
  g.fillStyle = ink(C.cream); D.ell(g, 0, 3.25, 0.42, 0.45);
  g.fillStyle = ink(C.hay); D.ell(g, 0, 3.6, 0.85, 0.14); D.rect(g, -0.42, 3.6, 0.84, 0.45, 0.14);
  g.fillStyle = ink(C.ink, "print"); D.ell(g, -0.15, 3.3, 0.05, 0.05); D.ell(g, 0.15, 3.3, 0.05, 0.05); D.rect(g, -0.18, 3.08, 0.36, 0.04);
  g.fillStyle = ink(P2.shade(C.wine, -0.3), "print"); D.rect(g, -1.5, 2.55, 3.0, 0.06); D.rect(g, -0.1, 1.45, 0.06, 1.3);
}, { w: 4.0, h: 4.1, name: "scarecrow" });

const mailboxPiece = () => P2.drawnPiece((g, ink) => {
  g.fillStyle = ink(C.woodLt); D.rect(g, -0.16, 0, 0.32, 1.9, 0.04);
  g.fillStyle = ink(C.wine); D.rect(g, 0.55, 2.0, 0.12, 1.1, 0.03); D.rect(g, 0.55, 2.75, 0.55, 0.34, 0.04);   // the flag, up
  g.fillStyle = ink(C.drop); D.rect(g, -0.8, 1.8, 1.6, 0.85, 0.06); D.ell(g, 0, 2.65, 0.8, 0.42);
  g.fillStyle = ink(P2.shade(C.drop, -0.25), "print"); D.ell(g, 0, 2.3, 0.42, 0.36);
  g.fillStyle = ink(C.cream, "print"); D.rect(g, -0.35, 2.1, 0.7, 0.12, 0.04);
}, { w: 2.2, h: 3.2, name: "mailbox" });

// box folds: the potting shed and the barn
const planks = (base, { lines = 7, door = null, window: win = null } = {}) => (P) => {
  const { box } = P;
  P.gradient(P2.shade(base, 0.06), P2.shade(base, -0.12), 0.5); P.felt(1);
  P.draw((g) => {
    g.fillStyle = P2.rgba(P2.shade(base, -0.4), 0.55);
    for (let i = 1; i < lines; i++) g.fillRect(box.x0, box.y0 + (box.h * i) / lines, box.w, box.h * 0.025);
  });
  if (door) P.layer((g) => D.rect(g, box.x0 + box.w * door[0], box.y0, box.w * door[1], box.h * door[2], 0.08), door[3] || C.woodDk, { lip: 1 });
  if (win) {
    P.layer((g) => D.rect(g, box.x0 + box.w * win[0], box.y0 + box.h * win[1], box.w * win[2], box.h * win[3], 0.06), C.cream, { lip: 1 });
    P.layer((g) => D.rect(g, box.x0 + box.w * (win[0] + 0.02), box.y0 + box.h * (win[1] + 0.05), box.w * (win[2] - 0.04), box.h * (win[3] - 0.1), 0.04), "#3b3530", { lip: 0.5, depth: 0.6 });
  }
  P.innerShade(P2.shade(base, -0.6), { alpha: 0.28, blurPx: 10 });
};
const roofPrint = (base) => (P) => {
  P.gradient(P2.shade(base, 0.08), P2.shade(base, -0.12), 0.5); P.felt(1);
  P.marks("scale", { color: P2.shade(base, -0.35), alpha: 0.55, size: 0.12, light: "rgba(255,240,220,0.35)" });
  P.innerShade(P2.shade(base, -0.6), { alpha: 0.3, blurPx: 10 });
};
const barnFront = (P) => {
  planks(C.wine, { lines: 9 })(P);
  const { box } = P, cx = (box.x0 + box.x1) / 2, dw = box.w * 0.36, dh = box.h * 0.62;
  P.layer((g) => D.rect(g, cx - dw / 2, box.y0, dw, dh, 0.06), C.cream, { lip: 1 });
  P.layer((g) => D.rect(g, cx - dw / 2 + 0.18, box.y0, dw - 0.36, dh - 0.18, 0.04), P2.shade(C.wine, -0.15), { lip: 0.6 });
  P.draw((g) => {                                                     // the cream X across the door
    g.strokeStyle = C.cream; g.lineWidth = 0.22; g.lineCap = "round";
    g.beginPath(); g.moveTo(cx - dw / 2 + 0.25, box.y0 + 0.2); g.lineTo(cx + dw / 2 - 0.25, box.y0 + dh - 0.4);
    g.moveTo(cx + dw / 2 - 0.25, box.y0 + 0.2); g.lineTo(cx - dw / 2 + 0.25, box.y0 + dh - 0.4); g.stroke();
  });
  P.layer((g) => D.rect(g, cx - 0.55, box.y0 + box.h * 0.74, 1.1, 0.8, 0.05), C.cream, { lip: 1 });
  P.layer((g) => D.rect(g, cx - 0.42, box.y0 + box.h * 0.74 + 0.12, 0.84, 0.56, 0.04), "#3b3530", { lip: 0.5 });
};

// ---- the farmer: a small paper model (a front card, a profile card behind it, two legs on hip pivots) --------------
function farmerModel() {
  const THREE = H.THREE, g = new THREE.Group(), body = new THREE.Group(); g.add(body);
  const T = 0.05;
  const card = ([pts, paint], seed, { x = 0, y = 0, z = 0, ry = 0, parent = body, back = "mirror" } = {}) => {
    const m = makeCard(pts, { paint, paper: H.paper, thickness: T, edgeWidth: 0.04, pxPerUnit: 72, seed, back, folds: [] });
    m.position.set(x, y, z); m.rotation.y = ry; parent.add(m); return m;
  };
  // one drawing, two prints: the front (face, bib, buttons) and the back (hair, braces), same cut
  const figure = (front) => (g2, ink) => {
    g2.fillStyle = ink(C.wine); D.rect(g2, -0.56, 0.42, 0.24, 0.78, 0.1); D.rect(g2, 0.32, 0.42, 0.24, 0.78, 0.1);   // sleeves
    g2.fillStyle = ink(C.skin); D.ell(g2, -0.44, 0.42, 0.11, 0.11); D.ell(g2, 0.44, 0.42, 0.11, 0.11);                 // hands
    g2.fillStyle = ink(C.wine); D.rect(g2, -0.38, 0.55, 0.76, 0.75, 0.18);                                              // shirt
    g2.fillStyle = ink(C.denim); D.rect(g2, -0.36, 0, 0.72, 0.82, 0.12); D.rect(g2, -0.24, 0.6, 0.48, 0.5, 0.06);      // overalls + bib
    g2.fillStyle = ink(C.skin); D.ell(g2, 0, 1.52, 0.3, 0.32);                                                          // head
    if (!front) { g2.fillStyle = ink(C.hair); D.ell(g2, 0, 1.47, 0.29, 0.27); }
    g2.fillStyle = ink(C.hay); D.ell(g2, 0, 1.76, 0.64, 0.13); D.rect(g2, -0.31, 1.76, 0.62, 0.32, 0.12);              // straw hat
    g2.fillStyle = ink(C.wine, "print"); D.rect(g2, -0.31, 1.8, 0.62, 0.08);
    if (front) {
      g2.fillStyle = ink(C.ink, "print"); D.ell(g2, -0.1, 1.55, 0.035, 0.045); D.ell(g2, 0.1, 1.55, 0.035, 0.045);
      g2.fillStyle = ink("#d99a86", "print"); D.ell(g2, -0.17, 1.44, 0.06, 0.04); D.ell(g2, 0.17, 1.44, 0.06, 0.04);
      g2.fillStyle = ink(C.cream, "print"); D.ell(g2, -0.16, 1.02, 0.035, 0.035); D.ell(g2, 0.16, 1.02, 0.035, 0.035); D.rect(g2, -0.12, 0.7, 0.24, 0.18, 0.03);
    } else {
      g2.fillStyle = ink(P2.shade(C.denim, -0.25), "print"); D.poly(g2, [[-0.2, 0.82], [-0.12, 0.82], [0.2, 1.28], [0.12, 1.28]]); D.poly(g2, [[0.2, 0.82], [0.12, 0.82], [-0.2, 1.28], [-0.12, 1.28]]);
    }
  };
  const front = P2.drawnPiece(figure(true), { w: 1.4, h: 2.1, name: "farmer" });
  const back = P2.drawnPiece(figure(false), { w: 1.4, h: 2.1, name: "farmer back" })[1];
  const HIP = 0.95;
  card([front[0], front[1]], 401, { y: HIP, back });
  // the profile: torso and hat crown seen from the side, a layer behind the front card
  const side = P2.drawnPiece((g2, ink) => {
    g2.fillStyle = ink(P2.shade(C.denim, -0.08)); D.rect(g2, -0.22, 0, 0.44, 0.82, 0.1);
    g2.fillStyle = ink(P2.shade(C.wine, -0.08)); D.rect(g2, -0.2, 0.7, 0.4, 0.6, 0.14);
    g2.fillStyle = ink(C.skin); D.ell(g2, 0.04, 1.5, 0.24, 0.28);
    g2.fillStyle = ink(C.hair); D.ell(g2, -0.08, 1.48, 0.18, 0.26);
    g2.fillStyle = ink(P2.shade(C.hay, -0.06)); D.ell(g2, 0, 1.76, 0.5, 0.11); D.rect(g2, -0.24, 1.76, 0.48, 0.3, 0.1);
  }, { w: 1.1, h: 2.1, name: "farmer side" });
  card(side, 402, { y: HIP, z: -T - 0.03 - 0.27, ry: -Math.PI / 2, back: "mirror" });
  // legs: a trouser card with a boot, on a hip pivot a layer behind the body
  const leg = P2.drawnPiece((g2, ink) => {
    g2.fillStyle = ink(P2.shade(C.denim, -0.12)); D.rect(g2, -0.11, 0.2, 0.22, 0.8, 0.05);
    g2.fillStyle = ink(C.woodDk); D.rect(g2, -0.14, 0, 0.3, 0.24, 0.08);
  }, { w: 0.4, h: 1.05, name: "farmer leg" });
  const legs = [-0.17, 0.17].map((x, i) => {
    const hip = new THREE.Group(); hip.position.set(x, HIP, -0.14); body.add(hip);
    card(leg, 410 + i, { y: -HIP, parent: hip });
    return hip;
  });
  g.userData.stride = (walked, gait) => {
    const a = Math.sin(walked * 2.4) * 0.5 * gait;
    legs[0].rotation.x = a; legs[1].rotation.x = -a;
    body.position.y = Math.abs(Math.cos(walked * 2.4)) * 0.05 * gait;
  };
  return g;
}

// ---- placing the farm ---------------------------------------------------------------------------------------------
const rnd = P2.rng(41);
const jit = (a = 0.28) => (rnd() - 0.5) * a;        // the small turn every card gets: nothing stands square
const put = ([pts, paint], [x, z], o = {}) => H.popup(pts, paint, { x, z, yaw: jit(), ...o });
// a prop that repeats: printed once under its name, stamped wherever it stands
const STAMPS = new Map();
const stamp = (name, make, [x, z], o = {}) => {
  if (!STAMPS.has(name)) { const [pts, paint] = make(); STAMPS.set(name, { pts, materials: H.printed(pts, paint) }); }
  const S = STAMPS.get(name);
  return H.popup(S.pts, null, { x, z, yaw: jit(), materials: S.materials, ...o });
};
const BUSY = [];   // spots the verge dressing keeps clear of: the stops' own pieces
const ANCHOR = {}; // each stop's landmark [x, z]: the camera leans toward it as the farmer arrives

if (IS_TEST) {
  // ---- ?test: the material on a few cards under the final light and lens (workflow step 2) ----
  lettuce(4, -7, { size: 5, seed: 3, drops: 3 });
  lettuce(-4, -3, { size: 4, seed: 8, redTip: true });
  H.popup(seedlingShape(), paintSeedling(), { x: 9.5, z: -2.5, sway: 1.2, scale: 1.8 });
  H.popup(seedlingShape(), paintSeedling(), { x: -1, z: -11, sway: 1.2, scale: 1.5 });
} else {
  // four tuft designs, each printed once and stamped on every tuft that uses it (the build's biggest saving)
  const TUFTS = [0, 1, 2, 3].map((s) => { const [pts, paint] = tuftPiece(70 + s); return { pts, materials: H.printed(pts, paint) }; });
  const mark = (p, r = 3) => (BUSY.push([p[0], p[1], r]), p);

  // gate: two gateposts across the lane's mouth, fences running off both ways, the signboard on the left
  for (const s of [-1, 1]) {
    put(postPiece(), mark(beside(0.02, s, 3.1), 2));
    for (let k = 0; k < 3; k++) stamp("fence", () => fencePiece(4.4), mark(beside(0.02, s, 5.7 + k * 4.6, (rnd() - 0.5) * 0.4), 2.5), { yaw: jit(0.12) });
  }
  put(signPiece(), mark(beside(0.075, -1, 6.6), 3.5), { scale: 1.1 });
  ANCHOR.gate = beside(0.06, -1, 2.5);

  // the shared lettuce: the big one in its bed, seedlings around it, the watering can, a row marker
  {
    const B = BEDS[0];
    ANCHOR.lettuce = bedPt(B, 0, 0);
    lettuce(...mark(bedPt(B, 0.5, 0.2), 6), { size: 7.5, seed: 3, drops: 4 });
    [[-4.5, -2.6], [-3, 2.8], [4.2, -2.8], [5.2, 2.4], [-5.4, 0.4]].forEach(([a, b], i) => seedling(...bedPt(B, a, b), { scale: 1.4 + (i % 3) * 0.2 }));
    put(canPiece(), mark(beside(B.u + 0.035, 1, 4.6), 2), { scale: 1.1 });
    put(markerPiece(C.mid), bedPt(B, -5.2, -3.4), { sway: 0.4 });
  }

  // three work beds: rows of lettuce (one bed red-tipped, one young), a marker per bed, a crate and a bale
  ANCHOR.work = beside(at("work") + 0.05, 1, 3);
  BEDS.slice(1, 4).forEach((B, bi) => {
    mark([B.cx, B.cz], 7);
    const hd = B.dep / 2, pitch = B.dep / B.rows;
    for (let r = 0; r < B.rows; r++) {
      const b = -hd + pitch * (r + 0.5), n = 4;
      for (let i = 0; i < n; i++) {
        const a = -B.len / 2 + 1.6 + (i + (r % 2) * 0.5) * ((B.len - 3.2) / n), [x, z] = bedPt(B, a, b);
        if (bi === 2 && (i + r) % 2) seedling(x, z, { scale: 1.3 });
        else rowLettuce(x, z, { size: bi === 2 ? 1.8 : 2.2 + rnd() * 0.5, seed: 100 + ((r * 5 + i) % 3) * 7, redTip: bi === 1, drops: 1, yaw: jit() });
      }
    }
    put(markerPiece(bi === 1 ? C.wine : C.mid), bedPt(B, -B.len / 2 - 0.4, -hd - 0.3), { sway: 0.4 });
    if (bi === 0) put(cratePiece(), mark(beside(B.u + 0.03, -1, 4.8), 2));
    if (bi === 1) stamp("bale", balePiece, mark(beside(B.u - 0.03, 1, 4.9), 2));
  });

  // the potting shed (projects): a box fold right of the lane, a crate of greens and a can by its door
  {
    const [x, z] = mark(beside(at("shed"), 1, 9.5), 6);
    ANCHOR.shed = [x, z];
    H.popup(null, null, { node: boxFold({ w: 5.6, d: 4.2, wallH: 3.5, roofH: 1.9, paper: H.paper, seed: 61, print: H.cardOpts(x, z),
      paints: { front: planks(C.woodLt, { lines: 8, door: [0.12, 0.26, 0.78], window: [0.5, 0.42, 0.34, 0.34] }), gable: planks(C.woodLt, { lines: 8 }), roof: roofPrint(C.roof) } }),
      x, z, height: 5.4, yaw: -0.2 });
    put(cratePiece(), mark(beside(at("shed") - 0.035, 1, 5.2), 2));
    put(canPiece(), mark(beside(at("shed") + 0.03, 1, 5), 2));
  }

  // the barn (education): big, wine red, left of the lane; hay bales out front
  {
    const [x, z] = mark(beside(at("barn"), -1, 13), 9);
    ANCHOR.barn = [x, z];
    H.popup(null, null, { node: boxFold({ w: 8.6, d: 6, wallH: 4.8, roofH: 3.1, paper: H.paper, seed: 71, print: H.cardOpts(x, z),
      paints: { front: barnFront, gable: planks(C.wine, { lines: 9 }), roof: roofPrint(C.roof) } }),
      x, z, height: 7.9, yaw: 0.25 });
    stamp("bale", balePiece, mark(beside(at("barn") - 0.02, -1, 6), 2));
    stamp("bale", balePiece, mark(beside(at("barn") + 0.025, -1, 5.6), 2), { scale: 0.9 });
  }

  // the scarecrow (about): in its own small patch of lettuce
  {
    const B = BEDS[4];
    ANCHOR.scarecrow = bedPt(B, 0, 0);
    put(scarecrowPiece(), mark(bedPt(B, 0, 0.3), 4), { sway: 0.5, scale: 1.1 });
    [[-3.4, -1.8], [3.4, -1.6], [-3.6, 1.8], [3.2, 2.0]].forEach(([a, b], i) => rowLettuce(...bedPt(B, a, b), { size: 2.2, seed: 100 + (i % 3) * 7, redTip: i % 2 === 1, drops: 1, yaw: jit() }));
  }

  // the mailbox (contact): at the lane's end, flag up
  put(mailboxPiece(), mark(beside(at("mailbox"), -1, 3.8), 2.5), { scale: 1.15 });
  ANCHOR.mailbox = beside(at("mailbox"), -1, 1.5);
  stamp("fence", () => fencePiece(4.4), mark(beside(at("mailbox") + 0.005, 1, 4.6), 2.5), { yaw: jit(0.12) });

  // dressing: tufts along both verges, kept off the stops' pieces
  for (let u = 0.03; u < 1; u += 0.012) {
    for (const s of [-1, 1]) {
      if (rnd() < 0.45) continue;
      const p = beside(u, s, 3.3 + rnd() * 1.4, (rnd() - 0.5) * 0.6);
      if (BUSY.some(([bx, bz, r]) => Math.hypot(p[0] - bx, p[1] - bz) < r)) continue;
      const T = TUFTS[(rnd() * 4) | 0];
      H.popup(T.pts, null, { x: p[0], z: p[1], yaw: jit(), materials: T.materials, sway: 1, scale: 0.8 + rnd() * 0.5 });
    }
  }
}

// ---- the walk: scroll -> u -> the farmer on the lane, the camera behind him, the pieces folding up as he nears ------
if (!IS_TEST) {
  const pieces = H.hinges.slice();
  for (const h of pieces) { h.u = laneU(h.x, h.z); h.up = false; }
  const start = laneAt(0);
  const farmerNode = farmerModel();
  const farmer = H.popup(null, null, { node: farmerNode, height: 3.1, x: start.x, z: start.z, scale: 1.2, level: true });
  const AHEAD = 0.075;   // a piece rises when the farmer is this far (of the lane) from it

  const scrollU = () => { const max = document.documentElement.scrollHeight - innerHeight; return max > 0 ? scrollY / max : 0; };
  const FIXED = Q.has("u");
  let uTarget = FIXED ? clamp01(Number(Q.get("u"))) : scrollU(), u = uTarget, heading = 0, walked = 0, gait = 0;
  const camT = new H.THREE.Vector3();
  const CAM_LEAD = 0.05;
  // where the camera looks: a little ahead of the farmer along the lane, leaning toward the landmark of the stop he is
  // at (harder on a tall phone frame, whose narrow view would otherwise lose the landmark off its side)
  const camAim = () => {
    const p = laneAt(u), a = laneAt(u + CAM_LEAD);
    let x = p.x * 0.45 + a.x * 0.55, z = p.z * 0.45 + a.z * 0.55;
    const pull = H.frame.aspect < 1 ? 0.55 : 0.45;
    for (const st of STOPS) {
      const an = ANCHOR[st.id];
      if (!an) continue;
      const d = Math.abs(u - (st.u + LEAD * 0.5)) / 0.07, w = d >= 1 ? 0 : (1 - d * d) ** 2 * pull;
      x += (an[0] - x) * w; z += (an[1] - z) * w;
    }
    return [x, z];
  };
  const snapCam = () => { const [x, z] = camAim(); camT.set(x, 1.4, z); };
  const headingAt = (uu) => { const p = laneAt(uu); return Math.atan2(p.tx, p.tz); };
  heading = headingAt(u); snapCam();
  if (!FIXED) addEventListener("scroll", () => { uTarget = scrollU(); }, { passive: true });

  H.cue(0.05, () => H.fold(farmer, true));
  H.onRestart(() => { u = uTarget; heading = headingAt(u); walked = 0; gait = 0; snapCam(); for (const h of pieces) h.up = false; });
  H.onStep((time, dt) => {
    const prev = u;
    u += (uTarget - u) * (1 - Math.exp(-dt * 3.5));
    if (Math.abs(uTarget - u) < 1e-5) u = uTarget;
    const p = laneAt(u), d = Math.abs(u - prev) * LEN;
    walked += d;
    gait += ((d / Math.max(dt, 1e-4) > 0.3 ? 1 : 0) - gait) * (1 - Math.exp(-dt * 8));
    // he faces the way he walks (back up the lane when scrolling back)
    const want = Math.atan2(p.tx, p.tz) + (u < prev - 1e-6 ? Math.PI : 0);
    let dh = want - heading; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
    heading += dh * (1 - Math.exp(-dt * 6));
    farmer.group.position.x = p.x; farmer.group.position.z = p.z; farmer.group.rotation.y = heading;
    farmerNode.userData.stride(walked, gait);
    // pieces rise as he comes within reach and fold flat again when he goes back past them
    for (const h of pieces) {
      const rise = h.u < u + AHEAD;
      if (rise === h.up) continue;
      h.up = rise;
      H.fold(h, rise, rise ? 0.03 + ((h.id * 0.618) % 1) * 0.3 : ((h.id * 0.618) % 1) * 0.12);
    }
  });

  // the camera: behind the farmer, a little ahead of him along the lane, smoothed
  H.setCameraController((time, dt, ctx) => {
    const [ax, az] = camAim();
    const k = dt ? 1 - Math.exp(-dt * 4) : 1;
    camT.x += (ax - camT.x) * k; camT.z += (az - camT.z) * k;
    ctx.target.copy(camT);
    const [cx, cy, cz] = polarCameraPos({ target: [camT.x, camT.y, camT.z], azim: 0.1, pitchDeg: 46, dist: H.frame.aspect < 1 ? 46 : 40, time, drift: 0.1 });   // the lens focuses on the target
    ctx.camera.position.set(cx, cy, cz); ctx.camera.lookAt(ctx.target);
    if (ctx.target.distanceTo(ctx.shadowAt) > 2) { ctx.shadowAt.copy(ctx.target); ctx.fitShadow(ctx.lights, ctx.shadowAt); }
  });

  if (import.meta.env?.DEV) window.__walk = { STOPS, laneAt, setU: (v) => { uTarget = clamp01(v); }, get u() { return u; } };
}

H.start();
