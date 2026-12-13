// A building in the scene: its sprite, outline, lights and hit area, re-made for each
// camera orientation.
import { CONFIG } from "../../config.js";
import { paintBuilding } from "../art/buildingArt.js";
import { outlineOf } from "../art/pixel.js";
import { glowDot, glowPool } from "../art/propArt.js";
import { project, rotateRect } from "../systems/iso.js";
import { ensureTexture, textureMeta } from "../systems/textures.js";

const Phaser = window.Phaser;

export class BuildingEntity {
  constructor(scene, data) {
    this.scene = scene;
    this.data = data;
    this.id = data.id;
    this.sprite = scene.add.image(0, 0, "__WHITE").setOrigin(0, 0);
    this.outline = scene.add.image(0, 0, "__WHITE").setOrigin(0, 0).setVisible(false);
    this.lights = [];
    this.hitPoly = [];
    this.rect = null;
  }

  art(r) {
    const b = this.data;
    const ov = CONFIG.ASSET_OVERRIDES[b.id];
    const ovKey = `ov:${b.id}:${Array.isArray(ov && ov.src) ? r : 0}`;
    if (ov && this.scene.textures.exists(ovKey)) {
      const key = `${ovKey}:meta`;
      return ensureTexture(this.scene, key, () => {
        const img = this.scene.textures.get(ovKey).getSourceImage();
        const W = r % 2 ? b.d : b.w;
        const D = r % 2 ? b.w : b.d;
        const [ox, oy] = ov.anchor;
        const top = oy;
        const P = (x, y, z = 0) => ({ x: ox + (x - y) * 32, y: oy + (x + y) * 16 - z });
        const c = document.createElement("canvas");
        c.width = img.width;
        c.height = img.height;
        c.getContext("2d").drawImage(img, 0, 0);
        return {
          canvas: c,
          ox,
          oy,
          hit: [P(0, 0, top), P(W, 0, top), P(W, 0), P(W, D), P(0, D), P(0, D, top)],
          lights: [],
          topZ: top,
        };
      });
    }
    const key = `b:${b.id}:${b.state}:${r}`;
    let m = textureMeta(key);
    if (!m) {
      const res = paintBuilding(b, r);
      ensureTexture(this.scene, `${key}:o`, () => ({ canvas: outlineOf(res.canvas, CONFIG.COLORS.accent) }));
      m = ensureTexture(this.scene, key, () => res);
    }
    return m;
  }

  place(r, N) {
    const b = this.data;
    const rr = rotateRect(b.x, b.y, b.w, b.d, r, N);
    this.rect = rr;
    const art = this.art(r);
    this.artMeta = art;
    const p = project(rr.x, rr.y);
    const x = p.x - art.ox;
    const y = p.y - art.oy;
    this.sprite.setTexture(art.key).setPosition(x, y);
    this.base = { x, y }; // the dream (see strange.js) drifts the building off this and back
    const oKey = `${art.key}:o`;
    if (this.scene.textures.exists(oKey)) this.outline.setTexture(oKey).setPosition(x - 1, y - 1);
    this.hitPoly = art.hit.map((q) => ({ x: q.x + x, y: q.y + y }));
    this.center = project(rr.x + rr.w / 2, rr.y + rr.d / 2, art.topZ * 0.45);
    this.top = project(rr.x + rr.w / 2, rr.y + rr.d / 2, art.topZ);
    this.ground = project(rr.x + rr.w / 2, rr.y + rr.d / 2);

    for (const l of this.lights) l.destroy();
    this.lights = [];
    for (const l of art.lights || []) {
      if (l.kind === "smoke") continue;
      if (l.kind === "pool") {
        const t = ensureTexture(this.scene, "glow:pool", () => glowPool());
        const img = this.scene.add.image(x + l.x, y + l.y, t.key).setDepth(-900).setBlendMode(Phaser.BlendModes.ADD);
        img.light = "lamp";
        if (l.r) img.setScale(l.r);
        img.bx = img.x;
        img.by = img.y;
        this.lights.push(img);
      } else {
        const color = l.color || CONFIG.COLORS.warm;
        const t = ensureTexture(this.scene, `glow:dot:${color}`, () => glowDot(color, 5));
        const img = this.scene.add.image(x + l.x, y + l.y, t.key).setBlendMode(Phaser.BlendModes.ADD);
        img.blink = l.kind === "blink";
        img.light = img.blink ? "beacon" : "lamp";
        img.bx = img.x;
        img.by = img.y;
        this.lights.push(img);
      }
    }
    this.smoke = (art.lights || []).filter((l) => l.kind === "smoke").map((l) => ({ x: x + l.x, y: y + l.y }));

    // screen bbox for the depth sorter
    return {
      x0: rr.x,
      y0: rr.y,
      x1: rr.x + rr.w,
      y1: rr.y + rr.d,
      sx0: x,
      sy0: y,
      sx1: x + art.width,
      sy1: y + art.height,
      entity: this,
    };
  }

  setDepth(rank) {
    this.sprite.setDepth(rank);
    this.outline.setDepth(rank + 0.05);
    for (const l of this.lights) if (l.depth !== -900) l.setDepth(rank + 0.1);
  }

  contains(x, y) {
    const p = this.hitPoly;
    let inside = false;
    for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
      if (p[i].y > y !== p[j].y > y && x < ((p[j].x - p[i].x) * (y - p[i].y)) / (p[j].y - p[i].y) + p[i].x) inside = !inside;
    }
    return inside;
  }
}
