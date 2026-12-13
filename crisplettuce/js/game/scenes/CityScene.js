// The city: ground, buildings, props and traffic, plus the public API the UI drives.
import { CONFIG } from "../../config.js";
import { bus } from "../../events.js";
import { paintGround } from "../art/terrainArt.js";
import { selectionRing, starfield } from "../art/propArt.js";
import { BuildingEntity } from "../entities/BuildingEntity.js";
import { PropLayer } from "../entities/props.js";
import { CameraController } from "../camera/CameraController.js";
import { Vehicles } from "../systems/vehicles.js";
import { Ships } from "../systems/ships.js";
import { Wonders } from "../systems/wonders.js";
import { Train } from "../systems/train.js";
import { Weather } from "../systems/weather.js";
import { Sky } from "../systems/sky.js";
import { Observatory } from "../systems/observatory.js";
import { Strange } from "../systems/strange.js";
import { sortStatics } from "../systems/depth.js";
import { project, rotatePoint, unproject, unrotatePoint } from "../systems/iso.js";
import { ensureTexture } from "../systems/textures.js";

const Phaser = window.Phaser;

export class CityScene extends Phaser.Scene {
  constructor() {
    super("city");
  }

  init(data) {
    this.model = data.model;
    this.onReady = data.onReady;
  }

  preload() {
    for (const [id, ov] of Object.entries(CONFIG.ASSET_OVERRIDES)) {
      const srcs = Array.isArray(ov.src) ? ov.src : [ov.src];
      srcs.forEach((src, i) => this.load.image(`ov:${id}:${i}`, src));
    }
  }

  create() {
    const N = this.model.size;
    this.N = N;
    this.rot = 0;
    this.inset = { right: 0, bottom: 0 };
    this.selected = null;
    this.hovered = null;

    // background stars, fixed to the screen with a hint of parallax
    const st = ensureTexture(this, "stars", () => starfield());
    this.stars = this.add.tileSprite(0, 0, this.scale.width, this.scale.height, st.key).setOrigin(0).setScrollFactor(0).setDepth(-2000);

    this.groundCanvas = null;
    this.buildings = this.model.buildings.map((b) => new BuildingEntity(this, b));
    this.byId = new Map(this.buildings.map((b) => [b.id, b]));
    this.props = new PropLayer(this, this.model);
    this.vehicles = new Vehicles(this);
    this.ships = new Ships(this, this.model);
    this.wonders = new Wonders(this, this.model);
    this.train = new Train(this, this.model);
    this.weather = new Weather(this, this.model);
    this.ring = this.add.image(0, 0, "__WHITE").setDepth(-800).setVisible(false);

    this.camCtl = new CameraController(this, {
      onTap: (sx, sy) => this.tap(sx, sy),
      onHover: (sx, sy) => this.hover(sx, sy),
      onLeave: () => this.setHover(null),
    });
    this.camCtl.setBounds({ minX: -N * 32 + 120, maxX: N * 32 - 120, minY: -40, maxY: N * 32 - 60 });

    this.strange = new Strange(this);
    this.applyRotation(0);
    this.sky = new Sky(this);
    this.observatory = new Observatory(this);
    this.resetCamera(true);

    this.scale.on("resize", (size) => {
      this.stars.setSize(size.width, size.height);
      this.camCtl.apply();
    });

    this.onReady(this.api());
  }

  // ── orientation ────────────────────────────────────────────────
  applyRotation(r) {
    const N = this.N;
    this.rot = r;
    if (this.lotGfx) this.lotGfx.clear();
    this.lotShown = null;
    const g = paintGround(this.model, r, this.groundCanvas);
    // the ground is one big canvas, shown as two halves so no texture passes 4096 px
    if (!this.groundCanvas) {
      this.groundCanvas = g.canvas;
      const half = Math.ceil(g.canvas.width / 2);
      this.groundParts = [0, 1].map((i) => {
        const part = document.createElement("canvas");
        part.width = i ? g.canvas.width - half : half;
        part.height = g.canvas.height;
        const tex = this.textures.addCanvas(`ground:${i}`, part);
        const img = this.add.image(g.offsetX + i * half, g.offsetY, `ground:${i}`).setOrigin(0).setDepth(-1000);
        return { part, tex, img, x: i * half };
      });
    }
    for (const gp of this.groundParts) {
      const ctx = gp.part.getContext("2d");
      ctx.clearRect(0, 0, gp.part.width, gp.part.height);
      ctx.drawImage(this.groundCanvas, -gp.x, 0);
      gp.tex.refresh();
    }

    const statics = [];
    for (const b of this.buildings) statics.push(b.place(r, N));
    statics.push(...this.props.place(r, N));
    this.strange.place(r, N);
    this.depthIndex = sortStatics(statics);
    for (const s of statics) {
      if (s.entity instanceof BuildingEntity) s.entity.setDepth(s.rank);
      else this.props.setDepth(s.entity, s.rank);
    }
    this.smokeSources = [];
    for (const b of this.buildings) for (const s of b.smoke) this.smokeSources.push({ ...s, depth: b.sprite.depth });
    for (const b of this.buildings) for (const l of b.lights) if (l.blink) this.blink(l);

    this.vehicles.update(0, r, N, this.depthIndex);
    this.ships.update(0, r, N, this.depthIndex);
    this.train.update(0, r, N, this.depthIndex);
    if (this.selected) this.showSelection(this.selected);
    this.sky?.apply(); // rotation remakes the lights
    bus.emit("city:rotate", { rot: r });
  }

  blink(img) {
    this.tweens.killTweensOf(img);
    if (!CONFIG.ambientMotion) {
      img.setAlpha(0.85);
      return;
    }
    img.setAlpha(1);
    this.tweens.add({ targets: img, alpha: 0.15, duration: 600, yoyo: true, repeat: -1, hold: 300, delay: Math.random() * 1500 });
  }

  rotate(dir) {
    const N = this.N;
    // keep the same spot of the city in the middle of the screen
    const g = unproject(this.camCtl.cx, this.camCtl.cy);
    const world = unrotatePoint(g.x, g.y, this.rot, N);
    const next = (this.rot + dir + 4) % 4;
    const swap = () => {
      this.applyRotation(next);
      const rp = rotatePoint(world.x, world.y, next, N);
      const s = project(rp.x, rp.y);
      this.camCtl.cx = s.x;
      this.camCtl.cy = s.y;
      this.camCtl.vel = { x: 0, y: 0 };
      this.camCtl.apply();
    };
    if (CONFIG.reducedMotion) return swap();
    const cam = this.cameras.main;
    cam.fadeOut(90, 11, 20, 36);
    cam.once("camerafadeoutcomplete", () => {
      swap();
      cam.fadeIn(140, 11, 20, 36);
    });
  }

  // ── picking ────────────────────────────────────────────────────
  pick(sx, sy) {
    const w = this.camCtl.screenToWorld(sx, sy);
    const wonder = this.wonders.pick(w.x, w.y);
    if (wonder) return { type: "prop", kind: wonder };
    const sky = this.weather.pick(w.x, w.y);
    const interactive = this.props.items.filter((i) => i.data.interactive && i.meta);
    for (const it of interactive) {
      const m = it.meta;
      const x0 = it.screen.x - m.ax;
      const y0 = it.screen.y - m.ay;
      if (w.x >= x0 - 2 && w.x <= x0 + m.width + 2 && w.y >= y0 - 2 && w.y <= y0 + m.height + 2) {
        // only if no building is drawn over it at that pixel
        const cover = this.buildings.find((b) => b.sprite.depth > it.sprite.depth && b.contains(w.x, w.y));
        if (!cover) return { type: "prop", kind: it.data.interactive, item: it };
      }
    }
    const hits = this.buildings.filter((b) => b.contains(w.x, w.y)).sort((a, b) => b.sprite.depth - a.sprite.depth);
    if (hits.length) return { type: "building", entity: hits[0] };
    const strange = this.strange.pick(w.x, w.y);
    if (strange) return { type: "prop", kind: strange };
    if (sky) return { type: "prop", kind: sky };
    // a vacant plot under the pointer?
    const rg = unproject(w.x, w.y);
    const g = unrotatePoint(rg.x, rg.y, this.rot, this.N);
    const lot = this.model.freeLots.find((l) => g.x >= l.x && g.x < l.x + l.w && g.y >= l.y && g.y < l.y + l.d);
    return lot ? { type: "lot", lot } : null;
  }

  hover(sx, sy) {
    this.pointer = this.camCtl.screenToWorld(sx, sy); // the statue watches this
    const hit = this.pick(sx, sy);
    this.setHover(hit, sx, sy);
  }

  setHover(hit, sx, sy) {
    const ent = hit && hit.type === "building" ? hit.entity : null;
    if (this.hovered && this.hovered !== ent && this.hovered !== this.selected) this.hovered.outline.setVisible(false);
    this.hovered = ent;
    if (ent && ent !== this.selected) ent.outline.setVisible(true).setAlpha(0.55);
    this.game.canvas.style.cursor = hit ? "pointer" : "";
    this.outlineLot(hit && hit.type === "lot" ? hit.lot : null);
    bus.emit("city:hover", hit ? { building: ent ? ent.data : null, prop: hit.kind || null, lot: hit.lot || null, sx, sy } : null);
  }

  /** Dashed survey line around a vacant plot while it's hovered. */
  outlineLot(lot) {
    if (lot === this.lotShown) return;
    this.lotShown = lot;
    if (!this.lotGfx) this.lotGfx = this.add.graphics().setDepth(-899);
    const gfx = this.lotGfx.clear();
    if (!lot) return;
    const corners = [
      [lot.x, lot.y],
      [lot.x + lot.w, lot.y],
      [lot.x + lot.w, lot.y + lot.d],
      [lot.x, lot.y + lot.d],
    ].map(([x, y]) => {
      const r = rotatePoint(x, y, this.rot, this.N);
      return project(r.x, r.y);
    });
    gfx.fillStyle(0xff873e, 0.12).fillPoints(corners, true);
    for (let i = 0; i < 4; i++) {
      const a = corners[i];
      const b = corners[(i + 1) % 4];
      const len = Math.hypot(b.x - a.x, b.y - a.y);
      for (let t = 0; t < len; t += 8) {
        const u = t / len;
        const v = Math.min(1, (t + 4) / len);
        gfx.lineStyle(2, 0xff873e, 0.9).lineBetween(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u, a.x + (b.x - a.x) * v, a.y + (b.y - a.y) * v);
      }
    }
  }

  tap(sx, sy) {
    const hit = this.pick(sx, sy);
    if (!hit) {
      bus.emit("city:tap-empty");
      return;
    }
    if (hit.type === "lot") {
      bus.emit("city:lot", { lot: hit.lot });
      return;
    }
    if (hit.type === "prop") {
      if (hit.kind === "fountain") this.props.splash();
      if (hit.kind === "wheel" || hit.kind === "carousel") this.props.spin();
      if (hit.kind === "wheel") this.wonders.fireworks(null, null, this.rot, this.N);
      if (hit.kind === "ufo") this.wonders.startle();
      if (hit.kind === "bottle") this.wonders.openBottle();
      if (hit.kind === "glitch") this.strange.glitch.reveal();
      if (hit.kind === "leviathan") this.strange.leviathan.look();
      if (hit.kind === "statue") this.props.stare = 2.5;
      bus.emit("city:easter", { kind: hit.kind, sx, sy });
      return;
    }
    this.select(hit.entity.id);
  }

  // ── selection ──────────────────────────────────────────────────
  select(id, opts = {}) {
    const ent = this.byId.get(id);
    if (!ent) return;
    if (this.selected && this.selected !== ent) this.selected.outline.setVisible(false);
    this.selected = ent;
    this.showSelection(ent);
    if (opts.focus !== false) this.focusEntity(ent);
    bus.emit("city:select", { id, building: ent.data });
  }

  showSelection(ent) {
    ent.outline.setVisible(true).setAlpha(1);
    this.tweens.killTweensOf(ent.outline);
    if (CONFIG.ambientMotion) this.tweens.add({ targets: ent.outline, alpha: 0.45, duration: 700, yoyo: true, repeat: -1 });
    const r = ensureTexture(this, `ring:${ent.rect.w}x${ent.rect.d}`, () => selectionRing(ent.rect.w, ent.rect.d));
    const p = project(ent.rect.x, ent.rect.y);
    this.ring.setTexture(r.key).setOrigin(r.ax / r.width, r.ay / r.height).setPosition(p.x, p.y).setVisible(true);
  }

  deselect() {
    if (!this.selected) return;
    this.tweens.killTweensOf(this.selected.outline);
    this.selected.outline.setVisible(false);
    this.selected = null;
    this.ring.setVisible(false);
  }

  focusEntity(ent, zoom) {
    const z = zoom || Math.max(this.camCtl.zoom, CONFIG.FOCUS_ZOOM);
    const tall = ent.artMeta.topZ > 110;
    const z2 = tall ? Math.min(z, 1) : z;
    this.camCtl.flyTo(ent.center.x + this.inset.right / 2 / z2, ent.center.y + this.inset.bottom / 2 / z2, z2);
  }

  gridToWorld(gx, gy, gz = 0) {
    const rp = rotatePoint(gx, gy, this.rot, this.N);
    return project(rp.x, rp.y, gz);
  }

  focusGrid(gx, gy, zoom) {
    const w = this.gridToWorld(gx, gy);
    const z = zoom || this.camCtl.zoom;
    this.camCtl.flyTo(w.x + this.inset.right / 2 / z, w.y + this.inset.bottom / 2 / z, z);
  }

  resetCamera(instant) {
    const doReset = () => {
      const hq = this.model.districtCenter.hq;
      const z = this.scale.width < 700 ? 0.75 : CONFIG.DEFAULT_ZOOM;
      const w = this.gridToWorld(hq.x, hq.y - 2);
      if (instant) {
        this.camCtl.cx = w.x;
        this.camCtl.cy = w.y;
        this.camCtl.zoom = z;
        this.camCtl.apply();
      } else this.camCtl.flyTo(w.x, w.y, z);
    };
    if (this.rot !== 0 && !instant) {
      this.applyRotation(0);
      const c = this.gridToWorld(this.N / 2, this.N / 2);
      this.camCtl.cx = c.x;
      this.camCtl.cy = c.y;
      this.camCtl.apply();
    }
    doReset();
  }

  // ── frame ──────────────────────────────────────────────────────
  update(_t, deltaMs) {
    const dt = Math.min(0.05, deltaMs / 1000);
    if (this.drift && CONFIG.ambientMotion && !this.camCtl.drag && !this.camCtl.anim) {
      this.driftT = (this.driftT || 0) + dt;
      this.camCtl.cx += Math.cos(this.driftT * 0.12) * 6 * dt;
      this.camCtl.cy += Math.sin(this.driftT * 0.12) * 3 * dt;
      this.camCtl.apply();
    }
    this.camCtl.update(dt);
    this.vehicles.update(dt, this.rot, this.N, this.depthIndex);
    this.ships.update(dt, this.rot, this.N, this.depthIndex);
    this.wonders.update(dt, this.rot, this.N, this.depthIndex);
    this.train.update(dt, this.rot, this.N, this.depthIndex);
    this.weather.update(dt, this.rot, this.N, this.depthIndex);
    this.sky.update(dt);
    this.observatory.update(dt);
    this.strange.update(dt);
    this.props.update(dt, this.rot, this.N, this.depthIndex, this.smokeSources);
    const cam = this.cameras.main;
    this.stars.tilePositionX = cam.scrollX * 0.05;
    this.stars.tilePositionY = cam.scrollY * 0.05;
    if (this.camCtl.dirty) {
      this.camCtl.dirty = false;
      bus.emit("camera:change", this.viewInfo());
    }
  }

  viewInfo() {
    const c = this.camCtl;
    // the visible centre: the part of the screen not covered by the panel
    const g = unproject(c.cx - this.inset.right / 2 / c.zoom, c.cy - this.inset.bottom / 2 / c.zoom);
    const world = unrotatePoint(g.x, g.y, this.rot, this.N);
    return { rot: this.rot, zoom: c.zoom, cx: c.cx, cy: c.cy, width: c.width, height: c.height, grid: world };
  }

  api() {
    const scene = this;
    return {
      model: this.model,
      /** Fireworks over a grid point; over the pier when no point is given. */
      fireworks: (gx, gy, bursts) => scene.wonders.fireworks(gx, gy, scene.rot, scene.N, bursts),
      select: (id, opts) => scene.select(id, opts),
      /** Preview an hour of the day (0–24), or null to follow the visitor's clock. */
      setHour: (h) => scene.sky.set(h),
      /** Start a monsoon shower now. */
      rain: (seconds) => scene.weather.start(seconds),
      /** Send the leviathan round the island now (it only shows at night). */
      leviathan: () => scene.strange.leviathan.start(),
      /** Show the aurora whatever the month (it still only shows at night). */
      aurora: (on = true) => (scene.strange.aurora.forced = on),
      /** Show the city's wireframe, as the glitch tile does. */
      wireframe: () => scene.strange.glitch.reveal(),
      /** The lighthouse's Morse message was answered: it flashes, with fireworks over it. */
      answerLighthouse: () => {
        scene.props.celebrate();
        const lh = scene.model.props.find((p) => p.type === "lighthouse");
        if (lh) scene.wonders.fireworks(lh.x, lh.y, scene.rot, scene.N, 5);
      },
      deselect: () => scene.deselect(),
      focusBuilding: (id) => {
        const e = scene.byId.get(id);
        if (e) scene.focusEntity(e);
      },
      focusDistrict: (id) => {
        const c = scene.model.districtCenter[id];
        if (c) scene.focusGrid(c.x, c.y, scene.scale.width < 700 ? 0.75 : 1);
      },
      focusGrid: (x, y, z) => scene.focusGrid(x, y, z),
      rotate: (dir) => scene.rotate(dir),
      resetCamera: () => scene.resetCamera(false),
      zoomIn: () => scene.camCtl.stepZoom(1),
      zoomOut: () => scene.camCtl.stepZoom(-1),
      setKeyPan: (x, y) => {
        scene.camCtl.keys = { x, y };
      },
      setInset: (inset) => {
        scene.inset = { ...scene.inset, ...inset };
      },
      setDrift: (on) => {
        scene.drift = on;
      },
      setAmbient: (on) => {
        CONFIG.ambientMotion = on;
        scene.applyRotation(scene.rot);
      },
      view: () => scene.viewInfo(),
      gridToScreen: (gx, gy, gz = 0) => {
        const w = scene.gridToWorld(gx, gy, gz);
        return scene.camCtl.worldToScreen(w.x, w.y);
      },
      screenToGrid: (sx, sy) => {
        const w = scene.camCtl.screenToWorld(sx, sy);
        const g = unproject(w.x, w.y);
        return unrotatePoint(g.x, g.y, scene.rot, scene.N);
      },
      buildingScreenPos: (id) => {
        const e = scene.byId.get(id);
        return e ? scene.camCtl.worldToScreen(e.top.x, e.top.y) : null;
      },
      canvas: scene.game.canvas,
      game: scene.game,
    };
  }
}
