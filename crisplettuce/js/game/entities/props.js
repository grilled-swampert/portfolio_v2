// Static props (trees, lamps, benches, stakes, fountain, cat) and the ambient life around
// them: lamp glows, fountain spray, a drifting boat, water glints, chimney smoke.
import { CONFIG } from "../../config.js";
import * as art from "../art/propArt.js";
import { project, rotatePoint, rotateSide } from "../systems/iso.js";
import { ensureTexture } from "../systems/textures.js";

const Phaser = window.Phaser;

const MAKERS = {
  tree: (p) => [`tree:${p.variant}`, () => art.treeRound(p.variant)],
  pine: (p) => [`pine:${p.variant % 2}`, () => art.treePine(p.variant % 2)],
  bush: () => ["bush", () => art.bush()],
  lamp: () => ["lamp", () => art.lamp()],
  bench: (p, r) => {
    const axis = (p.axis === "x") === (r % 2 === 0) ? "x" : "y";
    return [`bench:${axis}`, () => art.bench(axis)];
  },
  fountain: () => ["fountain", () => art.fountain()],
  boat: () => ["boat", () => art.boat()],
  cat: () => ["cat", () => art.cat()],
  stake: () => ["stake", () => art.stake()],
  gantry: (p, r) => {
    const dir = SCREEN[rotateSide(p.facing, r)];
    return [`gantry:${dir}`, () => art.gantry(dir)];
  },
  containers: (p, r) => {
    const axis = (p.axis === "x") === (r % 2 === 0) ? "x" : "y";
    return [`cont:${axis}:${p.variant}:${p.stack}`, () => art.containers(axis, p.variant, p.stack)];
  },
  lighthouse: () => ["lighthouse", () => art.lighthouse()],
  kiosk: () => ["kiosk", () => art.kiosk()],
  pillar: (p) => [`pillar:${p.wet ? 1 : 0}`, () => art.viaductPillar(p.wet)],
  deck: (p, r) => {
    const axis = (p.axis === "x") === (r % 2 === 0) ? "x" : "y";
    return [`deck:${axis}:${p.station ? 1 : 0}${p.span ? 1 : 0}`, () => art.viaductDeck(axis, p)];
  },
  roof: (p, r) => {
    const axis = (p.axis === "x") === (r % 2 === 0) ? "x" : "y";
    return [`roof:${axis}:${p.sign ? 1 : 0}`, () => art.stationRoof(axis, p.sign)];
  },
  linkdeck: (p, r) => {
    const axis = (p.axis === "x") === (r % 2 === 0) ? "x" : "y";
    return [`linkdeck:${axis}`, () => art.linkDeck(axis)];
  },
  pylon: (p, r) => {
    const axis = (p.axis === "x") === (r % 2 === 0) ? "x" : "y";
    return [`pylon:${axis}:${p.reach}`, () => art.linkPylon(axis, p.reach)];
  },
  lantern: () => ["lantern", () => art.lantern()],
  statue: () => ["statue", () => art.statueBody()],
  wheel: (p, r, f = 0) => {
    const axis = (p.axis === "x") === (r % 2 === 0) ? "x" : "y";
    return [`wheel:${axis}:${f}`, () => art.ferrisWheel(axis, f, p.frames)];
  },
  carousel: (p, r, f = 0) => [`carousel:${f}`, () => art.carousel(f)],
};
const SCREEN = { N: "NE", E: "SE", S: "SW", W: "NW" };
const RADIUS = { fountain: 0.9, tree: 0.3, pine: 0.3, gantry: 0.5, containers: 0.36, lighthouse: 0.45, wheel: 0.8, carousel: 0.75, kiosk: 0.3, deck: 0.5, roof: 0.5, pillar: 0.07, statue: 0.22, linkdeck: 0.5, pylon: 0.5, lantern: 0.3 };
// The lighthouse keeps signalling one word in Morse, all night.
export const MORSE_WORD = "AHOY";
const MORSE = { A: ".-", H: "....", O: "---", Y: "-.--" };
const UNIT = 0.32; // seconds per Morse unit
const SIGNAL = (() => {
  // on/off runs in units: dot 1, dash 3, gap in a letter 1, between letters 3, then a pause of 10
  const runs = [];
  [...MORSE_WORD].forEach((ch, i) => {
    if (i) runs.push([false, 3]);
    [...MORSE[ch]].forEach((s, j) => {
      if (j) runs.push([false, 1]);
      runs.push([true, s === "." ? 1 : 3]);
    });
  });
  runs.push([false, 10]);
  return runs;
})();
const SIGNAL_LEN = SIGNAL.reduce((a, [, n]) => a + n, 0);
function signalOn(t) {
  let u = (t / UNIT) % SIGNAL_LEN;
  for (const [on, n] of SIGNAL) {
    if (u < n) return on;
    u -= n;
  }
  return false;
}
const BEACON = { lighthouse: ["#FFD9A0", 12, "pulse"], gantry: ["#FF5A3C", 4, "blink"], pylon: ["#FF5A3C", 4, "blink"], lantern: ["#FFD9A0", 9, "pulse"] };

export class PropLayer {
  constructor(scene, model) {
    this.scene = scene;
    this.model = model;
    this.items = model.props.map((p) => ({ data: p, sprite: scene.add.image(0, 0, "__WHITE"), glow: null }));
    this.glints = [];
    this.spray = [];
    this.puffs = [];
    this.smokeTimer = 0;
    this.time = 0;
  }

  place(r, N) {
    const out = [];
    for (const it of this.items) {
      const p = it.data;
      if (p.moving) {
        it.sprite.setVisible(true);
        continue;
      }
      const [key, paint] = MAKERS[p.type](p, r);
      const m = ensureTexture(this.scene, `prop:${key}`, paint);
      const rp = rotatePoint(p.x, p.y, r, N);
      const s = project(rp.x, rp.y);
      it.sprite.setTexture(m.key).setOrigin(m.ax / m.width, m.ay / m.height).setPosition(Math.round(s.x), Math.round(s.y));
      it.screen = s;
      it.frame = -1;
      it.meta = m;
      const rad = RADIUS[p.type] || 0.15;
      out.push({
        x0: rp.x - rad,
        y0: rp.y - rad,
        x1: rp.x + rad,
        y1: rp.y + rad,
        sx0: s.x - m.ax,
        sy0: s.y - m.ay,
        sx1: s.x - m.ax + m.width,
        sy1: s.y - m.ay + m.height,
        entity: it,
        over: p.over || null, // viaduct layer: pillar | deck | roof
        cross: p.over ? ((p.axis === "x") === (r % 2 === 0) ? "y" : "x") : null, // across the line
      });
      if (p.type === "lamp") {
        if (!it.glow) {
          const g = ensureTexture(this.scene, "glow:pool", () => art.glowPool());
          it.glow = this.scene.add.image(0, 0, g.key).setDepth(-900).setBlendMode(Phaser.BlendModes.ADD);
          const d = ensureTexture(this.scene, `glow:dot:${CONFIG.COLORS.warm}`, () => art.glowDot(CONFIG.COLORS.warm, 5));
          it.head = this.scene.add.image(0, 0, d.key).setBlendMode(Phaser.BlendModes.ADD);
          it.glow.light = it.head.light = "lamp"; // switched off by day (see sky.js)
        }
        it.glow.setPosition(s.x + 4, s.y + 2);
        it.head.setPosition(s.x - m.ax + m.light.x, s.y - m.ay + m.light.y);
      }
      if (p.type === "statue") {
        if (!it.face) it.face = this.scene.add.image(0, 0, "__WHITE");
        it.face.setPosition(Math.round(s.x - m.ax + m.neck.x), Math.round(s.y - m.ay + m.neck.y));
        it.look = -1;
      }
      if (BEACON[p.type]) {
        const [color, size, mode] = BEACON[p.type];
        if (!it.head) {
          const d = ensureTexture(this.scene, `glow:dot:${color}:${size}`, () => art.glowDot(color, size));
          it.head = this.scene.add.image(0, 0, d.key).setBlendMode(Phaser.BlendModes.ADD);
          it.head.light = "beacon"; // still shows by day, just fainter
          if (p.type === "lighthouse") {
            const g = ensureTexture(this.scene, "glow:sea", () => art.glowPool("#FFD9A0", 70, 35));
            it.glow = this.scene.add.image(0, 0, g.key).setDepth(-900).setBlendMode(Phaser.BlendModes.ADD);
            it.glow.light = "lamp";
          }
        }
        it.head.setPosition(Math.round(s.x - m.ax + m.light.x), Math.round(s.y - m.ay + m.light.y));
        if (it.glow) it.glow.setPosition(s.x, s.y);
        this.scene.tweens.killTweensOf(it.head);
        it.morse = CONFIG.ambientMotion && p.type === "lighthouse"; // its blinking is driven in update()
        if (it.glow) it.glow.setAlpha(1);
        if (it.morse) it.head.setAlpha(1);
        else if (CONFIG.ambientMotion) {
          const pulse = mode === "pulse";
          this.scene.tweens.add({ targets: it.head, alpha: pulse ? 0.35 : 0.1, duration: pulse ? 1400 : 600, yoyo: true, repeat: -1, hold: pulse ? 200 : 400, delay: (p.y * 97) % 900 });
        } else it.head.setAlpha(0.9);
      }
    }
    this.placeWater(r, N);
    return out;
  }

  setDepth(entity, rank) {
    entity.sprite.setDepth(rank);
    if (entity.head) entity.head.setDepth(rank + 0.1);
    if (entity.face) entity.face.setDepth(rank + 0.2);
  }

  placeWater(r, N) {
    for (const g of this.glints) g.destroy();
    this.glints = [];
    if (!CONFIG.ambientMotion) return;
    const water = [];
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (["water", "sea"].includes(this.model.cells[y * N + x].type)) water.push([x, y]);
    const t = ensureTexture(this.scene, "glint", () => art.pixelDot("#3E7BAA", 4, 1));
    for (let i = 0; i < 90; i++) {
      const [x, y] = water[(i * 7919) % water.length];
      const rp = rotatePoint(x + 0.5, y + 0.5, r, N);
      const s = project(rp.x, rp.y);
      const g = this.scene.add.image(Math.round(s.x + ((i * 13) % 20) - 10), Math.round(s.y + ((i * 7) % 8) - 4), t.key).setDepth(-950).setAlpha(0);
      this.scene.tweens.add({ targets: g, alpha: 0.9, duration: 900, yoyo: true, repeat: -1, delay: (i * 377) % 4000, repeatDelay: 1500 + ((i * 911) % 3000) });
      this.glints.push(g);
    }
  }

  /** The statue's head turns to whatever the visitor is pointing at. */
  watch(it) {
    const f = it.face;
    const t = this.scene.pointer;
    let dir = 2; // facing the viewer when there is nothing to watch
    if (t) {
      const a = Math.atan2((t.y - f.y) * 2, t.x - f.x); // squash: the ground is a flattened view
      dir = (Math.round(a / (Math.PI / 4)) + 8) % 8;
      if (Math.hypot(t.x - f.x, t.y - f.y) < 6) dir = 2;
    }
    if (this.stare > 0) dir = 2;
    if (dir === it.look) return;
    it.look = dir;
    const m = ensureTexture(this.scene, `prop:statueHead:${dir}`, () => art.statueHead(dir));
    f.setTexture(m.key).setOrigin(m.ax / m.width, m.ay / m.height);
  }

  /** Moving props (the boat) and particles. */
  update(dt, r, N, depthIndex, smokeSources) {
    this.time += dt;
    if (this.stare > 0) this.stare -= dt;
    for (const it of this.items) if (it.face) this.watch(it);
    const motion = CONFIG.ambientMotion;
    for (const it of this.items) {
      const p = it.data;
      if (!p.moving) continue;
      const m = ensureTexture(this.scene, "prop:boat", () => art.boat());
      const a = motion ? this.time * 0.05 : 0.8;
      const gx = p.x + Math.cos(a) * 1.6;
      const gy = p.y + Math.sin(a) * 1.0;
      const rp = rotatePoint(gx, gy, r, N);
      const s = project(rp.x, rp.y);
      const bob = motion ? Math.round(Math.sin(this.time * 2) * 0.8) : 0;
      it.sprite.setTexture(m.key).setOrigin(m.ax / m.width, m.ay / m.height).setPosition(Math.round(s.x), Math.round(s.y) + bob);
      if (depthIndex) it.sprite.setDepth(depthIndex.depthAt(rp.x, rp.y, 0.3));
    }
    if (!motion) return;

    // animated rides: swap to the next pre-drawn frame
    for (const it of this.items) {
      const p = it.data;
      if (!p.frames || !it.meta) continue;
      const f = Math.floor(this.time * p.fps * (this.rush || 1)) % p.frames;
      if (f === it.frame) continue;
      it.frame = f;
      const [key, paint] = MAKERS[p.type](p, r, f);
      const m = ensureTexture(this.scene, `prop:${key}`, paint);
      it.sprite.setTexture(m.key);
    }
    if (this.rush && (this.rushT -= dt) <= 0) this.rush = 0;

    // the lighthouse spells its word; after it is answered it flashes for joy
    for (const it of this.items) {
      if (!it.morse || !it.head) continue;
      const party = this.party > 0;
      const on = party ? Math.floor(this.time * 8) % 2 === 0 : signalOn(this.time);
      it.head.setAlpha(on ? 1 : 0.12);
      if (it.glow) it.glow.setAlpha(on ? 1 : 0.35);
    }
    if (this.party > 0) this.party -= dt;

    // fountain spray
    const fountain = this.items.find((i) => i.data.type === "fountain");
    if (fountain && fountain.meta) {
      const drop = ensureTexture(this.scene, "drop", () => art.pixelDot("#8FC3E8", 1, 1));
      if (this.spray.length < (this.burst ? 90 : 26)) {
        const sx = fountain.screen.x - fountain.meta.ax + fountain.meta.spout.x;
        const sy = fountain.screen.y - fountain.meta.ay + fountain.meta.spout.y;
        const img = this.scene.add.image(sx, sy, drop.key).setDepth(fountain.sprite.depth + 0.2);
        const power = this.burst ? 2.2 : 1;
        this.spray.push({ img, x: sx, y: sy, vx: (Math.random() - 0.5) * 26 * power, vy: -(28 + Math.random() * 20) * power, t: 0 });
      }
      for (let i = this.spray.length - 1; i >= 0; i--) {
        const d = this.spray[i];
        d.t += dt;
        d.vy += 90 * dt;
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        d.img.setPosition(Math.round(d.x), Math.round(d.y));
        if (d.t > 1.0) {
          d.img.destroy();
          this.spray.splice(i, 1);
        }
      }
      if (this.burst && (this.burst -= dt) <= 0) this.burst = 0;
    }

    // chimney smoke
    this.smokeTimer += dt;
    if (this.smokeTimer > 0.5 && smokeSources.length) {
      this.smokeTimer = 0;
      const puff = ensureTexture(this.scene, "puff", () => art.pixelDot("#4A5668", 3, 3));
      for (const s of smokeSources) {
        const img = this.scene.add.image(s.x, s.y, puff.key).setDepth(s.depth + 0.2).setAlpha(0.7);
        this.scene.tweens.add({
          targets: img,
          y: s.y - 34,
          x: s.x + 10,
          alpha: 0,
          scale: 2,
          duration: 3200,
          onComplete: () => img.destroy(),
        });
      }
    }
  }

  splash() {
    this.burst = 2.5;
  }

  /** The lighthouse's message was answered. */
  celebrate() {
    this.party = 5;
  }

  /** Spin the rides faster for a few seconds. */
  spin() {
    this.rush = 4;
    this.rushT = 4;
  }
}
