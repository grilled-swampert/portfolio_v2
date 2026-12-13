// The night sky's moon, lit as it is tonight, and the Observatory's telescope. After dark
// the dome's slit shows a telescope that sweeps the sky; open the Observatory and it swings
// round to the moon. Both fade with the stars as the day comes up.
import { bus } from "../../events.js";
import { moonPhase, paintMoon } from "./astro.js";
import { ensureTexture } from "./textures.js";


function telescopeArt() {
  const c = document.createElement("canvas");
  c.width = 34;
  c.height = 10;
  const ctx = c.getContext("2d");
  const px = (x, y, w, h, col) => {
    ctx.fillStyle = col;
    ctx.fillRect(x, y, w, h);
  };
  // drawn pointing right from a pivot at (4, 5)
  px(2, 3, 6, 5, "#3B4452"); // mount
  px(6, 3, 22, 4, "#C3CCD6"); // tube, lit top
  px(6, 6, 22, 2, "#8E99A8");
  px(27, 2, 5, 6, "#E8EDF4"); // dew shield
  px(31, 3, 1, 4, "#FFD9A0"); // a glint on the lens
  px(12, 1, 6, 2, "#8E99A8"); // finder scope
  return { canvas: c, ax: 4, ay: 5 };
}

export class Observatory {
  constructor(scene) {
    this.scene = scene;
    this.phase = moonPhase();
    const moon = ensureTexture(scene, `moon:${this.phase.phase.toFixed(2)}`, () => {
      const c = document.createElement("canvas");
      c.width = c.height = 42;
      paintMoon(c, this.phase);
      return { canvas: c, ax: 21, ay: 21 };
    });
    // the moon hangs in the sky beyond the island's far corner, part of the diorama
    this.moon = scene.add.image(0, -240, moon.key).setScale(2).setDepth(-1999);
    const t = ensureTexture(scene, "telescope", telescopeArt);
    this.scope = scene.add.image(0, 0, t.key).setOrigin(4 / 34, 0.5).setScale(1.5).setVisible(false);
    this.angle = -2.2;
    this.aim = null; // a target angle while tracking the moon
    this.track = 0;
    this.time = 0;
    bus.on("city:select", ({ id }) => {
      if (id === "observatory") this.track = 14;
    });
  }

  night() {
    return (this.scene.sky?.look?.stars ?? 1) > 0.45;
  }

  update(dt) {
    this.time += dt;
    this.moon.setAlpha(this.scene.sky?.look?.stars ?? 1);

    const b = this.scene.byId.get("observatory");
    const on = b && b.data.state === "operational" && this.night();
    this.scope.setVisible(!!on);
    if (!on) return;
    const p = { x: b.top.x, y: b.top.y + 10 };
    this.scope.setPosition(p.x, p.y).setDepth(b.sprite.depth + 0.5);
    let want;
    if (this.track > 0) {
      this.track -= dt;
      want = Math.atan2(this.moon.y - p.y, this.moon.x - p.x);
    } else {
      // a slow survey of the sky
      want = -Math.PI / 2 + Math.sin(this.time * 0.11) * 0.75;
    }
    const k = Math.min(1, dt * (this.track > 0 ? 2.2 : 0.8));
    this.angle += (want - this.angle) * k;
    this.scope.setRotation(this.angle);
    this.scope.setFlipY(Math.cos(this.angle) < 0);
  }
}
