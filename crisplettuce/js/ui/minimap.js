// Minimap: the whole city at 1/16 scale, rotated with the camera, with the current view
// drawn on top. Click a district to fly there. Also used, larger, by the City Map modal.
import { bus } from "../events.js";
import { mix } from "../game/art/pixel.js";
import { project, rotateRect, unproject, unrotatePoint } from "../game/systems/iso.js";

const TILE = {
  grass: "#163a31",
  road: "#0d1520",
  sidewalk: "#24364b",
  plaza: "#29405a",
  foundation: "#29405a",
  water: "#0c2a48",
  sea: "#0a2138",
  sand: "#3b3a3a",
  quay: "#2c3644",
  dock: "#4a3a2c",
  boardwalk: "#5a4634",
  promenade: "#3e4757",
  path: "#34383f",
  lot: "#2a2429",
};

export class Minimap {
  constructor(canvas, model, { scale = 4, onPick } = {}) {
    this.canvas = canvas;
    this.model = model;
    this.k = scale; // pixels per half-tile width
    this.onPick = onPick;
    this.rot = 0;
    this.view = null;
    this.highlight = null;
    const N = model.size;
    canvas.width = N * 2 * scale;
    canvas.height = N * scale + 2;
    this.ctx = canvas.getContext("2d");
    this.base = document.createElement("canvas");
    this.base.width = canvas.width;
    this.base.height = canvas.height;
    canvas.addEventListener("click", (e) => this.click(e));
    canvas.addEventListener("pointermove", (e) => this.hover(e));
    canvas.addEventListener("pointerleave", () => {
      this.highlight = null;
      this.draw();
    });
    this.paintBase();
    bus.on("city:rotate", ({ rot }) => {
      this.rot = rot;
      this.paintBase();
      this.draw();
    });
    bus.on("camera:change", (v) => {
      this.view = v;
      this.draw();
    });
  }

  // world (projected iso px) -> minimap px
  toMap(x, y) {
    const s = this.k / 32;
    return { x: x * s + this.model.size * this.k, y: y * s };
  }
  fromMap(mx, my) {
    const s = this.k / 32;
    return { x: (mx - this.model.size * this.k) / s, y: my / s };
  }

  diamond(ctx, gx, gy, w, d, color) {
    const r = rotateRect(gx, gy, w, d, this.rot, this.model.size);
    const pts = [project(r.x, r.y), project(r.x + r.w, r.y), project(r.x + r.w, r.y + r.d), project(r.x, r.y + r.d)].map((p) => this.toMap(p.x, p.y));
    ctx.fillStyle = color;
    ctx.beginPath();
    pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
    ctx.closePath();
    ctx.fill();
  }

  paintBase() {
    const ctx = this.base.getContext("2d");
    const { model } = this;
    const N = model.size;
    ctx.clearRect(0, 0, this.base.width, this.base.height);
    for (let y = 0; y < N; y++) {
      for (let x = 0; x < N; x++) {
        const c = model.cells[y * N + x];
        let col = TILE[c.type] || TILE.grass;
        if (c.district && c.type !== "road") col = mix(col, model.districtById[c.district].color, c.type === "sidewalk" ? 0.12 : 0.2);
        this.diamond(ctx, x, y, 1, 1, col);
      }
    }
    for (const b of model.buildings) {
      const col = model.districtById[b.district].color;
      this.diamond(ctx, b.x, b.y, b.w, b.d, b.state === "planned" ? mix(col, "#0b1424", 0.6) : b.state === "archived" ? mix(col, "#555", 0.6) : col);
    }
  }

  draw() {
    const { ctx, canvas } = this;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(this.base, 0, 0);
    if (this.highlight) {
      for (const b of this.highlight.blocks) this.diamond(ctx, b.x, b.y, 12, 12, "rgba(255,184,107,0.22)");
    }
    const v = this.view;
    if (v) {
      const hw = v.width / 2 / v.zoom;
      const hh = v.height / 2 / v.zoom;
      const a = this.toMap(v.cx - hw, v.cy - hh);
      const b = this.toMap(v.cx + hw, v.cy + hh);
      ctx.strokeStyle = "#FF873E";
      ctx.lineWidth = 1;
      ctx.strokeRect(Math.round(a.x) + 0.5, Math.round(a.y) + 0.5, Math.round(b.x - a.x), Math.round(b.y - a.y));
    }
  }

  gridAt(e) {
    const r = this.canvas.getBoundingClientRect();
    const mx = ((e.clientX - r.left) / r.width) * this.canvas.width;
    const my = ((e.clientY - r.top) / r.height) * this.canvas.height;
    const w = this.fromMap(mx, my);
    const g = unproject(w.x, w.y);
    return unrotatePoint(g.x, g.y, this.rot, this.model.size);
  }

  hover(e) {
    const g = this.gridAt(e);
    const d = this.model.districtAt(g.x, g.y);
    const next = d ? this.model.districtCenter[d.id] : null;
    this.canvas.style.cursor = "pointer";
    this.canvas.title = d ? d.name : "";
    if (next !== this.highlight) {
      this.highlight = next;
      this.draw();
    }
  }

  click(e) {
    const g = this.gridAt(e);
    const d = this.model.districtAt(g.x, g.y);
    if (this.onPick) this.onPick(d ? { district: d.id } : { grid: g });
  }
}
