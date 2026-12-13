// Traffic: cars drive the street network, keep left, and take curved turns through each
// junction and corner (straight on, left or right; never a U-turn). The network is read
// from the road tiles: every tile that isn't a straight run is a node. Purely ambient; with
// reduced motion they stay parked.
import { CONFIG } from "../../config.js";
import { autoRickshaw, car } from "../art/propArt.js";
import { project, rotatePoint, rotateSide } from "./iso.js";
import { ensureTexture } from "./textures.js";
import { rng } from "../art/pixel.js";

const COLORS = ["#B8C4D2", "#5C7BA0", "#8E3B3B", "#D9A441", "#3E5A4A", "#E8EDF4", "#6A5A8C"];
const SCREEN = { N: "NE", E: "SE", S: "SW", W: "NW" };
const DIRS = [
  [1, 0, "E"],
  [-1, 0, "W"],
  [0, 1, "S"],
  [0, -1, "N"],
];
const LANE = 0.2; // offset from the road's centre line
const TURN = 0.5; // how far before / after the junction centre a turn starts / ends

// left-hand traffic: the lane sits to the left of the direction of travel
const lane = ([dx, dy]) => ({ x: dy * LANE, y: -dx * LANE });

export class Vehicles {
  constructor(scene) {
    this.scene = scene;
    this.rand = rng("traffic");
    this.buildGraph(scene.model);
    this.cars = [];
    const r = this.rand;
    const keys = [...this.nodes.keys()];
    for (let i = 0; i < CONFIG.VEHICLE_COUNT; i++) {
      const c = {
        at: keys[Math.floor(r() * keys.length)],
        dir: null,
        next: null,
        s: 0,
        speed: 0.9 + r() * 0.7, // tiles per second
        color: COLORS[i % COLORS.length],
        auto: i % 3 === 0, // every third vehicle is an autorickshaw
        id: i,
        v: 0,
        wait: 0,
        sprite: scene.add.image(0, 0, "__WHITE"),
      };
      c.dir = this.choose(c.at, null);
      c.next = this.choose(this.edge(c).to, c.dir);
      c.s = TURN + r() * (this.length(c) - 2 * TURN);
      this.cars.push(c);
    }
  }

  /** Nodes are junctions and corners; each knows the next node in every direction. */
  buildGraph(model) {
    const N = model.size;
    const road = (x, y) => model.at(x, y)?.type === "road";
    const isNode = (x, y) => {
      const n = DIRS.filter(([dx, dy]) => road(x + dx, y + dy)).map((d) => d[2]).sort().join("");
      return n !== "EW" && n !== "NS";
    };
    this.nodes = new Map();
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) if (road(x, y) && isNode(x, y)) this.nodes.set(`${x},${y}`, { x, y, out: {} });
    for (const n of this.nodes.values()) {
      for (const d of DIRS) {
        let x = n.x + d[0];
        let y = n.y + d[1];
        let len = 1;
        while (road(x, y) && !this.nodes.has(`${x},${y}`)) {
          x += d[0];
          y += d[1];
          len++;
        }
        if (this.nodes.has(`${x},${y}`)) n.out[d[2]] = { to: `${x},${y}`, len };
      }
    }
  }

  node(key) {
    const n = this.nodes.get(key);
    return { x: n.x + 0.5, y: n.y + 0.5 };
  }

  edge(c) {
    return this.nodes.get(c.at).out[c.dir[2]];
  }

  length(c) {
    return this.edge(c).len;
  }

  // A direction out of a node that follows a street and isn't a U-turn.
  choose(key, from) {
    const out = this.nodes.get(key).out;
    let opts = DIRS.filter((d) => out[d[2]]);
    if (from) {
      const fwd = opts.filter(([dx, dy]) => !(dx === -from[0] && dy === -from[1]));
      if (fwd.length) opts = fwd;
    }
    return opts[Math.floor(this.rand() * opts.length)];
  }

  // Grid position and heading of a car at its current distance along the segment.
  position(c, at = c.s) {
    const L = this.length(c);
    const a = this.node(c.at);
    const [dx, dy] = c.dir;
    if (at < L - TURN) {
      const o = lane(c.dir);
      return { x: a.x + dx * at + o.x, y: a.y + dy * at + o.y, side: c.dir[2] };
    }
    // in the junction: quadratic curve from this lane into the next one
    const b = this.node(this.edge(c).to);
    const o1 = lane(c.dir);
    const o2 = lane(c.next);
    const p0 = { x: b.x - dx * TURN + o1.x, y: b.y - dy * TURN + o1.y };
    const p2 = { x: b.x + c.next[0] * TURN + o2.x, y: b.y + c.next[1] * TURN + o2.y };
    const straight = c.next[0] === dx && c.next[1] === dy;
    // the two lane lines cross at b + o1 + o2 when the turn is a right angle
    const ctl = straight ? { x: (p0.x + p2.x) / 2, y: (p0.y + p2.y) / 2 } : { x: b.x + o1.x + o2.x, y: b.y + o1.y + o2.y };
    const u = Math.min(1, (at - (L - TURN)) / (2 * TURN));
    const k = 1 - u;
    const x = k * k * p0.x + 2 * k * u * ctl.x + u * u * p2.x;
    const y = k * k * p0.y + 2 * k * u * ctl.y + u * u * p2.y;
    // heading from the curve's tangent, snapped to the nearest of the four sprites
    const tx = 2 * k * (ctl.x - p0.x) + 2 * u * (p2.x - ctl.x);
    const ty = 2 * k * (ctl.y - p0.y) + 2 * u * (p2.y - ctl.y);
    const side = Math.abs(tx) >= Math.abs(ty) ? (tx > 0 ? "E" : "W") : ty > 0 ? "S" : "N";
    return { x, y, side };
  }

  advance(c, dist) {
    c.s += dist;
    const L = this.length(c);
    const end = L + TURN; // the turn finishes TURN tiles into the next segment
    if (c.s >= end) {
      const over = c.s - end;
      c.at = this.edge(c).to;
      c.dir = c.next;
      c.next = this.choose(this.edge(c).to, c.dir);
      c.s = TURN + over;
    }
  }

  // Is anything in the way? Look at points a little ahead along this car's own path
  // (so it follows its turn) and yield to anything there.
  blocked(c, poses) {
    const me = poses.get(c);
    const look = [0.28, 0.5].map((d) => this.position(c, c.s + d));
    for (const o of this.cars) {
      if (o === c) continue;
      const p = poses.get(o);
      for (const q of look) {
        if (Math.hypot(p.x - q.x, p.y - q.y) >= 0.24) continue;
        // two cars waiting on each other (a junction stand-off): the lower id goes first
        const theirs = this.position(o, o.s + 0.28);
        if (Math.hypot(theirs.x - me.x, theirs.y - me.y) < 0.24 && c.id < o.id) continue;
        return true;
      }
    }
    return false;
  }

  update(dt, r, N, depthIndex) {
    const moving = CONFIG.ambientMotion;
    if (moving && dt > 0) {
      const poses = new Map(this.cars.map((c) => [c, this.position(c)]));
      for (const c of this.cars) {
        // ease up to cruising speed, brake hard when blocked; after a long wait creep on
        // regardless, so nothing can jam forever
        if (c.pass > 0) c.pass -= dt;
        const stop = !(c.pass > 0) && this.blocked(c, poses);
        c.wait = stop ? c.wait + dt : 0;
        if (c.wait > 4) {
          c.pass = 1.5;
          c.wait = 0;
        }
        const target = stop ? 0 : c.speed;
        c.v += Math.sign(target - c.v) * Math.min(Math.abs(target - c.v), (stop ? 6 : 1.5) * dt);
        this.advance(c, c.v * dt);
        poses.set(c, this.position(c));
      }
    }
    for (const c of this.cars) {
      const g = this.position(c);
      const rp = rotatePoint(g.x, g.y, r, N);
      const dir = SCREEN[rotateSide(g.side, r)];
      const wet = this.scene.weather?.wet > 0.3;
      const m = c.auto
        ? ensureTexture(this.scene, `auto:${dir}:${wet ? 1 : 0}`, () => autoRickshaw(dir, wet))
        : ensureTexture(this.scene, `car:${c.color}:${dir}`, () => car(c.color, dir));
      const s = project(rp.x, rp.y);
      c.sprite.setTexture(m.key).setOrigin(m.ax / m.width, m.ay / m.height).setPosition(Math.round(s.x), Math.round(s.y));
      if (depthIndex) c.sprite.setDepth(depthIndex.depthAt(rp.x, rp.y, 0.22));
    }
  }
}
