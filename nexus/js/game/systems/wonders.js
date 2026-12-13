// Secrets that move: fireworks over the pier, a whale that surfaces in the open sea,
// a UFO that crosses the sky now and then, and a bottle that washes up on the shore.
// None of them run with reduced motion, apart from a single still burst of fireworks
// when asked for and the bottle, which then simply lies on the beach.
import { CONFIG } from "../../config.js";
import * as art from "../art/propArt.js";
import { project, rotatePoint, unproject, unrotatePoint } from "./iso.js";
import { ensureTexture } from "./textures.js";
import { rng } from "../art/pixel.js";

const Phaser = window.Phaser;
const SPARK = ["#FFB86B", "#FF873E", "#E8EDF4", "#A8C4D9", "#FFD9A0"];
const TOP = 1e6; // above every building
const ALT = 150; // the UFO's height above the city, in pixels

export class Wonders {
  constructor(scene, model) {
    this.scene = scene;
    this.model = model;
    this.rand = rng("wonders");
    this.sparks = [];
    this.time = 0;

    // whale: surfaces at a random open-sea spot, away from the island
    const N = model.size;
    this.seaSpots = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (model.at(x, y).type === "sea") this.seaSpots.push([x + 0.5, y + 0.5]);
    this.whale = { sprite: scene.add.image(0, 0, "__WHITE").setVisible(false), t: -12, x: 0, y: 0, visible: false };

    // message in a bottle: drifts in from the water onto a sandy shore tile
    const WETS = new Set(["water", "sea"]);
    const SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    this.shore = [];
    for (let y = 1; y < N - 1; y++)
      for (let x = 1; x < N - 1; x++) {
        if (model.at(x, y).type !== "sand") continue;
        const side = SIDES.find(([dx, dy]) => WETS.has(model.at(x + dx, y + dy)?.type) && WETS.has(model.at(x + 2 * dx, y + 2 * dy)?.type));
        if (side) this.shore.push({ x: x + 0.5, y: y + 0.5, dx: side[0], dy: side[1] });
      }
    this.bottle = { sprite: scene.add.image(0, 0, "__WHITE").setVisible(false), t: 0, next: 45, active: false };

    // ufo: crosses the screen every couple of minutes; the first one comes early
    this.ufo = { sprite: scene.add.image(0, 0, "__WHITE").setVisible(false).setDepth(TOP), beam: null, t: 0, next: 35, active: false };
  }

  // ── fireworks ──────────────────────────────────────────────────
  /** Bursts over a grid point (default: the pier). */
  fireworks(gx, gy, r, N, bursts = 6) {
    const fair = this.model.fair;
    gx ??= (fair.x0 + fair.x1) / 2 + 0.5;
    gy ??= fair.y0 + 1.5;
    const rp = rotatePoint(gx, gy, r, N);
    const base = project(rp.x, rp.y);
    const dot = ensureTexture(this.scene, "spark", () => art.pixelDot("#FFFFFF", 2, 2));
    for (let b = 0; b < bursts; b++) {
      const cx = base.x + (this.rand() - 0.5) * 160;
      const cy = base.y - 120 - this.rand() * 90;
      const color = Phaser.Display.Color.HexStringToColor(SPARK[b % SPARK.length]).color;
      const delay = CONFIG.ambientMotion ? b * 0.45 : 0;
      const n = 26;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + this.rand() * 0.2;
        const v = 55 + this.rand() * 25;
        const img = this.scene.add.image(cx, cy, dot.key).setTint(color).setDepth(TOP).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
        this.sparks.push({ img, x: cx, y: cy, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 10, t: -delay, life: 1.6 + this.rand() * 0.5, still: !CONFIG.ambientMotion });
      }
    }
  }

  // ── per frame ──────────────────────────────────────────────────
  update(dt, r, N, depthIndex) {
    this.time += dt;
    this.updateSparks(dt);
    this.updateBottle(dt, r, N, depthIndex);
    if (!CONFIG.ambientMotion) {
      this.whale.sprite.setVisible(false);
      this.whale.visible = false;
      this.ufo.sprite.setVisible(false);
      if (this.ufo.beam) this.ufo.beam.setVisible(false);
      this.ufo.active = false;
      return;
    }
    this.updateWhale(dt, r, N, depthIndex);
    this.updateUfo(dt, r, N);
  }

  updateSparks(dt) {
    for (let i = this.sparks.length - 1; i >= 0; i--) {
      const s = this.sparks[i];
      if (s.still) {
        // reduced motion: show the burst as a still pattern, then fade
        s.t += dt;
        if (s.t === dt) s.img.setVisible(true).setPosition(Math.round(s.x + s.vx * 0.6), Math.round(s.y + s.vy * 0.6));
        s.img.setVisible(true).setAlpha(Math.max(0, 1 - s.t / 2));
        if (s.t > 2) {
          s.img.destroy();
          this.sparks.splice(i, 1);
        }
        continue;
      }
      s.t += dt;
      if (s.t < 0) continue;
      s.vy += 40 * dt;
      s.vx *= 1 - 1.2 * dt;
      s.vy *= 1 - 1.2 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.img.setVisible(true).setPosition(Math.round(s.x), Math.round(s.y)).setAlpha(Math.max(0, 1 - s.t / s.life));
      if (s.t > s.life) {
        s.img.destroy();
        this.sparks.splice(i, 1);
      }
    }
  }

  updateWhale(dt, r, N, depthIndex) {
    const w = this.whale;
    w.t += dt;
    // cycle: 0–4.5 s surfaced (three frames), then 14–22 s under water
    if (w.t >= 0 && !w.visible) {
      // prefer open sea that is on screen right now
      const v = this.scene.cameras.main.worldView;
      const seen = this.seaSpots.filter(([sx, sy]) => {
        const g = rotatePoint(sx, sy, r, N);
        const p = project(g.x, g.y);
        return p.x > v.x + 40 && p.x < v.right - 40 && p.y > v.y + 60 && p.y < v.bottom - 40;
      });
      const pool = seen.length ? seen : this.seaSpots;
      const [x, y] = pool[Math.floor(this.rand() * pool.length)];
      Object.assign(w, { x, y, visible: true, spouted: false });
    }
    if (!w.visible) return;
    const frame = w.t < 1 ? 0 : w.t < 3.4 ? 1 : w.t < 4.5 ? 2 : -1;
    if (frame < 0) {
      w.visible = false;
      w.sprite.setVisible(false);
      w.t = -(14 + this.rand() * 8);
      return;
    }
    const m = ensureTexture(this.scene, `whale:${frame}`, () => art.whale(frame));
    const rp = rotatePoint(w.x, w.y, r, N);
    const s = project(rp.x, rp.y);
    w.screen = s;
    w.meta = m;
    w.sprite.setTexture(m.key).setOrigin(m.ax / m.width, m.ay / m.height).setPosition(Math.round(s.x), Math.round(s.y)).setVisible(true);
    if (depthIndex) w.sprite.setDepth(depthIndex.depthAt(rp.x, rp.y, 0.5));
    if (frame === 1 && !w.spouted) {
      w.spouted = true;
      this.spout(s.x - 12, s.y - 6, w.sprite.depth + 0.1);
    }
  }

  spout(x, y, depth) {
    const drop = ensureTexture(this.scene, "drop", () => art.pixelDot("#8FC3E8", 1, 1));
    for (let i = 0; i < 22; i++) {
      const img = this.scene.add.image(x, y, drop.key).setDepth(depth);
      this.scene.tweens.add({
        targets: img,
        x: x + (this.rand() - 0.5) * 14,
        y: y - 16 - this.rand() * 12,
        alpha: 0,
        duration: 900 + this.rand() * 500,
        ease: "Quad.easeOut",
        onComplete: () => img.destroy(),
      });
    }
  }

  updateUfo(dt, r, N) {
    const u = this.ufo;
    if (!u.active) {
      u.next -= dt;
      if (u.next > 0) return;
      // a straight line right across the city, through whatever is in view when it sets
      // off; from then on the path belongs to the city, not to the screen
      const v = this.scene.cameras.main.worldView;
      const g = unproject(v.centerX, v.centerY + ALT);
      const mid = unrotatePoint(g.x, g.y, r, N);
      const a = this.rand() * Math.PI * 2;
      const L = 34;
      u.from = { x: mid.x - Math.cos(a) * L, y: mid.y - Math.sin(a) * L };
      u.to = { x: mid.x + Math.cos(a) * L, y: mid.y + Math.sin(a) * L };
      u.t = 0;
      u.fleeing = false;
      u.active = true;
    }
    // cruise in, hover over the middle to beam something up, cruise out
    u.t += dt * (u.fleeing ? 6 : 1);
    const IN = 10;
    const HOLD = 3;
    const k = u.t < IN ? (u.t / IN) * 0.48 : u.t < IN + HOLD ? 0.48 + ((u.t - IN) / HOLD) * 0.04 : 0.52 + ((u.t - IN - HOLD) / IN) * 0.48;
    const gx = u.from.x + (u.to.x - u.from.x) * Math.min(1, k);
    const gy = u.from.y + (u.to.y - u.from.y) * Math.min(1, k);
    const rp = rotatePoint(gx, gy, r, N);
    const p = project(rp.x, rp.y, ALT);
    const x = p.x;
    const y = p.y + Math.sin(this.time * 3) * 3;
    const f = Math.floor(this.time * 4) % 2;
    const m = ensureTexture(this.scene, `ufo:${f}`, () => art.ufo(f));
    u.sprite.setTexture(m.key).setOrigin(m.ax / m.width, m.ay / m.height).setPosition(Math.round(x), Math.round(y)).setVisible(true);
    u.screen = { x, y };
    u.meta = m;
    const beaming = !u.fleeing && k > 0.48 && k < 0.52;
    if (beaming && !u.beam) {
      const b = ensureTexture(this.scene, "beam", () => art.beam());
      u.beam = this.scene.add.image(0, 0, b.key).setOrigin(0.5, 0).setDepth(TOP - 1).setBlendMode(Phaser.BlendModes.ADD);
    }
    if (u.beam) u.beam.setVisible(beaming).setPosition(Math.round(x), Math.round(y) + 4);
    if (k >= 1) {
      u.active = false;
      u.sprite.setVisible(false);
      if (u.beam) u.beam.setVisible(false);
      u.next = 100 + this.rand() * 60;
    }
  }

  // ── message in a bottle ────────────────────────────────────────
  updateBottle(dt, r, N, depthIndex) {
    const b = this.bottle;
    const motion = CONFIG.ambientMotion;
    if (!this.shore.length) return;
    if (!motion && !b.active) {
      // with motion off it simply lies on the beach, waiting
      b.spot = this.shore[Math.floor(this.shore.length / 2)];
      Object.assign(b, { active: true, t: 99, opened: false });
    }
    if (!b.active) {
      if ((b.next -= dt) > 0) return;
      const v = this.scene.cameras.main.worldView;
      const seen = this.shore.filter((p) => {
        const g = rotatePoint(p.x, p.y, r, N);
        const s = project(g.x, g.y);
        return s.x > v.x + 60 && s.x < v.right - 60 && s.y > v.y + 60 && s.y < v.bottom - 60;
      });
      const pool = seen.length ? seen : this.shore;
      Object.assign(b, { spot: pool[Math.floor(this.rand() * pool.length)], t: 0, active: true });
    }
    b.t += dt;
    // 0–8 s drifting in, then 80 s on the sand, then the tide takes it back
    const IN = 8;
    const STAY = 80;
    if (motion && b.t > IN + STAY + 4) return this.hideBottle(60 + this.rand() * 60);
    const p = b.spot;
    const k = motion ? Math.min(1, b.t / IN) : 1;
    const out = motion && b.t > IN + STAY ? (b.t - IN - STAY) / 4 : 0;
    const off = 1.6 * (1 - k) * (1 - k) + 1.6 * out - 0.05;
    const gx = p.x + p.dx * off;
    const gy = p.y + p.dy * off;
    const floating = off > 0.35;
    const glint = !floating && Math.floor(this.time * 1.4) % 3 === 0;
    const m = ensureTexture(this.scene, `bottle:${floating ? 1 : 0}:${glint ? 1 : 0}`, () => art.bottle(floating, glint));
    const rp = rotatePoint(gx, gy, r, N);
    const s = project(rp.x, rp.y);
    const bob = floating && motion ? Math.round(Math.sin(this.time * 3)) : 0;
    b.sprite.setTexture(m.key).setOrigin(m.ax / m.width, m.ay / m.height).setPosition(Math.round(s.x), Math.round(s.y) + bob).setVisible(true);
    b.meta = m;
    if (depthIndex) b.sprite.setDepth(depthIndex.depthAt(rp.x, rp.y, 0.1));
  }

  hideBottle(next) {
    const b = this.bottle;
    b.active = false;
    b.sprite.setVisible(false);
    b.next = next;
  }

  /** The bottle was opened. */
  openBottle() {
    this.hideBottle(CONFIG.ambientMotion ? 70 + this.rand() * 50 : 20);
  }

  /** The UFO was clicked: it bolts. */
  startle() {
    this.ufo.fleeing = true;
  }

  /** Clickable wonders at a world point, topmost first. */
  pick(wx, wy) {
    const hit = (o) => {
      if (!o.meta || !o.sprite.visible) return false;
      const x0 = o.sprite.x - o.meta.ax;
      const y0 = o.sprite.y - o.meta.ay;
      return wx >= x0 - 4 && wx <= x0 + o.meta.width + 4 && wy >= y0 - 4 && wy <= y0 + o.meta.height + 4;
    };
    if (this.ufo.active && !this.ufo.fleeing && hit(this.ufo)) return "ufo";
    if (this.whale.visible && hit(this.whale)) return "whale";
    if (this.bottle.active && this.bottle.meta && hit({ ...this.bottle, meta: { ...this.bottle.meta, ax: this.bottle.meta.ax + 4, ay: this.bottle.meta.ay + 6, width: this.bottle.meta.width + 8, height: this.bottle.meta.height + 12 } })) return "bottle";
    return null;
  }
}
