// Camera: drag to pan, wheel / pinch to zoom, smooth fly-to, keyboard pan, inertia,
// world bounds. Zoom rests on discrete levels so pixels stay square.
import { CONFIG } from "../../config.js";

const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clampZ = (z) => Math.max(CONFIG.ZOOM_MIN, Math.min(CONFIG.ZOOM_MAX, z));

export class CameraController {
  constructor(scene, handlers) {
    this.scene = scene;
    this.cam = scene.cameras.main;
    this.handlers = handlers; // { onTap(sx, sy, pointerType), onHover(sx, sy), onLeave(), onChange() }
    this.cx = 0;
    this.cy = 0;
    this.zoom = CONFIG.DEFAULT_ZOOM;
    this.anim = null;
    this.vel = { x: 0, y: 0 };
    this.keys = { x: 0, y: 0 };
    this.pointers = new Map();
    this.drag = null;
    this.pinch = null;
    this.wheelAcc = 0;
    this.bounds = { minX: -1000, maxX: 1000, minY: -100, maxY: 1000 };
    this.dirty = true;
    this.bind(scene.game.canvas);
  }

  get width() {
    return this.cam.width;
  }
  get height() {
    return this.cam.height;
  }

  screenToWorld(sx, sy, z = this.zoom, cx = this.cx, cy = this.cy) {
    return { x: cx + (sx - this.width / 2) / z, y: cy + (sy - this.height / 2) / z };
  }

  worldToScreen(x, y) {
    return { x: (x - this.cx) * this.zoom + this.width / 2, y: (y - this.cy) * this.zoom + this.height / 2 };
  }

  setBounds(b) {
    this.bounds = b;
  }

  clamp() {
    const b = this.bounds;
    this.cx = Math.max(b.minX, Math.min(b.maxX, this.cx));
    this.cy = Math.max(b.minY, Math.min(b.maxY, this.cy));
  }

  apply() {
    this.clamp();
    this.cam.setZoom(this.zoom);
    this.cam.centerOn(this.cx, this.cy);
    this.dirty = true;
  }

  cancel() {
    this.anim = null;
  }

  // ── programmatic moves ─────────────────────────────────────────
  flyTo(x, y, zoom = this.zoom, ms = CONFIG.CAMERA_TWEEN_MS) {
    zoom = clampZ(zoom);
    if (!ms) {
      this.cx = x;
      this.cy = y;
      this.zoom = zoom;
      this.anim = null;
      this.apply();
      return;
    }
    this.vel = { x: 0, y: 0 };
    this.anim = { type: "fly", t: 0, ms, from: { x: this.cx, y: this.cy, z: this.zoom }, to: { x, y, z: zoom } };
  }

  zoomAt(z, sx = this.width / 2, sy = this.height / 2, ms = CONFIG.ZOOM_TWEEN_MS) {
    z = clampZ(z);
    const w = this.screenToWorld(sx, sy);
    if (!ms) {
      this.zoom = z;
      this.cx = w.x - (sx - this.width / 2) / z;
      this.cy = w.y - (sy - this.height / 2) / z;
      this.anim = null;
      this.apply();
      return;
    }
    this.anim = { type: "zoom", t: 0, ms, z0: this.zoom, z1: z, wx: w.x, wy: w.y, sx, sy };
  }

  stepZoom(dir, sx, sy) {
    const L = CONFIG.ZOOM_LEVELS;
    const cur = this.anim && this.anim.type === "zoom" ? this.anim.z1 : this.zoom;
    let next;
    if (dir > 0) next = L.find((l) => l > cur + 0.01) ?? L[L.length - 1];
    else next = [...L].reverse().find((l) => l < cur - 0.01) ?? L[0];
    this.zoomAt(next, sx, sy);
  }

  snapZoom(sx, sy) {
    const L = CONFIG.ZOOM_LEVELS;
    const near = L.reduce((a, b) => (Math.abs(b - this.zoom) < Math.abs(a - this.zoom) ? b : a));
    if (Math.abs(near - this.zoom) > 0.001) this.zoomAt(near, sx, sy);
  }

  // ── input ──────────────────────────────────────────────────────
  bind(el) {
    el.style.touchAction = "none";
    el.addEventListener("pointerdown", (e) => this.down(e));
    el.addEventListener("pointermove", (e) => this.move(e));
    el.addEventListener("pointerup", (e) => this.up(e));
    el.addEventListener("pointercancel", (e) => this.up(e, true));
    el.addEventListener("pointerleave", () => this.handlers.onLeave && this.handlers.onLeave());
    el.addEventListener("wheel", (e) => this.wheel(e), { passive: false });
    el.addEventListener("contextmenu", (e) => e.preventDefault());
  }

  local(e) {
    const r = this.scene.game.canvas.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * this.width, y: ((e.clientY - r.top) / r.height) * this.height };
  }

  down(e) {
    const p = this.local(e);
    try {
      this.scene.game.canvas.setPointerCapture(e.pointerId);
    } catch {
      /* pointer already gone */
    }
    this.pointers.set(e.pointerId, p);
    this.cancel();
    this.vel = { x: 0, y: 0 };
    if (this.pointers.size === 1) {
      this.drag = { sx: p.x, sy: p.y, cx: this.cx, cy: this.cy, moved: false, lastX: p.x, lastY: p.y, lastT: performance.now(), type: e.pointerType };
    } else if (this.pointers.size === 2) {
      this.drag = null;
      this.startPinch();
    }
  }

  startPinch() {
    const [a, b] = [...this.pointers.values()];
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    this.pinch = { dist: Math.hypot(a.x - b.x, a.y - b.y) || 1, zoom: this.zoom, world: this.screenToWorld(mid.x, mid.y), mid };
  }

  move(e) {
    const p = this.local(e);
    if (this.pointers.has(e.pointerId)) this.pointers.set(e.pointerId, p);
    if (this.pinch && this.pointers.size >= 2) {
      const [a, b] = [...this.pointers.values()];
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      const z = clampZ((this.pinch.zoom * Math.hypot(a.x - b.x, a.y - b.y)) / this.pinch.dist);
      this.zoom = z;
      this.cx = this.pinch.world.x - (mid.x - this.width / 2) / z;
      this.cy = this.pinch.world.y - (mid.y - this.height / 2) / z;
      this.pinch.mid = mid;
      this.apply();
      return;
    }
    if (this.drag) {
      const dx = p.x - this.drag.sx;
      const dy = p.y - this.drag.sy;
      if (!this.drag.moved && Math.hypot(dx, dy) > (this.drag.type === "touch" ? 8 : 4)) {
        this.drag.moved = true;
        this.scene.game.canvas.classList.add("is-dragging");
        this.handlers.onLeave && this.handlers.onLeave();
      }
      if (this.drag.moved) {
        this.cx = this.drag.cx - dx / this.zoom;
        this.cy = this.drag.cy - dy / this.zoom;
        const now = performance.now();
        const dt = Math.max(16, now - this.drag.lastT) / 1000;
        this.vel = { x: (-(p.x - this.drag.lastX) / this.zoom / dt) * 0.6 + this.vel.x * 0.4, y: (-(p.y - this.drag.lastY) / this.zoom / dt) * 0.6 + this.vel.y * 0.4 };
        // cap fling speed at ~1.5 screens per second
        const vmax = (1.5 * Math.max(this.width, this.height)) / this.zoom;
        const sp = Math.hypot(this.vel.x, this.vel.y);
        if (sp > vmax) {
          this.vel.x *= vmax / sp;
          this.vel.y *= vmax / sp;
        }
        this.drag.lastX = p.x;
        this.drag.lastY = p.y;
        this.drag.lastT = now;
        this.apply();
      }
      return;
    }
    if (e.pointerType === "mouse" && this.handlers.onHover) this.handlers.onHover(p.x, p.y);
  }

  up(e, cancelled) {
    const p = this.local(e);
    this.pointers.delete(e.pointerId);
    this.scene.game.canvas.classList.remove("is-dragging");
    if (this.pinch) {
      if (this.pointers.size < 2) {
        const mid = this.pinch.mid;
        this.pinch = null;
        this.snapZoom(mid.x, mid.y);
        if (this.pointers.size === 1) {
          const [rest] = [...this.pointers.values()];
          this.drag = { sx: rest.x, sy: rest.y, cx: this.cx, cy: this.cy, moved: true, lastX: rest.x, lastY: rest.y, lastT: performance.now(), type: "touch" };
        }
      }
      return;
    }
    if (!this.drag) return;
    const d = this.drag;
    this.drag = null;
    if (cancelled) return;
    if (!d.moved) {
      this.vel = { x: 0, y: 0 };
      this.handlers.onTap && this.handlers.onTap(p.x, p.y, e.pointerType);
    } else if (CONFIG.reducedMotion || performance.now() - d.lastT > 80) {
      this.vel = { x: 0, y: 0 };
    }
  }

  wheel(e) {
    e.preventDefault();
    const p = this.local(e);
    const delta = e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY;
    this.wheelAcc += delta;
    const threshold = e.ctrlKey ? 20 : 40; // trackpad pinch sends ctrl+wheel with small deltas
    if (Math.abs(this.wheelAcc) >= threshold) {
      this.stepZoom(this.wheelAcc < 0 ? 1 : -1, p.x, p.y);
      this.wheelAcc = 0;
    }
  }

  // ── per frame ──────────────────────────────────────────────────
  update(dt) {
    let changed = false;
    if (this.anim) {
      const a = this.anim;
      a.t = Math.min(1, a.t + (dt * 1000) / a.ms);
      const k = ease(a.t);
      if (a.type === "fly") {
        this.cx = a.from.x + (a.to.x - a.from.x) * k;
        this.cy = a.from.y + (a.to.y - a.from.y) * k;
        this.zoom = a.from.z + (a.to.z - a.from.z) * k;
      } else {
        this.zoom = a.z0 + (a.z1 - a.z0) * k;
        this.cx = a.wx - (a.sx - this.width / 2) / this.zoom;
        this.cy = a.wy - (a.sy - this.height / 2) / this.zoom;
      }
      if (a.t >= 1) this.anim = null;
      changed = true;
    }
    if (this.keys.x || this.keys.y) {
      const speed = 620 / this.zoom;
      this.cx += this.keys.x * speed * dt;
      this.cy += this.keys.y * speed * dt;
      this.cancel();
      changed = true;
    } else if (!this.drag && !this.pinch && (Math.abs(this.vel.x) > 2 || Math.abs(this.vel.y) > 2)) {
      this.cx += this.vel.x * dt;
      this.cy += this.vel.y * dt;
      const f = Math.exp(-dt * 6);
      this.vel.x *= f;
      this.vel.y *= f;
      changed = true;
    }
    if (changed) this.apply();
  }
}
