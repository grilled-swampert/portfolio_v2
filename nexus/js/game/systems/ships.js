// Sea traffic: freighters docked at the harbour cranes, and a few ships sailing a loop
// around the island. With reduced motion everything stays where it is.
import { CONFIG } from "../../config.js";
import { ship } from "../art/propArt.js";
import { project, rotatePoint, rotateSide } from "./iso.js";
import { ensureTexture } from "./textures.js";

const SCREEN = { N: "NE", E: "SE", S: "SW", W: "NW" };
const FLEET = [
  { kind: "ferry", speed: 0.75, lane: 1.1, cw: true },
  { kind: "cargo", speed: 0.45, lane: 1.6, cw: false },
  { kind: "sail", speed: 0.55, lane: 2.0, cw: false },
  { kind: "sail", speed: 0.5, lane: 2.6, cw: true },
];

export class Ships {
  constructor(scene, model) {
    this.scene = scene;
    this.time = 0;
    const N = model.size;
    this.docked = model.ships.map((s) => ({ ...s, sprite: scene.add.image(0, 0, "__WHITE") }));
    this.sailing = FLEET.slice(0, CONFIG.SHIP_COUNT).map((f, i) => {
      // a rectangular loop `lane` tiles in from the map edge, corners rounded
      const m = f.lane;
      const points = Ships.path({ x0: m, y0: m, x1: N - m, y1: N - m, r: 3 });
      const total = points[points.length - 1].d;
      return { ...f, points, s: (i * 0.29 + 0.1) * total, sprite: scene.add.image(0, 0, "__WHITE") };
    });
  }

  // A rounded rectangle, sampled every ~0.1 tile, walked clockwise in grid terms.
  static path(loop) {
    const { x0, y0, x1, y1, r } = loop;
    const corners = [
      [x1 - r, y0 + r, -Math.PI / 2],
      [x1 - r, y1 - r, 0],
      [x0 + r, y1 - r, Math.PI / 2],
      [x0 + r, y0 + r, Math.PI],
    ];
    const pts = [];
    for (const [cx, cy, a0] of corners) for (let k = 0; k <= 8; k++) {
      const a = a0 + (k / 8) * (Math.PI / 2);
      pts.push({ x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r });
    }
    pts.push(pts[0]);
    const out = [{ ...pts[0], d: 0 }];
    for (let i = 1; i < pts.length; i++) {
      const p = pts[i - 1];
      const q = pts[i];
      const len = Math.hypot(q.x - p.x, q.y - p.y);
      const n = Math.max(1, Math.ceil(len / 0.1));
      for (let j = 1; j <= n; j++) out.push({ x: p.x + ((q.x - p.x) * j) / n, y: p.y + ((q.y - p.y) * j) / n, d: out[out.length - 1].d + len / n });
    }
    return out;
  }

  onLoop(sh, s) {
    const P = sh.points;
    const total = P[P.length - 1].d;
    s = ((s % total) + total) % total;
    let lo = 0;
    let hi = P.length - 1;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (P[mid].d <= s) lo = mid;
      else hi = mid;
    }
    const a = P[lo];
    const b = P[hi];
    const u = (s - a.d) / (b.d - a.d || 1);
    const tx = (b.x - a.x) * (sh.cw ? 1 : -1);
    const ty = (b.y - a.y) * (sh.cw ? 1 : -1);
    const side = Math.abs(tx) >= Math.abs(ty) ? (tx > 0 ? "E" : "W") : ty > 0 ? "S" : "N";
    return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, side };
  }

  draw(sprite, kind, gx, gy, side, r, N, depthIndex, wake, bob) {
    const rp = rotatePoint(gx, gy, r, N);
    const dir = SCREEN[rotateSide(side, r)];
    const m = ensureTexture(this.scene, `ship:${kind}:${dir}:${wake ? 1 : 0}`, () => ship(kind, dir, wake));
    const s = project(rp.x, rp.y);
    sprite.setTexture(m.key).setOrigin(m.ax / m.width, m.ay / m.height).setPosition(Math.round(s.x), Math.round(s.y) + bob);
    if (depthIndex) sprite.setDepth(depthIndex.depthAt(rp.x, rp.y, kind === "sail" ? 0.4 : 1));
  }

  update(dt, r, N, depthIndex) {
    const motion = CONFIG.ambientMotion;
    if (motion) this.time += dt;
    for (const [i, d] of this.docked.entries()) {
      const bob = motion ? Math.round(Math.sin(this.time * 1.1 + i * 2) * 0.6) : 0;
      this.draw(d.sprite, d.kind, d.x, d.y, d.heading, r, N, depthIndex, false, bob);
    }
    for (const sh of this.sailing) {
      if (motion) sh.s += (sh.cw ? 1 : -1) * sh.speed * dt;
      const p = this.onLoop(sh, sh.s);
      const bob = motion ? Math.round(Math.sin(this.time * 1.7 + sh.lane) * 0.8) : 0;
      this.draw(sh.sprite, sh.kind, p.x, p.y, p.side, r, N, depthIndex, true, bob);
    }
  }
}
