// The suburban train: four cars on the viaduct. It runs in from the mainland, slows into
// the station, dwells with its doors open, crosses the island and leaves over the sea,
// then comes back the other way. With reduced motion it waits at the platform.
import { CONFIG } from "../../config.js";
import { DECK_Z, trainCar } from "../art/propArt.js";
import { project, rotatePoint, rotateSide } from "./iso.js";
import { ensureTexture } from "./textures.js";

const SCREEN = { N: "NE", E: "SE", S: "SW", W: "NW" };
const CARS = 4;
const GAP = 1.0; // tiles between car centres
const VMAX = 3.2; // tiles per second
const ACCEL = 1.4;
const DWELL = 5;
const LAYOVER = 7; // seconds off-map before the return run

export class Train {
  constructor(scene, model) {
    this.scene = scene;
    this.N = model.size;
    this.x = model.rail.x + 0.5;
    const st = model.rail.station;
    this.stop = (st.y0 + st.y1 + 1) / 2; // centre of the platform
    this.cars = Array.from({ length: CARS }, () => scene.add.image(0, 0, "__WHITE"));
    // start at the platform, about to leave southbound
    this.dir = 1;
    this.mid = this.stop;
    this.v = 0;
    this.phase = "dwell";
    this.t = DWELL - 1.5;
  }

  // head position from the train's midpoint
  carY(i) {
    return this.mid + this.dir * ((CARS - 1) / 2 - i) * GAP;
  }

  step(dt) {
    const N = this.N;
    if (this.phase === "dwell") {
      if ((this.t += dt) >= DWELL) this.phase = "depart";
      return;
    }
    if (this.phase === "layover") {
      if ((this.t += dt) >= LAYOVER) {
        this.dir = -this.dir;
        this.mid = this.dir > 0 ? -CARS * GAP : N + CARS * GAP;
        this.v = VMAX;
        this.phase = "arrive";
      }
      return;
    }
    if (this.phase === "arrive") {
      const dist = (this.stop - this.mid) * this.dir;
      // brake so it stops on the mark: v = sqrt(2 a d)
      this.v = Math.min(VMAX, Math.sqrt(Math.max(0, 2 * ACCEL * dist)) + 0.05);
      this.mid += this.dir * Math.min(this.v * dt, Math.max(0, dist));
      if (dist <= 0.001) {
        this.mid = this.stop;
        this.v = 0;
        this.phase = "dwell";
        this.t = 0;
      }
      return;
    }
    // depart: accelerate away and off the map
    this.v = Math.min(VMAX, this.v + ACCEL * dt);
    this.mid += this.dir * this.v * dt;
    const gone = this.dir > 0 ? this.mid > N + CARS * GAP : this.mid < -CARS * GAP;
    if (gone) {
      this.phase = "layover";
      this.t = 0;
    }
  }

  update(dt, r, N, depthIndex) {
    if (CONFIG.ambientMotion) this.step(dt);
    const side = this.dir > 0 ? "S" : "N";
    const dir = SCREEN[rotateSide(side, r)];
    for (let i = 0; i < CARS; i++) {
      const img = this.cars[i];
      const gy = this.carY(i);
      // fade in and out at the map's edges, where the line runs on to the mainland
      const edge = Math.min(gy + 0.5, N + 0.5 - gy);
      if (edge <= 0 || this.phase === "layover") {
        img.setVisible(false);
        continue;
      }
      const part = i === 0 ? "head" : i === CARS - 1 ? "tail" : "mid";
      const m = ensureTexture(this.scene, `train:${dir}:${part}`, () => trainCar(dir, part));
      const rp = rotatePoint(this.x, gy, r, N);
      const s = project(rp.x, rp.y);
      img.setTexture(m.key).setOrigin(m.ax / m.width, m.ay / m.height).setPosition(Math.round(s.x), Math.round(s.y));
      img.setVisible(true).setAlpha(Math.min(1, edge / 1.5));
      if (depthIndex) {
        // the car's real outline (the canvas has a lot of empty margin): ~0.6 tile wide,
        // from the deck up to its roof
        const box = { sx0: img.x - 22, sx1: img.x + 22, sy0: img.y - DECK_Z - 26, sy1: img.y - DECK_Z + 4 };
        img.setDepth(depthIndex.depthAt(rp.x, rp.y, 0.46, box, true));
      }
    }
  }
}
