// The monsoon. Every few minutes a shower rolls in: the sky darkens, rain streaks the
// screen, puddles form on the roads, umbrellas come out along the seafront and the autos
// drop their rain flaps. When it clears, a rainbow stands over the sea for a while.
// None of it runs with ambient motion off.
import { CONFIG } from "../../config.js";
import { bus } from "../../events.js";
import * as art from "../art/propArt.js";
import { DECK_T, DECK_Z, LINK_Z, ROOF_Z } from "../art/propArt.js";
import { project, rotatePoint, unproject, unrotatePoint } from "./iso.js";
import { ensureTexture } from "./textures.js";
import { rng } from "../art/pixel.js";

const TOP = 1e6;
const DROPS = 260;
const SLANT = 0.25; // sideways drift per pixel of fall
const UMBRELLAS = ["#FF873E", "#3E6A90", "#B5532F", "#E9C23A", "#6A8CAF", "#E8EDF4", "#8B5CC0", "#2F6B4E"];

export class Weather {
  constructor(scene, model) {
    this.scene = scene;
    this.model = model;
    this.rand = rng("monsoon");
    this.phase = "clear";
    this.next = 70; // the first shower comes after a minute or so
    this.t = 0;
    this.rain = 0; // how hard it is raining, 0–1
    this.wet = 0; // how wet the streets are, 0–1 (dries slowly)
    this.flash = 0;
    this.nextFlash = 6;
    this.gfx = scene.add.graphics().setDepth(TOP + 2);
    this.drops = [];
    this.splashes = [];

    const N = model.size;
    const cells = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) cells.push({ x, y, c: model.cells[y * N + x] });
    // puddles on a scatter of road tiles
    const roads = cells.filter((k) => k.c.type === "road");
    this.puddles = Array.from({ length: 46 }, (_, i) => {
      const k = roads[(i * 7919 + 13) % roads.length];
      return { x: k.x + 0.25 + ((i * 37) % 50) / 100, y: k.y + 0.25 + ((i * 53) % 50) / 100, v: i % 4, img: null };
    });
    // umbrellas stroll the promenade
    const prom = cells.filter((k) => k.c.type === "promenade").sort((a, b) => a.x - b.x);
    this.walkers = [];
    for (let i = 0; i < prom.length; i += 3) {
      const k = prom[i];
      this.walkers.push({ x: k.x + 0.5, y: k.y + 0.32, span: 1.4, phase: i * 1.7, speed: 0.12 + (i % 5) * 0.02, color: UMBRELLAS[(i / 3) % UMBRELLAS.length], img: null });
    }
    // open sea for the rainbow's feet, when some is in view
    this.sea = cells.filter((k) => k.c.type === "sea").map((k) => [k.x + 0.5, k.y + 0.5]);
    this.bow = { img: null, t: 0, active: false };
  }

  /** Start a shower now (also used by tests). */
  start(duration = 42 + this.rand() * 20) {
    this.phase = "rain";
    this.t = duration;
    bus.emit("city:weather", { raining: true });
  }

  update(dt, r, N, depthIndex) {
    if (!CONFIG.ambientMotion) {
      this.rain = this.wet = 0;
      this.phase = "clear";
      this.gfx.clear();
      this.drops.length = 0;
      this.splashes.length = 0;
      this.hideAll();
      return;
    }
    // the weather cycle
    if (this.phase === "clear") {
      this.next -= dt;
      if (this.next <= 0) this.start();
    } else if ((this.t -= dt) <= 0) {
      this.phase = "clear";
      this.next = 160 + this.rand() * 120;
      bus.emit("city:weather", { raining: false });
      this.showRainbow(r, N);
    }
    const target = this.phase === "rain" ? 1 : 0;
    this.rain += Math.sign(target - this.rain) * Math.min(Math.abs(target - this.rain), dt / 6);
    this.wet = target ? Math.min(1, this.wet + dt / 10) : Math.max(0, this.wet - dt / 40);

    this.drawRain(dt, r, N);
    this.updatePuddles(r, N);
    this.updateWalkers(dt, r, N, depthIndex);
    this.updateRainbow(dt, r, N);
  }

  // ── rain that lands on things ──────────────────────────────────
  // Each drop picks a point on screen and works out which surface is visible there: a
  // roof, the viaduct's deck, the road, a lawn or the sea. It falls from the top of the
  // view to that point and splashes there (or rings out, on water). Points on a building's
  // wall are skipped, since rain doesn't land on walls.
  surfaceAt(wx, wy, r, N) {
    let front = null;
    for (const b of this.scene.buildings) if (b.hitPoly && b.contains(wx, wy) && (!front || b.sprite.depth > front.sprite.depth)) front = b;
    // the viaduct: the station canopy, or the deck elsewhere; whichever of it and the
    // building is drawn in front owns this pixel
    const rail = this.railAt(wx, wy, r, N);
    if (rail && (!front || rail.depth > front.sprite.depth)) return "splash";
    if (front) {
      const rr = front.rect;
      const z = front.artMeta.topZ;
      const roof = [project(rr.x, rr.y, z), project(rr.x + rr.w, rr.y, z), project(rr.x + rr.w, rr.y + rr.d, z), project(rr.x, rr.y + rr.d, z)];
      return inPoly(roof, wx, wy) ? "splash" : null;
    }
    const u = unproject(wx, wy);
    const g = unrotatePoint(u.x, u.y, r, N);
    const c = this.model.at(Math.floor(g.x), Math.floor(g.y));
    if (!c) return null; // beyond the map there is only sky
    return c.type === "water" || c.type === "sea" ? "ripple" : "splash";
  }

  /** The viaduct surface seen from above at a world pixel, with its draw depth. */
  railAt(wx, wy, r, N) {
    const rail = this.model.rail;
    if (!rail) return null;
    if (!this.railParts) {
      // deck and canopy sprites by tile row, for their depths
      this.railParts = new Map();
      for (const it of this.scene.props.items) {
        const o = it.data.over;
        if (it.data.type === "deck" || it.data.type === "roof") {
          const row = Math.floor(it.data.y);
          this.railParts.set(row, { ...this.railParts.get(row), [o]: it });
        }
      }
    }
    const { y0, y1 } = rail.station;
    const hit = (z, half, station) => {
      const d = unproject(wx, wy + z);
      const g = unrotatePoint(d.x, d.y, r, N);
      const row = Math.floor(g.y);
      if (Math.abs(g.x - (rail.x + 0.5)) > half || row < 0 || row >= N) return null;
      if (station !== (row >= y0 && row <= y1)) return null;
      return this.railParts.get(row)?.[station ? "roof" : "deck"] || null;
    };
    // the canopy is higher and wider than the station deck, so it covers it from above
    const part = hit(ROOF_Z, 0.66, true) || hit(DECK_Z + DECK_T, 0.3, false);
    if (part) return { depth: part.sprite.depth };
    // the sea link's deck
    const link = this.model.link;
    if (link) {
      const d = unproject(wx, wy + LINK_Z);
      const g = unrotatePoint(d.x, d.y, r, N);
      if (Math.abs(g.y - (link.y + 0.5)) < 0.34 && g.x >= link.x0 && g.x < link.x1 + 1) {
        this.linkDeck ??= this.scene.props.items.find((it) => it.data.type === "linkdeck");
        return { depth: this.linkDeck.sprite.depth + 1 };
      }
    }
    return null;
  }

  spawn(v, r, N) {
    for (let k = 0; k < 4; k++) {
      const x = v.x + this.rand() * v.width;
      const y = v.y + v.height * (0.04 + this.rand() * 0.96);
      const kind = this.surfaceAt(x, y, r, N);
      if (!kind) continue;
      const top = v.y - 10 - this.rand() * v.height * 0.3;
      return { tx: x, ty: y, y: top, kind, len: 9 + this.rand() * 7 };
    }
    return null;
  }

  drawRain(dt, r, N) {
    const g = this.gfx.clear();
    if (this.rain <= 0.01 && !this.drops.length && !this.splashes.length) return;
    const cam = this.scene.cameras.main;
    const v = cam.worldView;
    const z = cam.zoom;
    if (this.rot !== r) {
      // the city turned under the rain: start the drops afresh
      this.rot = r;
      this.railParts = null;
      this.drops.length = 0;
      this.splashes.length = 0;
    }
    // the sky closes in
    g.fillStyle(0x0a1628, 0.3 * this.rain).fillRect(v.x, v.y, v.width, v.height);
    // lightning, now and then, kept soft
    if (this.phase === "rain" && (this.nextFlash -= dt) <= 0) {
      this.flash = 0.22;
      this.nextFlash = 9 + this.rand() * 12;
    }
    if (this.flash > 0) {
      const a = this.flash > 0.14 || (this.flash < 0.08 && this.flash > 0.04) ? 0.12 : 0;
      if (a) g.fillStyle(0xdce8ff, a * this.rain).fillRect(v.x, v.y, v.width, v.height);
      this.flash -= dt;
    }
    // keep the right number of drops in the air
    const want = Math.round(DROPS * this.rain);
    for (let k = 0; k < 24 && this.drops.length < want; k++) {
      const d = this.spawn(v, r, N);
      if (d) this.drops.push(d);
    }
    // streaks, slanting with the wind
    const fall = 1000 / z;
    g.lineStyle(1 / z, 0xa8c4d9, 0.5);
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i];
      d.y += fall * dt;
      if (d.y >= d.ty) {
        this.drops.splice(i, 1);
        this.splashes.push({ x: d.tx, y: d.ty, kind: d.kind, t: 0 });
        continue;
      }
      const x = d.tx + SLANT * (d.ty - d.y);
      const len = Math.min(d.len / z, d.ty - d.y);
      g.lineBetween(x, d.y, x + SLANT * len, d.y - len);
    }
    // what happens where they land
    for (let i = this.splashes.length - 1; i >= 0; i--) {
      const p = this.splashes[i];
      p.t += dt;
      const life = p.kind === "ripple" ? 0.5 : 0.24;
      if (p.t > life) {
        this.splashes.splice(i, 1);
        continue;
      }
      const k = p.t / life;
      if (p.kind === "ripple") {
        const w = (3 + k * 14) / z;
        g.lineStyle(1 / z, 0x8fb8dc, 0.7 * (1 - k)).strokeEllipse(p.x, p.y, w * 2, w);
      } else {
        // a tiny crown: two droplets hop out sideways
        const dx = (1.5 + k * 5) / z;
        const dy = (Math.sin(k * Math.PI) * 4) / z;
        g.fillStyle(0xc8dcec, 0.85 * (1 - k));
        g.fillRect(p.x - dx, p.y - dy, 1 / z, 1 / z).fillRect(p.x + dx, p.y - dy, 1 / z, 1 / z);
        if (k < 0.4) g.fillRect(p.x - 1 / z, p.y, 3 / z, 1 / z);
      }
    }
  }

  place(list, r, N, key, paint, depth) {
    for (const o of list) {
      if (!o.img) o.img = this.scene.add.image(0, 0, "__WHITE");
      const m = ensureTexture(this.scene, key(o), () => paint(o));
      const rp = rotatePoint(o.x, o.y, r, N);
      const s = project(rp.x, rp.y);
      o.img.setTexture(m.key).setOrigin(m.ax / m.width, m.ay / m.height).setPosition(Math.round(s.x), Math.round(s.y));
      if (depth) o.img.setDepth(depth(rp));
    }
  }

  updatePuddles(r, N) {
    const show = this.wet > 0.02;
    if (!show) {
      for (const p of this.puddles) p.img?.setVisible(false);
      return;
    }
    if (this.puddleRot !== r || !this.puddles[0].img) {
      this.puddleRot = r;
      this.place(this.puddles, r, N, (p) => `puddle:${p.v}`, (p) => art.puddle(p.v), () => -940);
    }
    for (const p of this.puddles) p.img.setVisible(true).setAlpha(Math.min(1, this.wet * 1.4));
  }

  updateWalkers(dt, r, N, depthIndex) {
    const out = this.rain > 0.35;
    for (const w of this.walkers) {
      if (!out) {
        w.img?.setVisible(false);
        continue;
      }
      w.phase += dt * w.speed;
      const gx = w.x + Math.sin(w.phase) * w.span;
      const step = Math.floor(w.phase * 18) % 2;
      const m = ensureTexture(this.scene, `umbrella:${w.color}:${step}`, () => art.umbrellaWalker(w.color, step));
      if (!w.img) w.img = this.scene.add.image(0, 0, m.key);
      const rp = rotatePoint(gx, w.y, r, N);
      const s = project(rp.x, rp.y);
      w.img.setTexture(m.key).setOrigin(m.ax / m.width, m.ay / m.height).setPosition(Math.round(s.x), Math.round(s.y)).setVisible(true);
      // walking right or left on screen: flip the sprite to face the way it goes
      w.img.setFlipX(Math.cos(w.phase) < 0 !== (r === 1 || r === 2));
      if (depthIndex) w.img.setDepth(depthIndex.depthAt(rp.x, rp.y, 0.15));
    }
  }

  // ── the rainbow ────────────────────────────────────────────────
  showRainbow(r, N) {
    const v = this.scene.cameras.main.worldView;
    // feet in open sea that is on screen, low in the view so the arc fits above it
    const seen = this.sea.filter(([x, y]) => {
      const g = rotatePoint(x, y, r, N);
      const p = project(g.x, g.y);
      return p.x > v.x + v.width * 0.25 && p.x < v.right - v.width * 0.25 && p.y > v.y + v.height * 0.45 && p.y < v.bottom - 20;
    });
    let x, y;
    if (seen.length) [x, y] = seen[Math.floor(this.rand() * seen.length)];
    else {
      // no sea in view: stand it over whatever is in the lower middle of the screen
      const g = unproject(v.centerX + (this.rand() - 0.5) * v.width * 0.3, v.y + v.height * 0.8);
      ({ x, y } = unrotatePoint(g.x, g.y, r, N));
    }
    const m = ensureTexture(this.scene, "rainbow", () => art.rainbow());
    if (!this.bow.img) this.bow.img = this.scene.add.image(0, 0, m.key).setDepth(TOP + 1).setBlendMode(window.Phaser.BlendModes.ADD);
    Object.assign(this.bow, { x, y, t: 0, active: true, meta: m, dur: 32 });
  }

  updateRainbow(dt, r, N) {
    const b = this.bow;
    if (!b.active) {
      b.img?.setVisible(false);
      return;
    }
    b.t += dt;
    if (b.t > b.dur) {
      b.active = false;
      b.img.setVisible(false);
      return;
    }
    const a = Math.min(1, b.t / 4, (b.dur - b.t) / 5);
    const rp = rotatePoint(b.x, b.y, r, N);
    const s = project(rp.x, rp.y);
    b.screen = s;
    b.img.setOrigin(0.5, 1).setPosition(Math.round(s.x), Math.round(s.y)).setAlpha(0.5 * a).setVisible(true);
  }

  /** Is a world point on the rainbow's arc? */
  pick(wx, wy) {
    const b = this.bow;
    if (!b.active || !b.screen || b.t < 2) return null;
    const d = Math.hypot(wx - b.screen.x, b.screen.y - wy);
    return wy < b.screen.y && d >= b.meta.r0 - 4 && d <= b.meta.r1 + 4 ? "rainbow" : null;
  }

  hideAll() {
    for (const p of this.puddles) p.img?.setVisible(false);
    for (const w of this.walkers) w.img?.setVisible(false);
    if (this.bow.img) this.bow.img.setVisible(false);
    this.bow.active = false;
  }
}

function inPoly(p, x, y) {
  let inside = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    if (p[i].y > y !== p[j].y > y && x < ((p[j].x - p[i].x) * (y - p[i].y)) / (p[j].y - p[i].y) + p[i].x) inside = !inside;
  }
  return inside;
}
