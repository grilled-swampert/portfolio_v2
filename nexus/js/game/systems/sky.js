// Time of day. The city follows the visitor's own clock: night, a pink dawn, full
// daylight and an orange dusk. The art is painted for night; daylight comes from a colour
// grade over the whole camera (WebGL only), plus the sky colour, the stars fading out and
// the street lamps switching off. Sunrise and sunset are taken as about 06:30 and 18:45,
// close to Mumbai's all year. A preview hour can be forced from the command palette.
import { CONFIG } from "../../config.js";
import { bus } from "../../events.js";

// hour → look. gain: per-channel multiplier on the night art. sky: the background colour.
// stars: starfield opacity. lamps: street and window lights. beacons: lighthouse, cranes.
const KEYS = [
  { h: 0, gain: [1, 1, 1], sky: "#0B1424", stars: 1, lamps: 1, beacons: 1 },
  { h: 5.2, gain: [1, 1, 1], sky: "#0B1424", stars: 1, lamps: 1, beacons: 1 },
  { h: 6.3, gain: [1.7, 1.3, 1.25], sky: "#6B4A63", stars: 0.25, lamps: 0.75, beacons: 0.9 },
  { h: 7.6, gain: [2.3, 2.15, 1.75], sky: "#7FA6C9", stars: 0, lamps: 0.08, beacons: 0.55 },
  { h: 16.8, gain: [2.3, 2.15, 1.75], sky: "#7FA6C9", stars: 0, lamps: 0.08, beacons: 0.55 },
  { h: 18.2, gain: [1.95, 1.35, 1.0], sky: "#B5613F", stars: 0.1, lamps: 0.7, beacons: 0.85 },
  { h: 19.6, gain: [1, 1, 1], sky: "#0B1424", stars: 1, lamps: 1, beacons: 1 },
  { h: 24, gain: [1, 1, 1], sky: "#0B1424", stars: 1, lamps: 1, beacons: 1 },
];

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);

export function phaseName(h) {
  if (h >= 5.2 && h < 7.6) return "Dawn";
  if (h >= 7.6 && h < 16.8) return "Day";
  if (h >= 16.8 && h < 19.6) return "Dusk";
  return "Night";
}

export function lookAt(h) {
  h = ((h % 24) + 24) % 24;
  let i = 0;
  while (KEYS[i + 1].h <= h && i < KEYS.length - 2) i++;
  const a = KEYS[i];
  const b = KEYS[i + 1];
  const t = smooth((h - a.h) / (b.h - a.h));
  const sa = hex(a.sky);
  const sb = hex(b.sky);
  return {
    gain: a.gain.map((g, k) => lerp(g, b.gain[k], t)),
    sky: sa.map((v, k) => Math.round(lerp(v, sb[k], t))),
    stars: lerp(a.stars, b.stars, t),
    lamps: lerp(a.lamps, b.lamps, t),
    beacons: lerp(a.beacons, b.beacons, t),
  };
}

export class Sky {
  constructor(scene) {
    this.scene = scene;
    this.forced = null; // preview hour, or null to follow the clock
    this.timer = 0;
    const cam = scene.cameras.main;
    this.grade = scene.game.renderer.type === window.Phaser.WEBGL && cam.postFX ? cam.postFX.addColorMatrix() : null;
    this.apply();
  }

  hour() {
    if (this.forced !== null) return this.forced;
    const d = new Date();
    return d.getHours() + d.getMinutes() / 60;
  }

  /** Force an hour (0–24) for a preview, or null to follow the visitor's clock again. */
  set(hour) {
    this.forced = hour;
    this.apply();
  }

  update(dt) {
    // the clock moves slowly: once every 20 s is plenty
    if ((this.timer += dt) < 20) return;
    this.timer = 0;
    this.apply();
  }

  apply() {
    const h = this.hour();
    const look = lookAt(h);
    const cam = this.scene.cameras.main;
    const day = this.grade !== null;
    const gain = day ? look.gain : [1, 1, 1];
    if (this.grade) {
      const [r, g, b] = gain;
      this.grade.set([r, 0, 0, 0, 0, 0, g, 0, 0, 0, 0, 0, b, 0, 0, 0, 0, 0, 1, 0]);
    }
    // the background goes through the grade too, so divide it back out
    const sky = day ? look.sky : hex(CONFIG.COLORS.background);
    cam.setBackgroundColor(window.Phaser.Display.Color.GetColor(...sky.map((v, k) => Math.min(255, Math.round(v / gain[k])))));
    this.scene.stars?.setAlpha(day ? look.stars : 1);
    const level = (kind) => (kind === "beacon" ? look.beacons : look.lamps);
    for (const o of this.scene.children.list) {
      if (!o.light) continue;
      // lights are added (blend ADD), so a darker tint is a dimmer light
      const v = Math.round(255 * (day ? level(o.light) : 1));
      o.setTint(window.Phaser.Display.Color.GetColor(v, v, v));
    }
    this.look = look;
    const name = phaseName(h);
    if (name !== this.name) {
      this.name = name;
      bus.emit("city:sky", { phase: name, hour: h, forced: this.forced !== null });
    }
  }
}
