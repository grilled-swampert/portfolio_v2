// Paints a building, from one camera orientation and in one of four states, onto a canvas.
import { C, tone } from "./palette.js";
import { KINDS } from "./buildingKinds.js";
import { fillPoly, fillEllipse, line, makeCanvas, mix, px, rgba, rng, shade, desaturate } from "./pixel.js";
import { rotatePoint, rotateRect, rotateSide } from "../systems/iso.js";

const PAD = 3;
const RECT_TYPES = new Set(["box", "gable", "fans", "solar", "garden", "helipad", "crown"]);
const POINT_TYPES = new Set(["dome", "cyl", "spire", "antenna", "dish", "smoke"]);

function rotatePart(p, r, W, D) {
  const q = { ...p };
  if (RECT_TYPES.has(p.type)) {
    const rr = rotateRect(p.x, p.y, p.w, p.d, r, W, D);
    Object.assign(q, rr);
    if (p.type === "gable" && r % 2) q.axis = p.axis === "x" ? "y" : "x";
  } else if (POINT_TYPES.has(p.type)) {
    const pt = rotatePoint(p.cx, p.cy, r, W, D);
    q.cx = pt.x;
    q.cy = pt.y;
  } else if (p.side) {
    q.side = rotateSide(p.side, r);
  }
  return q;
}

function partTop(p) {
  switch (p.type) {
    case "box":
    case "cyl":
    case "gable":
      return p.z + p.h;
    case "dome":
      return p.z + p.r + 2;
    case "spire":
    case "antenna":
      return p.z + p.h + 3;
    case "dish":
      return p.z + p.r + 6;
    case "smoke":
      return p.z;
    default:
      return p.z + 6;
  }
}

function depthKey(p) {
  if (RECT_TYPES.has(p.type)) return p.x + p.w + p.y + p.d;
  if (POINT_TYPES.has(p.type)) return p.cx + p.cy + 0.01;
  return 0;
}

/**
 * @param def  { id, kind, w, d, entrance, color, state }
 * @param rot  0..3
 * @returns { canvas, ox, oy, hit, lights, topZ, w, d }
 */
export function paintBuilding(def, rot) {
  const state = def.state || "operational";
  const W0 = def.w;
  const D0 = def.d;
  const W = rot % 2 ? D0 : W0;
  const D = rot % 2 ? W0 : D0;
  const model = (KINDS[def.kind] || KINDS.modern)(W0, D0, def);
  const parts = model.map((p, i) => ({ ...rotatePart(p, rot, W0, D0), index: i, worldSide: p.side }));
  const main = parts.find((p) => p.type === "box") || parts[0];

  let maxTop = 0;
  for (const p of parts) maxTop = Math.max(maxTop, partTop(p));
  const mainTop = Math.max(...parts.filter((p) => p.type === "box").map((p) => p.z + p.h), 20);
  let headroom = maxTop + 10;
  let extraRight = 0;
  if (state === "construction") {
    headroom = Math.max(headroom, Math.round(mainTop * 0.75) + 64);
    extraRight = 48;
  }
  if (state === "planned") headroom = mainTop + 16;

  const cw = (W + D) * 32 + PAD * 2 + extraRight;
  const ch = headroom + (W + D) * 16 + PAD * 2 + 2;
  const { c, ctx } = makeCanvas(cw, ch);
  const ox = D * 32 + PAD;
  const oy = headroom + PAD;
  const P = (x, y, z = 0) => ({ x: ox + (x - y) * 32, y: oy + (x + y) * 16 - z });
  const lights = [];
  const g = { ctx, P, W, D, state, def, rot, lights };

  if (state === "planned") {
    paintPlanned(g, main);
  } else if (state === "construction") {
    paintConstruction(g, parts, main, mainTop);
  } else {
    // contact shadow on the ground, offset toward the lower right (light from upper left)
    fillPoly(ctx, [P(0, 0), P(W + 0.25, 0), P(W + 0.25, D + 0.25), P(0, D + 0.25)], "rgba(3,8,16,0.45)");
    const sorted = [...parts].sort(
      (a, b) => (a.order || 0) - (b.order || 0) || a.z - b.z || depthKey(a) - depthKey(b)
    );
    for (const p of sorted) paintPart(g, p, p === main);
    if (state === "archived") paintDecay(g, main);
  }

  const hitTop = state === "planned" ? main.z + main.h : mainTop;
  const hit = [P(0, 0, hitTop), P(W, 0, hitTop), P(W, 0), P(W, D), P(0, D), P(0, D, hitTop)];
  return { canvas: c, ox, oy, hit, lights, topZ: hitTop, w: W, d: D };
}

// ── parts ──────────────────────────────────────────────────────────
function paintPart(g, p, isMain) {
  switch (p.type) {
    case "box":
      return paintBox(g, p, isMain);
    case "gable":
      return paintGable(g, p);
    case "dome":
      return paintDome(g, p);
    case "cyl":
      return paintCyl(g, p);
    case "spire":
      return paintSpire(g, p);
    case "antenna":
      return paintAntenna(g, p);
    case "dish":
      return paintDish(g, p);
    case "fans":
      return paintFans(g, p);
    case "solar":
      return paintSolar(g, p);
    case "garden":
      return paintGarden(g, p);
    case "helipad":
      return paintHelipad(g, p);
    case "crown":
      return paintCrown(g, p);
    case "clock":
      return paintClock(g, p);
    case "smoke":
      if (g.state === "operational") {
        const s = g.P(p.cx, p.cy, p.z);
        g.lights.push({ kind: "smoke", x: s.x, y: s.y });
      }
      return;
  }
}

function faceFns(P, b) {
  return {
    S: { len: b.w, at: (u, z) => P(b.x + u, b.y + b.d, z) },
    E: { len: b.d, at: (u, z) => P(b.x + b.w, b.y + u, z) },
  };
}

function quad(F, u0, u1, z0, z1) {
  return [F.at(u0, z1), F.at(u1, z1), F.at(u1, z0), F.at(u0, z0)];
}

function paintBox(g, b, isMain) {
  const { ctx, P, state, def } = g;
  const t = tone(b.tone, state);
  const top = b.z + b.h;
  const faces = faceFns(P, b);

  fillPoly(ctx, quad(faces.S, 0, b.w, b.z, top), t.left);
  fillPoly(ctx, quad(faces.E, 0, b.d, b.z, top), t.right);
  if (b.z === 0) {
    // ambient occlusion where walls meet the ground
    fillPoly(ctx, quad(faces.S, 0, b.w, 0, 3), shade(t.left, -0.3));
    fillPoly(ctx, quad(faces.E, 0, b.d, 0, 3), shade(t.right, -0.3));
  }

  const lit = state === "archived" ? 0.04 : (b.win && b.win.lit) || 0;
  for (const side of ["S", "E"]) {
    const worldSide = rotateSide(side, (4 - g.rot) % 4);
    const r = rng(`${def.id}:${b.index}:${worldSide}`);
    paintWindows(g, faces[side], b, side, b.win ? b.win.style : "none", lit, r, t);
  }

  // roof
  const roof = [P(b.x, b.y, top), P(b.x + b.w, b.y, top), P(b.x + b.w, b.y + b.d, top), P(b.x, b.y + b.d, top)];
  fillPoly(ctx, roof, t.top);
  if (b.cornice !== false && b.w > 0.8 && b.d > 0.8) {
    const i = 0.14;
    fillPoly(
      ctx,
      [P(b.x + i, b.y + i, top), P(b.x + b.w - i, b.y + i, top), P(b.x + b.w - i, b.y + b.d - i, top), P(b.x + i, b.y + b.d - i, top)],
      shade(t.top, -0.12)
    );
  }
  // edge highlights: back-left roof edges and the front vertical corner
  line(ctx, P(b.x, b.y + b.d, top).x, P(b.x, b.y + b.d, top).y, P(b.x, b.y, top).x, P(b.x, b.y, top).y, t.edge);
  line(ctx, P(b.x, b.y, top).x, P(b.x, b.y, top).y, P(b.x + b.w, b.y, top).x, P(b.x + b.w, b.y, top).y, t.edge);
  const fc = P(b.x + b.w, b.y + b.d, top);
  const fb = P(b.x + b.w, b.y + b.d, b.z);
  line(ctx, fc.x, fc.y, fb.x, fb.y - 1, shade(t.left, 0.12));
  // lit rim along the front roof edges
  line(ctx, P(b.x, b.y + b.d, top).x, P(b.x, b.y + b.d, top).y, fc.x, fc.y, shade(t.top, 0.1));

  if (isMain) paintEntrance(g, b, faces, t);
}

function paintWindows(g, F, b, side, style, lit, r, t) {
  const { ctx, state } = g;
  if (!style || style === "none") return;
  const span = F.len * 32;
  const z0 = b.z;
  const z1 = b.z + b.h;
  const glass = b.tone === "glass";
  const dark = glass ? C.glassDark : C.winDark;
  const pick = () => {
    const v = r();
    if (state === "archived") return v < 0.25 ? "boarded" : v < 0.28 ? C.litDim : dark;
    if (v < lit * 0.62) return C.lit;
    if (v < lit) return C.litDim;
    return dark;
  };
  const win = (u0, u1, za, zb, col) => {
    if (col === "boarded") {
      fillPoly(ctx, quad(F, u0, u1, za, zb), "#4A3A2E");
      const a = F.at(u0, zb);
      const c = F.at(u1, za);
      line(ctx, a.x, a.y, c.x, c.y - 1, "#2A2019");
      return;
    }
    fillPoly(ctx, quad(F, u0, u1, za, zb), col);
    if (col === C.lit) fillPoly(ctx, quad(F, u0, u1, zb - 1, zb), C.litHot);
  };
  const U = (sx) => sx / 32;

  if (style === "grid" || style === "sparse" || style === "tall") {
    const gx = style === "sparse" ? 11 : style === "tall" ? 8 : 7;
    const ww = 3;
    const wh = style === "tall" ? 8 : 4;
    const gy = style === "tall" ? 14 : 9;
    for (let sx = 4; sx + ww <= span - 3; sx += gx) {
      for (let zz = z0 + 6; zz + wh <= z1 - 4; zz += gy) {
        win(U(sx), U(sx + ww), zz, zz + wh, pick());
      }
    }
  } else if (style === "bands") {
    for (let zz = z0 + 6; zz + 4 <= z1 - 4; zz += 9) {
      fillPoly(ctx, quad(F, U(3), U(span - 3), zz, zz + 4), dark);
      for (let sx = 3; sx + 5 <= span - 3; sx += 6) {
        const col = pick();
        if (col !== dark) win(U(sx), U(sx + 5), zz, zz + 4, col);
      }
      // mullions
      for (let sx = 3; sx <= span - 3; sx += 6) fillPoly(ctx, quad(F, U(sx), U(sx + 1), zz, zz + 4), shade(t.left, -0.2));
    }
  } else if (style === "strips") {
    for (let sx = 3; sx + 3 <= span - 2; sx += 5) {
      fillPoly(ctx, quad(F, U(sx), U(sx + 3), z0 + 4, z1 - 3), side === "S" ? C.glassLine : C.glassDark);
      for (let zz = z0 + 4; zz + 5 <= z1 - 3; zz += 6) {
        const col = pick();
        if (col !== dark) win(U(sx), U(sx + 3), zz + 1, zz + 5, col);
      }
    }
  } else if (style === "vents") {
    for (let sx = 3; sx < span - 2; sx += 3) fillPoly(ctx, quad(F, U(sx), U(sx + 1), z0 + 5, z1 - 5), shade(t.left, -0.35));
    for (let zz = z0 + 8; zz < z1 - 6; zz += 7) {
      for (let sx = 5; sx < span - 4; sx += 9) {
        const v = r();
        if (state === "archived") continue;
        if (v < lit) {
          const p = F.at(U(sx), zz);
          px(ctx, p.x, p.y, v < lit * 0.3 ? C.accent : v < lit * 0.6 ? "#6E9BC7" : C.lit);
        }
      }
    }
  } else if (style === "columns") {
    const top = z1 - 6;
    fillPoly(ctx, quad(F, 0, F.len, z0 + 3, top), shade(side === "S" ? t.left : t.right, -0.35));
    // warm light between the columns
    for (let sx = 5; sx + 4 <= span - 4; sx += 8) {
      const col = pick();
      if (col !== C.winDark && col !== C.glassDark) win(U(sx + 1), U(sx + 5), z0 + 4, Math.min(top - 4, z0 + 16), col);
    }
    for (let sx = 2; sx + 2 <= span - 1; sx += 8) {
      fillPoly(ctx, quad(F, U(sx), U(sx + 2), z0 + 2, top), shade(t.left, 0.18));
    }
    // cornice / ticker band
    fillPoly(ctx, quad(F, 0, F.len, top, top + 4), b.win.ticker && state !== "archived" ? "#3A2410" : shade(t.left, 0.1));
    if (b.win.ticker && state !== "archived") {
      for (let sx = 2; sx < span - 2; sx += 2) {
        if (r() < 0.55) {
          const p = F.at(U(sx), top + 2);
          px(ctx, p.x, p.y, r() < 0.7 ? C.accent : C.lit);
        }
      }
    }
  }
}

function paintEntrance(g, b, faces, t) {
  const { ctx, state, def, P, lights } = g;
  const side = rotateSide(def.entrance || "S", g.rot);
  if (side !== "S" && side !== "E") return;
  const F = faces[side];
  const mid = F.len / 2;
  const hw = 5 / 32;
  const doorH = Math.min(10, b.h - 4);
  fillPoly(ctx, quad(F, mid - hw - 1 / 32, mid + hw + 1 / 32, b.z, b.z + doorH + 1), shade(t.left, -0.4));
  fillPoly(ctx, quad(F, mid - hw, mid + hw, b.z, b.z + doorH), state === "archived" ? "#3A2F28" : C.lit);
  if (state !== "archived") {
    fillPoly(ctx, quad(F, mid - 0.5 / 32, mid + 0.5 / 32, b.z, b.z + doorH), C.litDim);
    // awning
    fillPoly(ctx, quad(F, mid - hw - 3 / 32, mid + hw + 3 / 32, b.z + doorH + 1, b.z + doorH + 3), shade(def.color || C.accent, -0.25));
    const base = F.at(mid, b.z);
    lights.push({ kind: "pool", x: base.x, y: base.y + 6 });
  }
  // district sign near the top of the entrance face
  if (b.h > 24) {
    const sTop = b.z + b.h - 5;
    const col = state === "archived" ? desaturate(shade(def.color || C.accent, -0.5), 0.7) : def.color || C.accent;
    fillPoly(ctx, quad(F, F.len * 0.25, F.len * 0.75, sTop - 4, sTop), shade(col, -0.45));
    fillPoly(ctx, quad(F, F.len * 0.25 + 1 / 32, F.len * 0.75 - 1 / 32, sTop - 3, sTop - 1), col);
  }
  void P;
}

function paintGable(g, p) {
  const { ctx, P, state } = g;
  const t = tone(p.tone, state);
  const { x, y, w, d, z, h } = p;
  if (p.axis === "x") {
    const R0 = P(x, y + d / 2, z + h);
    const R1 = P(x + w, y + d / 2, z + h);
    fillPoly(ctx, [P(x, y, z), P(x + w, y, z), R1, R0], shade(t.top, -0.18));
    fillPoly(ctx, [R0, R1, P(x + w, y + d, z), P(x, y + d, z)], t.top);
    fillPoly(ctx, [P(x + w, y, z), R1, P(x + w, y + d, z)], t.right);
    line(ctx, R0.x, R0.y, R1.x, R1.y, t.edge);
    for (let i = 1; i < w * 4; i++) {
      const a = P(x + i / 4, y + d / 2, z + h);
      const b2 = P(x + i / 4, y + d, z);
      line(ctx, a.x, a.y + 1, b2.x, b2.y - 1, shade(t.top, -0.07), [1, 1]);
    }
  } else {
    const R0 = P(x + w / 2, y, z + h);
    const R1 = P(x + w / 2, y + d, z + h);
    fillPoly(ctx, [P(x, y, z), P(x, y + d, z), R1, R0], shade(t.top, -0.05));
    fillPoly(ctx, [R0, R1, P(x + w, y + d, z), P(x + w, y, z)], t.right);
    fillPoly(ctx, [P(x, y + d, z), R1, P(x + w, y + d, z)], t.left);
    line(ctx, R0.x, R0.y, R1.x, R1.y, t.edge);
    if (p.skylight && state === "operational") {
      for (let v = 0.25; v < d - 0.2; v += 0.5) {
        const a = P(x + w * 0.62, y + v, z + h * 0.75);
        px(ctx, a.x, a.y, C.litDim, 2, 1);
      }
    }
  }
}

function paintDome(g, p) {
  const { ctx, P, state } = g;
  const t = tone(p.tone, state);
  const c = P(p.cx, p.cy, p.z);
  const r = p.r;
  const ry = Math.round(r / 2);
  // base ellipse (lower half) then hemisphere, shaded left-lit
  for (let yy = -r; yy <= ry; yy++) {
    const half = yy <= 0 ? Math.round(Math.sqrt(r * r - yy * yy)) : Math.round(r * Math.sqrt(Math.max(0, 1 - (yy * yy) / (ry * ry))));
    if (half <= 0) continue;
    const split = Math.round(half * 0.25);
    ctx.fillStyle = t.left;
    ctx.fillRect(Math.round(c.x - half), Math.round(c.y + yy), half + split, 1);
    ctx.fillStyle = t.right;
    ctx.fillRect(Math.round(c.x + split), Math.round(c.y + yy), half - split + 1, 1);
  }
  // highlight
  fillEllipse(ctx, c.x - r * 0.4, c.y - r * 0.55, Math.max(1, Math.round(r * 0.18)), Math.max(1, Math.round(r * 0.12)), t.edge);
  // ribs
  for (const f of [-0.5, 0, 0.5]) {
    const xx = Math.round(c.x + f * r);
    const hgt = Math.round(Math.sqrt(Math.max(0, r * r - (f * r) ** 2)));
    for (let yy = -hgt + 1; yy < Math.round(ry * Math.sqrt(1 - f * f)); yy += 2) px(ctx, xx, c.y + yy, shade(t.right, -0.15));
  }
  if (p.slit) {
    fillPoly(ctx, [{ x: c.x - 2, y: c.y - r }, { x: c.x + 3, y: c.y - r }, { x: c.x + 3, y: c.y + ry - 2 }, { x: c.x - 2, y: c.y + ry - 2 }], "#0A1220");
    if (state === "operational") px(ctx, c.x, c.y - r * 0.4, C.litDim, 1, 3);
  }
  if (p.tone === "dome" && state === "operational") g.lights.push({ kind: "steady", x: c.x, y: c.y - r, r: 3 });
}

function paintCyl(g, p) {
  const { ctx, P, state } = g;
  const t = tone(p.tone, state);
  const base = P(p.cx, p.cy, p.z);
  const r = p.r;
  const ry = Math.max(1, Math.round(r / 2));
  // body
  const split = Math.round(r * 0.2);
  ctx.fillStyle = t.left;
  ctx.fillRect(Math.round(base.x - r), Math.round(base.y - p.h), r + split, p.h);
  ctx.fillStyle = t.right;
  ctx.fillRect(Math.round(base.x + split), Math.round(base.y - p.h), r - split + 1, p.h);
  // rounded bottom
  for (let yy = 0; yy <= ry; yy++) {
    const half = Math.round(r * Math.sqrt(Math.max(0, 1 - (yy * yy) / (ry * ry))));
    ctx.fillStyle = t.left;
    ctx.fillRect(Math.round(base.x - half), Math.round(base.y + yy), half + Math.min(split, half), 1);
    ctx.fillStyle = t.right;
    ctx.fillRect(Math.round(base.x + Math.min(split, half)), Math.round(base.y + yy), Math.max(0, half - split + 1), 1);
  }
  fillEllipse(ctx, base.x, base.y - p.h, r, ry, t.top);
  if (r > 10 && state !== "archived") {
    for (let a = -r + 4; a < r - 3; a += 7) {
      for (let zz = 4; zz < p.h - 3; zz += 8) px(ctx, base.x + a, base.y - zz - 3, (a * 7 + zz) % 3 ? C.winDark : C.litDim, 2, 3);
    }
  }
}

function paintSpire(g, p) {
  const { ctx, P, state } = g;
  const s = p.s || 0.25;
  const A = P(p.cx, p.cy, p.z + p.h);
  const Wp = P(p.cx - s, p.cy + s, p.z);
  const Sp = P(p.cx + s, p.cy + s, p.z);
  const Ep = P(p.cx + s, p.cy - s, p.z);
  const t = tone("metal", state);
  fillPoly(ctx, [Wp, Sp, A], t.left);
  fillPoly(ctx, [Sp, Ep, A], t.right);
  if (state === "operational") g.lights.push({ kind: "blink", x: A.x, y: A.y - 1, color: "#FF5A3C" });
}

function paintAntenna(g, p) {
  const { ctx, P, state } = g;
  const a = P(p.cx, p.cy, p.z);
  const b = P(p.cx, p.cy, p.z + p.h);
  line(ctx, a.x, a.y, b.x, b.y, C.metal);
  line(ctx, a.x - 2, a.y - Math.round(p.h * 0.45), a.x + 2, a.y - Math.round(p.h * 0.45), C.metal);
  px(ctx, a.x - 1, a.y, shade(C.metal, -0.3), 3, 1);
  if (state === "operational") g.lights.push({ kind: "blink", x: b.x, y: b.y - 1, color: "#FF5A3C" });
}

function paintDish(g, p) {
  const { ctx, P, state } = g;
  const c = P(p.cx, p.cy, p.z);
  const t = tone("metal", state);
  line(ctx, c.x, c.y, c.x, c.y - 5, C.metal);
  fillEllipse(ctx, c.x - 1, c.y - 5 - Math.round(p.r * 0.5), p.r, Math.round(p.r * 0.55), t.left);
  fillEllipse(ctx, c.x, c.y - 5 - Math.round(p.r * 0.5), Math.round(p.r * 0.7), Math.round(p.r * 0.35), shade(t.right, -0.1));
  if (p.lens && state === "operational") {
    fillEllipse(ctx, c.x, c.y - 5 - Math.round(p.r * 0.5), Math.round(p.r * 0.25), Math.round(p.r * 0.15), C.accent);
  }
}

function topRect(P, p, z, inset = 0) {
  return [P(p.x + inset, p.y + inset, z), P(p.x + p.w - inset, p.y + inset, z), P(p.x + p.w - inset, p.y + p.d - inset, z), P(p.x + inset, p.y + p.d - inset, z)];
}

function paintFans(g, p) {
  const { ctx, P, state } = g;
  for (let i = 0.5; i < p.w; i += 1) {
    for (let j = 0.5; j < p.d; j += 1) {
      const c = P(p.x + i, p.y + j, p.z);
      fillEllipse(ctx, c.x, c.y - 2, 9, 4, "#2A3A4E");
      fillEllipse(ctx, c.x, c.y - 2, 7, 3, "#0C1420");
      line(ctx, c.x - 5, c.y - 2, c.x + 5, c.y - 2, state === "archived" ? "#1A2230" : "#3A4D63");
    }
  }
}

function paintSolar(g, p) {
  const { ctx, P } = g;
  for (let i = 0; i < p.w - 0.3; i += 0.6) {
    for (let j = 0; j < p.d - 0.3; j += 0.5) {
      fillPoly(ctx, topRect(P, { x: p.x + i, y: p.y + j, w: 0.5, d: 0.4 }, p.z + 2), "#1A3556");
      const a = P(p.x + i, p.y + j, p.z + 2);
      line(ctx, a.x, a.y, a.x + 15, a.y + 7, "#2E5A86");
    }
  }
}

function paintGarden(g, p) {
  const { ctx, P, state } = g;
  fillPoly(ctx, topRect(P, p, p.z), state === "archived" ? "#2B3329" : "#1D4236");
  const r = rng(`garden:${g.def.id}`);
  for (let i = 0; i < p.w * p.d * 2; i++) {
    const c = P(p.x + 0.2 + r() * (p.w - 0.4), p.y + 0.2 + r() * (p.d - 0.4), p.z);
    fillEllipse(ctx, c.x, c.y - 2, 3, 2, C.leaf[i % 3]);
    px(ctx, c.x - 1, c.y - 3, C.leaf[3]);
  }
}

function paintHelipad(g, p) {
  const { ctx, P, state } = g;
  const c = P(p.x + p.w / 2, p.y + p.d / 2, p.z);
  const rx = Math.round(Math.min(p.w, p.d) * 22);
  fillEllipse(ctx, c.x, c.y, rx, Math.round(rx / 2), "#2B3A4E");
  fillEllipse(ctx, c.x, c.y, rx - 2, Math.round(rx / 2) - 1, "#1A2638");
  const col = state === "archived" ? "#4A5566" : C.warm;
  // the H
  px(ctx, c.x - 5, c.y - 3, col, 2, 7);
  px(ctx, c.x + 3, c.y - 3, col, 2, 7);
  px(ctx, c.x - 3, c.y, col, 6, 1);
}

function paintCrown(g, p) {
  const { ctx, P, state } = g;
  if (state !== "operational") return;
  const faces = faceFns(P, p);
  for (const side of ["S", "E"]) {
    const F = faces[side];
    for (let u = 0.05; u < F.len; u += 3 / 32) {
      const a = F.at(u, p.z);
      px(ctx, a.x, a.y, C.accent);
    }
  }
}

function paintClock(g, p) {
  const { ctx, P, state, def } = g;
  if (p.side !== "S" && p.side !== "E") return;
  const main = { x: 0, y: 0, w: g.W, d: g.D };
  const F = faceFns(P, main)[p.side];
  void def;
  const c = F.at(F.len / 2 + (p.side === "S" ? 0.6 : -0.6), p.z);
  fillEllipse(ctx, c.x, c.y, 4, 4, state === "archived" ? "#4A4A40" : "#E8DCC0");
  px(ctx, c.x, c.y - 3, "#1A1A22", 1, 3);
  px(ctx, c.x, c.y, "#1A1A22", 3, 1);
}

// ── states ─────────────────────────────────────────────────────────
function paintDecay(g, b) {
  const { ctx } = g;
  const faces = faceFns(g.P, b);
  const r = rng(`decay:${g.def.id}:${g.rot}`);
  for (const side of ["S", "E"]) {
    const F = faces[side];
    // creeping vines from the ground up
    for (let u = 0.1; u < F.len; u += 0.18) {
      const hgt = Math.floor(r() * Math.min(26, b.h * 0.7));
      for (let z = 0; z < hgt; z += 1) {
        if (r() < 0.55) {
          const p = F.at(u + (r() - 0.5) * 0.06, b.z + z);
          px(ctx, p.x, p.y, r() < 0.5 ? "#2C4A34" : "#22392A");
        }
      }
    }
    // a crack
    let p = F.at(F.len * (0.3 + r() * 0.4), b.z + b.h - 3);
    for (let i = 0; i < 10; i++) {
      px(ctx, p.x, p.y, "#0A121C");
      p = { x: p.x + (r() < 0.5 ? -1 : 1), y: p.y + 1 };
    }
  }
}

function paintConstruction(g, parts, main, mainTop) {
  const { ctx, P, W, D, lights } = g;
  const cut = Math.max(12, Math.round(mainTop * 0.42));
  const frameTop = Math.round(mainTop * 0.75);

  // dirt pad
  fillPoly(ctx, [P(0, 0), P(W, 0), P(W, D), P(0, D)], C.lot);
  const r = rng(`build:${g.def.id}`);
  for (let i = 0; i < W * D * 6; i++) {
    const p = P(r() * W, r() * D);
    px(ctx, p.x, p.y, C.lotSpeck);
  }

  // crane at the back corner
  const mast = P(0.5, 0.5, 0);
  const craneTop = frameTop + 42;
  for (let z = 0; z < craneTop; z++) {
    px(ctx, mast.x - 2, mast.y - z, "#C9822F");
    px(ctx, mast.x + 2, mast.y - z, "#A86A22");
    if (z % 6 === 0) px(ctx, mast.x - 1, mast.y - z, "#C9822F", 3, 1);
    else if (z % 6 === 3) px(ctx, mast.x, mast.y - z, "#8A5A1E");
  }
  const jy = mast.y - craneTop;
  const jibLen = (W + D) * 24 + 20;
  for (let x = -18; x < jibLen; x++) {
    px(ctx, mast.x + x, jy, "#D08A35");
    if (x % 4 === 0) px(ctx, mast.x + x, jy + 1, "#A86A22");
    px(ctx, mast.x + x, jy + 2, "#A86A22");
  }
  px(ctx, mast.x - 18, jy - 2, "#3A4452", 7, 5); // counterweight
  px(ctx, mast.x - 3, jy - 8, "#C9822F", 2, 8); // cab tower
  line(ctx, mast.x - 2, jy - 8, mast.x + jibLen * 0.6, jy, "#6D5030");
  line(ctx, mast.x - 2, jy - 8, mast.x - 16, jy, "#6D5030");
  // hook and cable
  const hx = Math.round(mast.x + jibLen * 0.7);
  line(ctx, hx, jy + 2, hx, jy + 30, "#4B5563");
  px(ctx, hx - 1, jy + 30, "#9AA5B4", 3, 3);
  lights.push({ kind: "blink", x: mast.x - 1, y: jy - 10, color: "#FF5A3C" });

  // built lower floors
  const boxes = parts.filter((p) => p.type === "box").sort((a, b) => a.z - b.z || depthKey(a) - depthKey(b));
  for (const b of boxes) {
    if (b.z >= cut) continue;
    const h = Math.min(b.z + b.h, cut) - b.z;
    const t = tone("concrete");
    const nb = { ...b, h };
    const faces = faceFns(P, nb);
    fillPoly(ctx, quad(faces.S, 0, nb.w, nb.z, nb.z + h), t.left);
    fillPoly(ctx, quad(faces.E, 0, nb.d, nb.z, nb.z + h), t.right);
    for (const side of ["S", "E"]) {
      const F = faces[side];
      for (let sx = 4; sx + 3 <= F.len * 32 - 3; sx += 7) {
        for (let zz = nb.z + 6; zz + 4 <= nb.z + h - 3; zz += 9) {
          fillPoly(ctx, quad(F, sx / 32, (sx + 3) / 32, zz, zz + 4), "#141B25");
        }
      }
    }
    fillPoly(ctx, [P(b.x, b.y, b.z + h), P(b.x + b.w, b.y, b.z + h), P(b.x + b.w, b.y + b.d, b.z + h), P(b.x, b.y + b.d, b.z + h)], t.top);
  }

  // scaffolding around the main body
  const b = main;
  const faces = faceFns(P, b);
  for (const side of ["S", "E"]) {
    const F = faces[side];
    fillPoly(ctx, quad(F, 0, F.len, cut, frameTop), rgba(C.accent, 0.08));
    for (let u = 0; u <= F.len + 0.001; u += 0.5) {
      const a = F.at(u, Math.max(0, b.z));
      const c = F.at(u, frameTop);
      line(ctx, a.x, a.y, c.x, c.y, C.scaffold);
    }
    for (let z = cut; z <= frameTop; z += 8) {
      const a = F.at(0, z);
      const c = F.at(F.len, z);
      line(ctx, a.x, a.y, c.x, c.y, C.scaffold);
    }
    for (let u = 0; u < F.len; u += 0.5) {
      const a = F.at(u, cut);
      const c = F.at(u + 0.5, Math.min(frameTop, cut + 16));
      line(ctx, a.x, a.y, c.x, c.y, shade(C.scaffold, -0.25), [2, 1]);
    }
  }
  // frame top outline
  const corners = [P(b.x, b.y, frameTop), P(b.x + b.w, b.y, frameTop), P(b.x + b.w, b.y + b.d, frameTop), P(b.x, b.y + b.d, frameTop)];
  for (let i = 0; i < 4; i++) line(ctx, corners[i].x, corners[i].y, corners[(i + 1) % 4].x, corners[(i + 1) % 4].y, C.scaffold);
  const back = P(b.x, b.y, 0);
  line(ctx, back.x, back.y - cut, back.x, corners[0].y, shade(C.scaffold, -0.3));

  // hazard fence along the two front edges
  const fence = (A, B) => {
    const n = Math.round(Math.hypot(B.x - A.x, B.y - A.y));
    for (let i = 0; i < n; i++) {
      const x = A.x + ((B.x - A.x) * i) / n;
      const y = A.y + ((B.y - A.y) * i) / n;
      px(ctx, x, y - 3, Math.floor(i / 4) % 2 ? C.hazard : "#1A1A1A", 1, 3);
    }
  };
  fence(P(0, D + 0.05), P(W, D + 0.05));
  fence(P(W + 0.05, 0), P(W + 0.05, D));
  lights.push({ kind: "pool", x: P(W / 2, D / 2).x, y: P(W / 2, D / 2).y, r: 1.2 });
}

function paintPlanned(g, main) {
  const { ctx, P, W, D } = g;
  const foot = [P(0, 0), P(W, 0), P(W, D), P(0, D)];
  fillPoly(ctx, foot, rgba(C.accent, 0.1));
  for (let i = 0; i < 4; i++) line(ctx, foot[i].x, foot[i].y, foot[(i + 1) % 4].x, foot[(i + 1) % 4].y, rgba(C.accent, 0.85), [3, 2]);
  // wireframe of the future main body
  const h = main.z + main.h;
  const b = main;
  const wire = rgba(C.textDim, 0.5);
  const T = [P(b.x, b.y, h), P(b.x + b.w, b.y, h), P(b.x + b.w, b.y + b.d, h), P(b.x, b.y + b.d, h)];
  const B = [P(b.x, b.y, 0), P(b.x + b.w, b.y, 0), P(b.x + b.w, b.y + b.d, 0), P(b.x, b.y + b.d, 0)];
  fillPoly(ctx, [T[3], T[2], B[2], B[3]], rgba(C.textDim, 0.05));
  fillPoly(ctx, [T[1], T[2], B[2], B[1]], rgba(C.textDim, 0.03));
  for (let i = 0; i < 4; i++) line(ctx, T[i].x, T[i].y, T[(i + 1) % 4].x, T[(i + 1) % 4].y, wire, [2, 2]);
  for (const i of [1, 2, 3]) line(ctx, T[i].x, T[i].y, B[i].x, B[i].y, wire, [2, 2]);
  line(ctx, T[0].x, T[0].y, B[0].x, B[0].y, rgba(C.textDim, 0.18), [1, 3]);
  // survey stakes
  for (const s of foot) {
    px(ctx, s.x, s.y - 5, "#8A6A45", 1, 5);
    px(ctx, s.x, s.y - 6, C.accent, 1, 2);
  }
  // site board
  const sb = P(W - 0.25, D + 0.1);
  px(ctx, sb.x - 6, sb.y - 4, "#5A4632", 1, 5);
  px(ctx, sb.x + 5, sb.y - 4, "#5A4632", 1, 5);
  px(ctx, sb.x - 7, sb.y - 12, "#D9CBB0", 14, 8);
  px(ctx, sb.x - 5, sb.y - 10, C.accent, 10, 1);
  px(ctx, sb.x - 5, sb.y - 8, "#6B6050", 8, 1);
  px(ctx, sb.x - 5, sb.y - 6, "#6B6050", 6, 1);
}

export { mix };
