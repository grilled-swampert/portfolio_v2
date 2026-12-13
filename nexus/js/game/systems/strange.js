// The stranger side of the city, none of it from Mumbai:
//  - a glitch tile: one patch of meadow shows static; click it and the city shows its wireframe
//  - the aurora: on cold-season nights, curtains of light over the far edge of the island
//  - the dream: between 02:00 and 05:00 the buildings drift, plans appear as ghosts on the
//    empty plots and the streets light up like a circuit board
//  - the leviathan: on rare nights a ring of glowing sea, and a vast shadow under the island
import { CONFIG } from "../../config.js";
import { bus } from "../../events.js";
import { glitchTile } from "../art/propArt.js";
import { makeCanvas, px } from "../art/pixel.js";
import { project, rotatePoint, rotateRect, unproject, unrotatePoint } from "./iso.js";
import { ensureTexture } from "./textures.js";

const Phaser = window.Phaser;
const TOP = 1e6;
const CYAN = 0x5be3d4;
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const hash = (s) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return ((h >>> 0) % 1000) / 1000;
};

// ── the glitch tile and the wireframe ─────────────────────────────────
class Glitch {
  constructor(scene) {
    this.scene = scene;
    this.cell = scene.model.glitch;
    this.sprite = scene.add.image(0, 0, "__WHITE").setDepth(-940).setVisible(!!this.cell);
    this.timer = 0;
    this.wire = null; // { t } while the wireframe shows
  }

  place(r, N) {
    if (!this.cell) return;
    const rp = rotatePoint(this.cell.x + 0.5, this.cell.y + 0.5, r, N);
    this.at = project(rp.x, rp.y);
    this.sprite.setPosition(this.at.x, this.at.y);
    this.frame(0);
    if (this.wire) this.drawWire(r, N);
  }

  frame(f) {
    const m = ensureTexture(this.scene, `glitch:${f}`, () => glitchTile(f));
    this.sprite.setTexture(m.key);
  }

  pick(wx, wy) {
    if (!this.at) return null;
    return Math.abs(wx - this.at.x) / 32 + Math.abs(wy - this.at.y) / 16 <= 1.05 ? "glitch" : null;
  }

  reveal() {
    if (this.wire) return;
    this.wire = { t: 0 };
    this.overlay = this.scene.add.rectangle(0, 0, 10, 10, 0x040a12).setOrigin(0).setDepth(TOP + 10);
    this.gfx = this.scene.add.graphics().setDepth(TOP + 11);
    this.labels = [];
    this.drawWire(this.scene.rot, this.scene.N);
    if (CONFIG.ambientMotion) this.scene.cameras.main.shake(180, 0.003);
  }

  /** The city as it is underneath: the tile grid, the road graph and every building as a box. */
  drawWire(r, N) {
    const g = this.gfx;
    g.clear();
    for (const l of this.labels) l.destroy();
    this.labels = [];
    g.lineStyle(1, CYAN, 0.16);
    for (let i = 0; i <= N; i++) {
      const a = project(i, 0);
      const b = project(i, N);
      g.lineBetween(a.x, a.y, b.x, b.y);
      const c = project(0, i);
      const d = project(N, i);
      g.lineBetween(c.x, c.y, d.x, d.y);
    }
    // the road graph, the way the cars see it
    g.lineStyle(2, 0xff873e, 0.85);
    for (const n of this.scene.vehicles.nodes.values()) {
      const a = rotatePoint(n.x + 0.5, n.y + 0.5, r, N);
      const pa = project(a.x, a.y);
      g.fillStyle(0xff873e, 1).fillRect(pa.x - 3, pa.y - 2, 6, 4);
      for (const e of Object.values(n.out)) {
        const [x, y] = e.to.split(",").map(Number);
        const b = rotatePoint(x + 0.5, y + 0.5, r, N);
        const pb = project(b.x, b.y);
        g.lineBetween(pa.x, pa.y, pb.x, pb.y);
      }
    }
    // the props, as points
    g.fillStyle(CYAN, 0.7);
    for (const it of this.scene.props.items) if (it.screen) g.fillRect(it.screen.x - 1, it.screen.y - 1, 2, 2);
    // buildings as wire boxes, labelled with their ids
    for (const b of this.scene.buildings) {
      const h = b.hitPoly;
      if (h.length !== 6) continue;
      const top = b.artMeta.topZ;
      const tf = { x: h[3].x, y: h[3].y - top };
      g.lineStyle(1, CYAN, 0.95);
      g.strokePoints(h, true);
      g.lineBetween(tf.x, tf.y, h[1].x, h[1].y);
      g.lineBetween(tf.x, tf.y, h[5].x, h[5].y);
      g.lineBetween(tf.x, tf.y, h[3].x, h[3].y);
      const t = this.scene.add
        .text(b.top.x, b.top.y - 6, `${b.id}.js`, { fontFamily: "ui-monospace, Consolas, monospace", fontSize: "10px", color: "#5BE3D4" })
        .setOrigin(0.5, 1)
        .setDepth(TOP + 12)
        .setResolution(2);
      this.labels.push(t);
    }
  }

  update(dt) {
    if (!this.cell) return;
    if (CONFIG.ambientMotion && (this.timer += dt) > 0.11) {
      this.timer = 0;
      this.frame(Math.floor(Math.random() * 4));
      this.sprite.setAlpha(Math.random() < 0.08 ? 0.35 : 1);
    }
    if (!this.wire) return;
    const w = this.wire;
    w.t += dt;
    const IN = 0.5;
    const HOLD = 7;
    const OUT = 0.6;
    if (w.t > IN + HOLD + OUT) {
      this.overlay.destroy();
      this.gfx.destroy();
      for (const l of this.labels) l.destroy();
      this.wire = null;
      return;
    }
    let k = w.t < IN ? w.t / IN : w.t > IN + HOLD ? 1 - (w.t - IN - HOLD) / OUT : 1;
    if (CONFIG.ambientMotion && k < 1 && Math.random() < 0.35) k = 1 - k; // it glitches on and off
    const v = this.scene.cameras.main.worldView;
    this.overlay.setPosition(v.x - 20, v.y - 20).setSize(v.width + 40, v.height + 40).setAlpha(0.9 * k);
    this.gfx.setAlpha(k);
    for (const l of this.labels) l.setAlpha(k);
  }
}

// ── the aurora ────────────────────────────────────────────────────────
class Aurora {
  constructor(scene) {
    this.scene = scene;
    this.sky = scene.add.graphics().setDepth(-1998).setBlendMode(Phaser.BlendModes.ADD);
    this.sea = scene.add.graphics().setDepth(-945).setBlendMode(Phaser.BlendModes.ADD);
    this.level = 0;
    this.time = 0;
    this.forced = false;
  }

  /** Cold-season nights, October to March. */
  season() {
    const m = new Date().getMonth();
    return this.forced || m >= 9 || m <= 2;
  }

  update(dt) {
    if (CONFIG.ambientMotion) this.time += dt;
    const stars = this.scene.sky?.look?.stars ?? 1;
    const want = this.season() ? Math.max(0, (stars - 0.4) / 0.6) : 0;
    this.level += (want - this.level) * Math.min(1, dt * 0.6);
    this.sky.clear();
    this.sea.clear();
    if (this.level < 0.01) return;
    const N = this.scene.N;
    const X = N * 32;
    const v = this.scene.cameras.main.worldView;
    const t = this.time;
    const STEP = 10;
    const x0 = Math.max(-X, Math.floor(v.x / STEP) * STEP);
    const x1 = Math.min(X, v.right);
    const L = this.level;
    // three curtains rising from behind the island's far edges
    for (let i = 0; i < 3; i++) {
      for (let x = x0; x < x1; x += STEP) {
        const edge = Math.abs(x) * 0.5; // the back edges of the map run along y = |x| / 2
        const base = edge - 30 - i * 26 + Math.sin(x * 0.0035 + t * 0.25 + i * 1.7) * 34;
        const h = 120 + 70 * Math.sin(x * 0.009 - t * 0.4 + i * 2.1);
        const f = (0.55 + 0.45 * Math.sin(x * 0.027 + t * 1.3 + i * 3)) * L * (i === 1 ? 0.7 : 0.5);
        if (f <= 0.02) continue;
        const mid = base - h * 0.45;
        this.sky.fillGradientStyle(0x3cffa0, 0x3cffa0, 0x3cffa0, 0x3cffa0, 0.05 * f, 0.05 * f, 0.55 * f, 0.55 * f);
        this.sky.fillRect(x, mid, STEP, base - mid);
        this.sky.fillGradientStyle(0x9a5cff, 0x9a5cff, 0x3cffa0, 0x3cffa0, 0, 0, 0.05 * f, 0.05 * f);
        this.sky.fillRect(x, base - h, STEP, h * 0.55);
        this.sky.fillGradientStyle(0x9a5cff, 0x9a5cff, 0x9a5cff, 0x9a5cff, 0.22 * f, 0.22 * f, 0, 0);
        this.sky.fillRect(x, base - h - 30, STEP, 30);
        // its reflection on the sea along the edge, faint and broken by waves
        if (i === 1 && (x / STEP) % 2 === 0) {
          this.sea.fillGradientStyle(0x3cffa0, 0x3cffa0, 0x9a5cff, 0x9a5cff, 0.16 * f, 0.16 * f, 0, 0);
          this.sea.fillRect(x, edge + 8, STEP * 0.6, 34 + h * 0.15);
        }
      }
    }
  }
}

// ── the dream ─────────────────────────────────────────────────────────
export function dreamAt(h) {
  return smooth(1.75, 2.25, h) * (1 - smooth(4.6, 5.0, h));
}

class Dream {
  constructor(scene) {
    this.scene = scene;
    this.level = 0;
    this.time = 0;
    this.ghosts = scene.add.graphics().setDepth(-890);
    this.circuit = scene.add.graphics().setDepth(-935).setBlendMode(Phaser.BlendModes.ADD);
    this.awake = true;
  }

  update(dt) {
    this.time += dt;
    const want = dreamAt(this.scene.sky?.hour() ?? 12);
    this.level += (want - this.level) * Math.min(1, dt * 0.5);
    if (want === 0 && this.level < 0.004) this.level = 0;
    const L = this.level;
    if (L > 0.5 && this.awake) {
      this.awake = false;
      bus.emit("city:dream");
    } else if (L < 0.1) this.awake = true;
    this.drift(L);
    this.ghosts.clear();
    this.circuit.clear();
    if (L <= 0) return;
    this.drawGhosts(L);
    this.drawCircuit(L);
  }

  /** Buildings float a few pixels off their footprints, each to its own slow rhythm. */
  drift(L) {
    if (L <= 0 && !this.drifting) return;
    this.drifting = L > 0;
    const t = CONFIG.ambientMotion ? this.time : 0;
    for (const b of this.scene.buildings) {
      if (!b.base) continue;
      const k = hash(b.id) * 6.28;
      const dx = Math.round(Math.sin(t * 0.35 + k) * 3 * L);
      const dy = Math.round((Math.sin(t * 0.27 + k * 1.3) * 2 - 4) * L);
      b.sprite.setPosition(b.base.x + dx, b.base.y + dy);
      b.outline.setPosition(b.base.x + dx - 1, b.base.y + dy - 1);
      for (const l of b.lights) if (l.bx !== undefined) l.setPosition(l.bx + dx, l.by + dy);
    }
  }

  /** The projects not built yet, as flickering ghosts on the empty plots. */
  drawGhosts(L) {
    const { rot: r, N } = this.scene;
    const g = this.ghosts;
    for (const lot of this.scene.model.freeLots) {
      const rr = rotateRect(lot.x, lot.y, lot.w, lot.d, r, N);
      const h = 34 + ((lot.n * 37) % 60);
      const fl = CONFIG.ambientMotion ? 0.75 + 0.25 * Math.sin(this.time * 2.3 + lot.n) : 1;
      const a = L * fl;
      const P = (x, y, z = 0) => project(rr.x + x, rr.y + y, z);
      const W = rr.w - 0.4;
      const D = rr.d - 0.4;
      const o = (x, y, z) => P(0.2 + x, 0.2 + y, z);
      const left = [o(0, D, 0), o(W, D, 0), o(W, D, h), o(0, D, h)];
      const right = [o(W, 0, 0), o(W, D, 0), o(W, D, h), o(W, 0, h)];
      const top = [o(0, 0, h), o(W, 0, h), o(W, D, h), o(0, D, h)];
      g.fillStyle(CYAN, 0.07 * a).fillPoints(left, true).fillPoints(right, true);
      g.fillStyle(CYAN, 0.12 * a).fillPoints(top, true);
      g.lineStyle(1, CYAN, 0.7 * a);
      g.strokePoints(top, true);
      g.lineBetween(left[0].x, left[0].y, left[3].x, left[3].y);
      g.lineBetween(left[1].x, left[1].y, left[2].x, left[2].y);
      g.lineBetween(right[0].x, right[0].y, right[3].x, right[3].y);
      g.lineBetween(left[0].x, left[0].y, left[1].x, left[1].y);
      g.lineBetween(right[0].x, right[0].y, right[1].x, right[1].y);
      // floors
      for (let z = 12; z < h; z += 12) {
        const a1 = o(0, D, z);
        const b1 = o(W, D, z);
        const c1 = o(W, 0, z);
        g.lineStyle(1, CYAN, 0.25 * a).lineBetween(a1.x, a1.y, b1.x, b1.y).lineBetween(b1.x, b1.y, c1.x, c1.y);
      }
    }
  }

  /** The streets as traces on a circuit board, with signals running along them. */
  drawCircuit(L) {
    const { rot: r, N } = this.scene;
    const g = this.circuit;
    const t = CONFIG.ambientMotion ? this.time : 0;
    for (const [key, n] of this.scene.vehicles.nodes) {
      const a = rotatePoint(n.x + 0.5, n.y + 0.5, r, N);
      const pa = project(a.x, a.y);
      g.fillStyle(CYAN, 0.8 * L).fillRect(pa.x - 4, pa.y - 2, 8, 4);
      for (const [dir, e] of Object.entries(n.out)) {
        const [x, y] = e.to.split(",").map(Number);
        const b = rotatePoint(x + 0.5, y + 0.5, r, N);
        const pb = project(b.x, b.y);
        g.lineStyle(2, CYAN, 0.32 * L).lineBetween(pa.x, pa.y, pb.x, pb.y);
        const s = (t * (6 / e.len) + hash(key + dir)) % 1;
        g.fillStyle(0xe8fffb, 0.9 * L).fillRect(pa.x + (pb.x - pa.x) * s - 1, pa.y + (pb.y - pa.y) * s - 1, 3, 2);
      }
    }
  }
}

// ── the leviathan ─────────────────────────────────────────────────────
function eyeArt(open) {
  const { c, ctx } = makeCanvas(44, 22);
  const cx = 22;
  const cy = 11;
  const hh = Math.round(9 * open);
  for (let x = -20; x <= 20; x++) {
    const h = Math.round(hh * Math.sqrt(1 - (x / 20.5) ** 2));
    if (h <= 0) {
      px(ctx, cx + x, cy, "#1B5E66");
      continue;
    }
    px(ctx, cx + x, cy - h, "#E8FFFB", 1, 1);
    px(ctx, cx + x, cy - h + 1, "#9EF0E6", 1, 2 * h - 1);
    px(ctx, cx + x, cy + h, "#1B5E66", 1, 1);
  }
  if (open > 0.3) {
    for (let y = -hh; y <= hh; y++)
      for (let x = -7; x <= 7; x++) {
        if (x * x + y * y > 49) continue;
        px(ctx, cx + x, cy + y, x * x + y * y < 8 ? "#02060C" : x * x + y * y < 30 ? "#FFB86B" : "#FF873E");
      }
    px(ctx, cx - 3, cy - 3, "#FFF1D6", 2, 2);
  }
  return { canvas: c, ax: cx, ay: cy };
}

class Leviathan {
  constructor(scene) {
    this.scene = scene;
    this.ring = scene.add.graphics().setDepth(-944).setBlendMode(Phaser.BlendModes.ADD);
    this.shadow = scene.add.graphics().setDepth(-990);
    this.eye = scene.add.image(0, 0, "__WHITE").setDepth(-930).setVisible(false);
    this.next = 150 + Math.random() * 120;
    this.ev = null; // the current visit
    // the ring: open sea a couple of tiles off the coast, all the way round
    const { model, N } = scene;
    const sea = (x, y) => model.at(x, y)?.type === "sea";
    this.cells = [];
    this.ringSet = new Set();
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        if (!sea(x, y)) continue;
        let d = 9;
        for (let dy = -3; dy <= 3; dy++)
          for (let dx = -3; dx <= 3; dx++) {
            const c = model.at(x + dx, y + dy);
            if (c && c.type !== "sea") d = Math.min(d, Math.hypot(dx, dy));
          }
        if (d >= 2 && d < 3) {
          this.cells.push({ x, y, a: Math.atan2(y - N / 2, x - N / 2) });
          this.ringSet.add(`${x},${y}`);
        }
      }
  }

  start() {
    const a = Math.random() * Math.PI * 2;
    this.ev = { t: 0, a, look: null, dur: 44 };
  }

  update(dt) {
    const sky = this.scene.sky?.look?.stars ?? 1;
    if (!this.ev) {
      this.ring.clear();
      this.shadow.clear();
      if (!CONFIG.ambientMotion) return;
      if ((this.next -= dt) > 0) return;
      this.next = 240 + Math.random() * 300;
      if (sky > 0.6 && Math.random() < 0.6) this.start();
      return;
    }
    const ev = this.ev;
    ev.t += dt;
    if (ev.t > ev.dur) {
      this.ev = null;
      this.eye.setVisible(false);
      return;
    }
    const fade = smooth(0, 4, ev.t) * (1 - smooth(ev.dur - 5, ev.dur, ev.t));
    this.drawRing(fade, ev.t);
    this.drawShadow(fade, ev);
    this.updateEye(dt);
  }

  drawRing(fade, t) {
    const g = this.ring;
    const { rot: r, N } = this.scene;
    g.clear();
    for (const c of this.cells) {
      const rp = rotatePoint(c.x + 0.5, c.y + 0.5, r, N);
      const s = project(rp.x, rp.y);
      const pulse = 0.5 + 0.5 * Math.sin(c.a * 6 - t * 0.9);
      const al = fade * (0.12 + 0.45 * pulse);
      g.fillStyle(0x2ec4b6, al * 0.3).fillEllipse(s.x, s.y, 84, 40);
      if ((c.x + c.y) % 2 === 0) g.fillStyle(0x9ef0e6, al).fillRect(s.x - 6, s.y - 1, 12, 2);
    }
  }

  /** A whale-shaped shadow longer than the city, crossing under the island. */
  drawShadow(fade, ev) {
    const g = this.shadow;
    const { rot: r, N } = this.scene;
    g.clear();
    const c = N / 2;
    const travel = 2 * (N * 0.9);
    const k = (ev.t / ev.dur) * travel - travel / 2; // centre along its path
    const ux = Math.cos(ev.a);
    const uy = Math.sin(ev.a);
    const cx = c + ux * k;
    const cy = c + uy * k;
    const L = 30; // half length, tiles
    const Wd = 7.5; // half width
    const pts = [];
    const sway = Math.sin(ev.t * 0.8) * 0.12;
    const pt = (s, w) => {
      const bend = sway * s * s * 0.02;
      const gx = cx + ux * s - uy * (w + bend);
      const gy = cy + uy * s + ux * (w + bend);
      const rp = rotatePoint(gx, gy, r, N);
      return project(rp.x, rp.y);
    };
    // body: rounded head at +L, tapering tail at -L, then flukes
    for (let i = 0; i <= 24; i++) {
      const s = L - (i / 24) * 2 * L;
      const u = (s + L) / (2 * L);
      const w = Wd * Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.pow(u, 0.7))));
      pts.push(pt(s, w));
    }
    pts.push(pt(-L - 6, 9), pt(-L - 9, 11), pt(-L - 5, 0), pt(-L - 9, -11), pt(-L - 6, -9));
    for (let i = 24; i >= 0; i--) {
      const s = L - (i / 24) * 2 * L;
      const u = (s + L) / (2 * L);
      const w = Wd * Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.pow(u, 0.7))));
      pts.push(pt(s, -w));
    }
    g.fillStyle(0x01040a, 0.55 * fade).fillPoints(pts, true);
    // two long fins
    for (const sgn of [1, -1]) {
      g.fillPoints([pt(L * 0.45, sgn * Wd * 0.8), pt(L * 0.1, sgn * (Wd + 9)), pt(L * 0.2, sgn * Wd * 0.7)], true);
    }
    // a faint glow along its edge, like something living
    g.lineStyle(2, 0x2ec4b6, 0.22 * fade).strokePoints(pts, true);
  }

  pick(wx, wy) {
    if (!this.ev || this.ev.look || this.ev.t < 3) return null;
    const { rot: r, N } = this.scene;
    const d = unproject(wx, wy);
    const gpt = unrotatePoint(d.x, d.y, r, N);
    const x = Math.floor(gpt.x);
    const y = Math.floor(gpt.y);
    let near = false;
    for (let dy = -1; dy <= 1 && !near; dy++) for (let dx = -1; dx <= 1 && !near; dx++) near = this.ringSet.has(`${x + dx},${y + dy}`);
    if (!near) return null;
    this.hit = { x: wx, y: wy };
    return "leviathan";
  }

  /** The eye opens where the sea was touched, blinks, and sinks. */
  look() {
    if (!this.ev || !this.hit) return;
    this.ev.look = { t: 0, x: this.hit.x, y: this.hit.y };
    this.ev.dur = Math.min(this.ev.dur, this.ev.t + 9);
  }

  updateEye(dt) {
    const l = this.ev.look;
    if (!l) return;
    l.t += dt;
    const t = l.t;
    let open = smooth(0, 0.7, t);
    if (t > 1.8 && t < 2.1) open = 0.1; // a blink
    if (t > 3.4) open = 1 - smooth(3.4, 4.2, t);
    const f = Math.round(open * 4);
    const m = ensureTexture(this.scene, `eye:${f}`, () => eyeArt(f / 4));
    const sink = smooth(3.6, 5.2, t);
    this.eye
      .setTexture(m.key)
      .setVisible(t < 5.4)
      .setPosition(l.x, l.y + sink * 10)
      .setAlpha(1 - sink)
      .setScale(2);
  }
}

export class Strange {
  constructor(scene) {
    this.glitch = new Glitch(scene);
    this.aurora = new Aurora(scene);
    this.dream = new Dream(scene);
    this.leviathan = new Leviathan(scene);
  }

  place(r, N) {
    this.glitch.place(r, N);
  }

  pick(wx, wy) {
    return this.leviathan.pick(wx, wy) || this.glitch.pick(wx, wy);
  }

  update(dt) {
    this.glitch.update(dt);
    this.aurora.update(dt);
    this.dream.update(dt);
    this.leviathan.update(dt);
  }
}
