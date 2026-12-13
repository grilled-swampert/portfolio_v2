// The heads-up display: identity (top left), city stats (top right), navigation (bottom
// left), camera controls and minimap (bottom right).
import { bus } from "../events.js";
import { $, html, raw, setHTML } from "./dom.js";
import { icon, LOGO } from "./icons.js";
import { Minimap } from "./minimap.js";

export class Hud {
  constructor({ model, onPickMinimap }) {
    this.el = $("#hud");
    this.model = model;
    const total = model.buildings.length;
    const count = (s) => model.buildings.filter((b) => b.state === s).length;
    const building = count("construction");
    const planned = count("planned");
    const btn = (action, ic, label, key) =>
      html`<button class="hud-btn" data-action="${action}" aria-label="${label}${key ? ` (${key})` : ""}" title="${label}${key ? ` · ${key}` : ""}">${raw(icon(ic))}<span>${label}</span></button>`;
    const tool = (action, ic, label, key) =>
      html`<button class="icon-btn" data-action="${action}" aria-label="${label}${key ? ` (${key})` : ""}" title="${label}${key ? ` · ${key}` : ""}">${raw(icon(ic))}</button>`;

    setHTML(
      this.el,
      html`
        <div class="hud__tl">
          <button class="brand" data-action="reset" aria-label="crisplettuce: reset camera">${raw(LOGO)}</button>
          <div>
            <div class="brand__name pixel-label">crisplettuce</div>
            <div class="hud__where" aria-live="polite"><i></i><span>Central Headquarters</span></div>
          </div>
        </div>

        <div class="hud__tr" aria-label="City statistics">
          <div class="stat"><span class="stat__k">Status</span><span class="stat__v stat__v--live">${building + planned ? "Growing" : "Stable"}</span></div>
          <div class="stat"><span class="stat__k">Districts</span><span class="stat__v">${model.districts.filter((d) => !d.isCommons).length}</span></div>
          <div class="stat"><span class="stat__k">Projects</span><span class="stat__v">${model.projects.length}</span></div>
          <div class="stat stat--wide"><span class="stat__k">Built</span>
            <span class="meter" role="img" aria-label="${total - building - planned} of ${total} buildings complete">
              ${model.buildings.map((b) => html`<i class="m-${b.state}"></i>`)}
            </span>
          </div>
          <button class="icon-btn hud__palette" data-action="palette" aria-label="Search (Ctrl+K)" title="Search · Ctrl+K">${raw(icon("search"))}<kbd>Ctrl K</kbd></button>
        </div>

        <nav class="hud__bl" aria-label="City navigation">
          ${btn("map", "map", "Map", "M")} ${btn("projects", "folder", "Projects", "P")} ${btn("profile", "user", "Profile")}
          ${btn("resume", "file", "Resume")} ${btn("directory", "grid", "Directory", "/")} ${btn("classic", "text", "Text view")}
        </nav>

        <div class="hud__br">
          <div class="minimap"><canvas aria-label="Minimap. Click a district to travel there."></canvas></div>
          <div class="toolbar" role="toolbar" aria-label="Camera">
            ${tool("zoom-out", "minus", "Zoom out", "−")} ${tool("zoom-in", "plus", "Zoom in", "+")}
            ${tool("rotate-left", "rotateLeft", "Rotate left", "Q")} ${tool("rotate-right", "rotateRight", "Rotate right", "E")}
            ${tool("reset", "reset", "Reset camera", "R")} ${tool("fullscreen", "fullscreen", "Fullscreen")}
            ${tool("help", "help", "Shortcuts", "?")}
          </div>
        </div>`
    );

    this.minimap = new Minimap($(".minimap canvas", this.el), model, { scale: 3, onPick: onPickMinimap });
    this.where = $(".hud__where", this.el);
    this.lastWhere = null;
    bus.on("camera:change", (v) => this.updateWhere(v));
  }

  updateWhere(v) {
    const { model } = this;
    const g = v.grid;
    const N = model.size;
    let label;
    let color = "#5d7189";
    const d = model.districtAt(g.x, g.y);
    if (d) {
      label = d.name;
      color = d.color;
    } else {
      const c = model.at(Math.floor(g.x), Math.floor(g.y));
      if (!c || g.x < 0 || g.y < 0 || g.x >= N || g.y >= N) label = "Beyond the city limits";
      else if (c.type === "quay" || c.type === "dock" || (model.port && g.x > model.port.x0 && g.y >= model.port.y0 - 1 && g.y <= model.port.y1 + 1)) label = "The Harbour";
      else if (c.type === "boardwalk") label = "The Pier";
      else if (c.type === "promenade") label = "The Seafront";
      else if (c.type === "sea") label = "Open Sea";
      else if (c.type === "water") label = "Coastal Waters";
      else if (c.type === "sand") label = "The Shore";
      else if (c.type === "road") label = "Transit Network";
      else label = "Outskirts";
    }
    if (label === this.lastWhere) return;
    this.lastWhere = label;
    $("span", this.where).textContent = label;
    $("i", this.where).style.background = color;
  }

  show() {
    this.el.hidden = false;
    requestAnimationFrame(() => this.el.classList.add("is-in"));
  }
}
