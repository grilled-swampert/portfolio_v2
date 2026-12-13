// Procedural building models. Each kind takes the footprint (W x D tiles) and returns a
// list of parts in local tile coordinates (z and heights in pixels). The painter rotates
// and draws them. Add a kind here and reference it from data/buildings.js.
//
// Part types: box, gable, dome, cyl, spire, antenna, dish, fans, solar, garden, helipad,
// crown, clock, smoke. Boxes take: tone, win {style, lit}, cornice.
// The first box is the "main" body: it gets the door, the sign and the hit area.

const box = (x, y, w, d, z, h, tone = "body", win = { style: "grid", lit: 0.5 }, extra = {}) => ({
  type: "box",
  x,
  y,
  w,
  d,
  z,
  h,
  tone,
  win,
  ...extra,
});
const ac = (x, y, z) => box(x, y, 0.45, 0.45, z, 5, "metal", { style: "none" }, { cornice: false });

export const KINDS = {
  systemsCentre(W, D) {
    return [
      box(0, 0, W, D, 0, 46, "body", { style: "bands", lit: 0.55 }),
      box(0.55, 0.55, W - 1.1, D - 1.1, 46, 24, "body", { style: "grid", lit: 0.5 }),
      ac(W - 0.5, 0.15, 46),
      ac(0.15, D - 0.5, 46),
      { type: "dish", cx: W - 1.0, cy: 1.1, z: 70, r: 6 },
      { type: "antenna", cx: 1.2, cy: 1.2, z: 70, h: 26 },
    ];
  },

  dataHub(W, D) {
    return [
      box(0, 0, W, D, 0, 34, "dark", { style: "vents", lit: 0.6 }),
      { type: "fans", x: 0.35, y: 0.35, w: W - 0.7, d: D - 0.7, z: 34 },
      ac(W - 0.6, D - 0.6, 34),
    ];
  },

  backendOffice(W, D) {
    return [
      box(0, 0, W, D, 0, 70, "body", { style: "grid", lit: 0.6 }),
      box(0.45, 0.45, W - 0.9, D - 0.9, 70, 26, "body", { style: "grid", lit: 0.55 }),
      ac(0.1, 0.1, 70),
      { type: "antenna", cx: W / 2, cy: D / 2, z: 96, h: 20 },
    ];
  },

  aiResearch(W, D) {
    return [
      box(0, 0, W, D, 0, 30, "stone", { style: "tall", lit: 0.6 }),
      box(0.6, 0.6, W - 1.2, D - 1.2, 30, 28, "glass", { style: "strips", lit: 0.55 }),
      { type: "dome", cx: W / 2, cy: D / 2, z: 58, r: 22, tone: "dome" },
      { type: "antenna", cx: W - 0.4, cy: 0.4, z: 30, h: 18 },
    ];
  },

  factory(W, D) {
    const n = Math.max(2, Math.round(W / 1.25));
    const parts = [box(0, 0, W, D, 0, 28, "metal", { style: "bands", lit: 0.45 })];
    for (let i = 0; i < n; i++) {
      parts.push({ type: "gable", x: (i * W) / n, y: 0, w: W / n, d: D, z: 28, h: 11, axis: "y", tone: "roof", skylight: true });
    }
    parts.push({ type: "cyl", cx: W - 0.45, cy: 0.45, z: 0, r: 5, h: 62, tone: "brick", order: 5 });
    parts.push({ type: "smoke", cx: W - 0.45, cy: 0.45, z: 62 });
    return parts;
  },

  visionLab(W, D) {
    return [
      box(0, 0, W, D, 0, 40, "glass", { style: "grid", lit: 0.5 }),
      { type: "dish", cx: W / 2, cy: D / 2, z: 40, r: 14, lens: true },
    ];
  },

  exchange(W, D) {
    return [
      box(0, 0, W, D, 0, 44, "stone", { style: "columns", lit: 0.6, ticker: true }),
      { type: "gable", x: 0.3, y: 0.3, w: W - 0.6, d: D - 0.6, z: 44, h: 12, axis: "x", tone: "stone" },
      { type: "antenna", cx: W - 0.5, cy: 0.5, z: 44, h: 14 },
    ];
  },

  slimTower(W, D) {
    return [
      box(0.25, 0.25, W - 0.5, D - 0.5, 0, 118, "glass", { style: "strips", lit: 0.5 }),
      box(0.7, 0.7, W - 1.4, D - 1.4, 118, 20, "glass", { style: "strips", lit: 0.6 }),
      { type: "crown", x: 0.7, y: 0.7, w: W - 1.4, d: D - 1.4, z: 136 },
      { type: "spire", cx: W / 2, cy: D / 2, z: 138, h: 34, s: 0.22 },
    ];
  },

  marketResearch(W, D) {
    return [
      box(0, 0, W, D, 0, 56, "body", { style: "grid", lit: 0.55 }),
      box(0.5, 0.5, W - 1, D - 1, 56, 16, "body", { style: "bands", lit: 0.5 }),
      ac(0.15, 0.15, 56),
    ];
  },

  observatory(W, D) {
    return [
      box(0, 0, W, D, 0, 22, "stone", { style: "sparse", lit: 0.6 }),
      { type: "cyl", cx: W / 2, cy: D / 2, z: 22, r: 30, h: 12, tone: "stone" },
      { type: "dome", cx: W / 2, cy: D / 2, z: 34, r: 28, tone: "dome", slit: true },
    ];
  },

  simLab(W, D) {
    return [
      box(0, 0, W, D, 0, 38, "body", { style: "bands", lit: 0.55 }),
      { type: "solar", x: 0.3, y: 0.3, w: W - 1.4, d: D - 0.6, z: 38 },
      { type: "cyl", cx: W - 0.55, cy: 0.6, z: 38, r: 7, h: 14, tone: "metal" },
      { type: "cyl", cx: W - 0.55, cy: 1.5, z: 38, r: 7, h: 14, tone: "metal" },
    ];
  },

  mathInstitute(W, D) {
    return [
      box(0, 0, W, D, 0, 40, "stone", { style: "tall", lit: 0.6 }),
      { type: "gable", x: 0, y: 0, w: W, d: D, z: 40, h: 16, axis: "y", tone: "roof" },
      { type: "clock", side: "E", z: 30 },
      { type: "clock", side: "S", z: 30 },
    ];
  },

  university(W, D) {
    return [
      box(0, 0, W, D, 0, 38, "stone", { style: "tall", lit: 0.6 }),
      { type: "gable", x: 0, y: 0, w: W, d: D, z: 38, h: 18, axis: "x", tone: "terracotta" },
      box(W / 2 - 0.5, 0.15, 1, 1, 42, 40, "stone", { style: "sparse", lit: 0.7 }, { order: 5 }),
      { type: "spire", cx: W / 2, cy: 0.65, z: 82, h: 20, s: 0.5, order: 6 },
    ];
  },

  library(W, D) {
    return [
      box(0, 0, W, D, 0, 34, "stone", { style: "columns", lit: 0.65 }),
      { type: "garden", x: 0.25, y: 0.25, w: W - 0.5, d: D - 0.5, z: 34 },
    ];
  },

  archives(W, D) {
    return [
      box(0, 0, W, D, 0, 30, "stone", { style: "sparse", lit: 0.4 }),
      box(0.6, 0.6, W - 1.2, D - 1.2, 30, 8, "stone", { style: "none" }),
      ac(W - 0.6, 0.15, 30),
    ];
  },

  headquarters(W, D) {
    return [
      box(0, 0, W, D, 0, 24, "stone", { style: "grid", lit: 0.7 }),
      box(0.5, 0.5, W - 1, D - 1, 24, 150, "glass", { style: "strips", lit: 0.6 }),
      box(0.85, 0.85, W - 1.7, D - 1.7, 174, 26, "glass", { style: "strips", lit: 0.7 }),
      { type: "crown", x: 0.5, y: 0.5, w: W - 1, d: D - 1, z: 172 },
      { type: "crown", x: 0.85, y: 0.85, w: W - 1.7, d: D - 1.7, z: 198 },
      { type: "helipad", x: 0.85, y: 0.85, w: W - 1.7, d: D - 1.7, z: 200 },
      { type: "antenna", cx: 1.0, cy: 1.0, z: 200, h: 30 },
    ];
  },

  townHall(W, D) {
    return [
      box(0, 0, W, D, 0, 34, "stone", { style: "columns", lit: 0.6 }),
      { type: "cyl", cx: W / 2, cy: D / 2, z: 34, r: 16, h: 10, tone: "stone" },
      { type: "dome", cx: W / 2, cy: D / 2, z: 44, r: 16, tone: "copper" },
      { type: "spire", cx: W / 2, cy: D / 2, z: 58, h: 12, s: 0.12 },
      { type: "clock", side: "S", z: 26 },
    ];
  },

  recordsOffice(W, D) {
    return [
      box(0, 0, W, D, 0, 46, "brick", { style: "grid", lit: 0.6 }),
      { type: "gable", x: 0, y: 0, w: W, d: D, z: 46, h: 12, axis: "x", tone: "roof" },
    ];
  },

  // ── generic kinds for buildings the city grows on its own ──────────
  modern(W, D) {
    return [
      box(0, 0, W, D, 0, 48, "body", { style: "bands", lit: 0.5 }),
      ac(0.2, 0.2, 48),
      ac(W - 0.7, D - 0.7, 48),
    ];
  },
  glass(W, D) {
    return [
      box(0, 0, W, D, 0, 52, "glass", { style: "strips", lit: 0.5 }),
      box(0.5, 0.5, W - 1, D - 1, 52, 18, "glass", { style: "strips", lit: 0.5 }),
    ];
  },
  tower(W, D) {
    return [
      box(0.3, 0.3, W - 0.6, D - 0.6, 0, 96, "glass", { style: "strips", lit: 0.5 }),
      { type: "antenna", cx: W / 2, cy: D / 2, z: 96, h: 18 },
    ];
  },
  lab(W, D) {
    return [
      box(0, 0, W, D, 0, 30, "body", { style: "bands", lit: 0.5 }),
      { type: "dome", cx: W / 2, cy: D / 2, z: 30, r: 16, tone: "dome" },
    ];
  },
  classic(W, D) {
    return [
      box(0, 0, W, D, 0, 32, "stone", { style: "tall", lit: 0.5 }),
      { type: "gable", x: 0, y: 0, w: W, d: D, z: 32, h: 12, axis: "x", tone: "terracotta" },
    ];
  },
  kiosk(W, D) {
    return [
      box(0.2, 0.2, W - 0.4, D - 0.4, 0, 20, "brick", { style: "sparse", lit: 0.5 }),
      { type: "gable", x: 0.1, y: 0.1, w: W - 0.2, d: D - 0.2, z: 20, h: 8, axis: "x", tone: "terracotta" },
    ];
  },
};
