// Modals (city map, building directory, projects directory, shortcuts) and keyboard control.
import { STATE_LABEL, STATUS_TO_STATE } from "../game/systems/evolution.js";
import { $, $$, html, raw, setHTML, trapFocus } from "./dom.js";
import { icon } from "./icons.js";
import { Minimap } from "./minimap.js";
import { statusBadge } from "./panels.js";

export class Modal {
  constructor(id, title, wide = false) {
    this.el = document.createElement("div");
    this.el.className = "modal-backdrop";
    this.el.hidden = true;
    this.el.innerHTML = `<div class="modal ${wide ? "modal--wide" : ""}" role="dialog" aria-modal="true" aria-labelledby="${id}-title">
        <header class="modal__header"><h2 id="${id}-title" class="pixel-label">${title}</h2>
        <button class="icon-btn" data-close aria-label="Close (Esc)">${icon("close")}</button></header>
        <div class="modal__body"></div></div>`;
    $("#modal-root").appendChild(this.el);
    this.body = $(".modal__body", this.el);
    this.el.addEventListener("click", (e) => {
      if (e.target === this.el || e.target.closest("[data-close]")) this.close();
    });
    this.el.addEventListener("keydown", (e) => trapFocus(this.el, e));
  }
  isOpen() {
    return !this.el.hidden;
  }
  open() {
    Modal.closeAll(this);
    this.returnFocus = document.activeElement;
    this.el.hidden = false;
    const first = $("input", this.el) || $("[data-close]", this.el);
    first.focus();
    Modal.current = this;
  }
  close() {
    if (this.el.hidden) return;
    this.el.hidden = true;
    if (Modal.current === this) Modal.current = null;
    if (this.returnFocus && document.contains(this.returnFocus)) this.returnFocus.focus({ preventScroll: true });
  }
  static closeAll(except) {
    for (const m of Modal.all) if (m !== except) m.close();
  }
}
Modal.all = [];

export class Navigation {
  constructor({ model, profile, actions, getCity }) {
    this.model = model;
    this.profile = profile;
    this.actions = actions;
    this.getCity = getCity;
    this.mapModal = this.track(new Modal("citymap", "City map", true));
    this.dirModal = this.track(new Modal("directory", "Building directory"));
    this.projModal = this.track(new Modal("projects", "Projects directory", true));
    this.helpModal = this.track(new Modal("help", "Keyboard & controls"));
    this.buildMap();
    this.buildDirectory();
    this.buildProjects();
    this.buildHelp();
    this.held = new Set();
  }

  track(m) {
    Modal.all.push(m);
    return m;
  }

  anyModalOpen() {
    return Modal.all.some((m) => m.isOpen());
  }

  closeTopModal() {
    const m = Modal.all.find((x) => x.isOpen());
    if (m) {
      m.close();
      return true;
    }
    return false;
  }

  // ── city map ──────────────────────────────────────────────────
  buildMap() {
    const { model } = this;
    setHTML(
      this.mapModal.body,
      html`
        <div class="citymap">
          <div class="citymap__canvas"><canvas aria-label="City map. Choose a district from the list."></canvas></div>
          <div class="citymap__side">
            <ul class="district-list">
              ${model.districts.map((d) => {
                const bs = model.buildings.filter((b) => b.district === d.id);
                return html`<li>
                  <button data-action="district" data-id="${d.id}" style="--district:${d.color}">
                    <i></i><span><strong>${d.name}</strong><small>${bs.length} buildings · ${d.summary}</small></span>
                  </button></li>`;
              })}
            </ul>
            <div class="legend">
              ${["operational", "construction", "planned", "archived"].map((s) => statusBadge(s))}
            </div>
          </div>
        </div>`
    );
    this.bigMap = new Minimap($("canvas", this.mapModal.body), model, {
      scale: 8,
      onPick: (p) => {
        this.mapModal.close();
        if (p.district) this.actions.district(p.district);
        else this.getCity()?.focusGrid(p.grid.x, p.grid.y);
      },
    });
  }

  // ── building directory ────────────────────────────────────────
  buildDirectory() {
    setHTML(
      this.dirModal.body,
      html`<label class="search">${raw(icon("search"))}<input type="search" placeholder="Filter by building, district or technology" aria-label="Filter buildings" /></label>
        <div class="dir-list" aria-live="polite"></div>`
    );
    const input = $("input", this.dirModal.body);
    input.addEventListener("input", () => this.renderDirectory(input.value));
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        const first = $(".dir-list button", this.dirModal.body);
        if (first) first.click();
      }
    });
    this.renderDirectory("");
  }

  renderDirectory(q) {
    const { model } = this;
    q = q.trim().toLowerCase();
    const match = (b) => {
      if (!q) return true;
      const d = model.districtById[b.district];
      const hay = [b.name, d.name, ...(b.tech || []), ...b.projects.map((p) => p.title)].join(" ").toLowerCase();
      return hay.includes(q);
    };
    const groups = model.districts
      .map((d) => ({ d, items: model.buildings.filter((b) => b.district === d.id && match(b)) }))
      .filter((g) => g.items.length);
    setHTML(
      $(".dir-list", this.dirModal.body),
      groups.length
        ? html`${groups.map(
            (g) => html`<section style="--district:${g.d.color}">
              <h3 class="dir-h"><i></i>${g.d.name}</h3>
              <ul>${g.items.map(
                (b) => html`<li><button class="dir-item" data-action="select" data-id="${b.id}">
                  <span>${b.name}${b.projects.length ? html`<small>${b.projects.length} project${b.projects.length > 1 ? "s" : ""}</small>` : ""}</span>
                  ${statusBadge(b.state)}</button></li>`
              )}</ul></section>`
          )}`
        : raw(`<p class="muted">No buildings match.</p>`)
    );
  }

  // ── projects directory ────────────────────────────────────────
  buildProjects() {
    const states = ["all", "operational", "construction", "planned", "archived"];
    setHTML(
      this.projModal.body,
      html`<div class="proj-toolbar">
          <label class="search">${raw(icon("search"))}<input type="search" placeholder="Filter projects or technologies" aria-label="Filter projects" /></label>
          <div class="filters" role="group" aria-label="Filter by status">
            ${states.map((s, i) => html`<button class="filter ${i === 0 ? "is-on" : ""}" data-state="${s}" aria-pressed="${i === 0}">${s === "all" ? "All" : STATE_LABEL[s]}</button>`)}
          </div></div>
        <div class="proj-list"></div>`
    );
    this.projState = "all";
    const input = $("input", this.projModal.body);
    input.addEventListener("input", () => this.renderProjects(input.value));
    $$(".filter", this.projModal.body).forEach((b) =>
      b.addEventListener("click", () => {
        this.projState = b.dataset.state;
        $$(".filter", this.projModal.body).forEach((x) => {
          x.classList.toggle("is-on", x === b);
          x.setAttribute("aria-pressed", x === b);
        });
        this.renderProjects(input.value);
      })
    );
    this.renderProjects("");
  }

  renderProjects(q) {
    const { model } = this;
    q = q.trim().toLowerCase();
    const list = model.projects.filter((p) => {
      const st = STATUS_TO_STATE[p.status];
      if (this.projState !== "all" && st !== this.projState) return false;
      if (!q) return true;
      return [p.title, ...(p.stack || []), p.context || ""].join(" ").toLowerCase().includes(q);
    });
    setHTML(
      $(".proj-list", this.projModal.body),
      list.length
        ? html`<ul class="proj-rows">${list.map((p) => {
            const b = model.buildings.find((x) => x.id === p._building);
            const d = b && model.districtById[b.district];
            return html`<li><button class="proj-row" data-action="select" data-id="${b ? b.id : ""}" data-project="${p.id}" style="--district:${d ? d.color : "#888"}">
                <span class="proj-row__main"><strong>${p.title}</strong><small>${b ? b.name : "—"} · ${d ? d.short : ""}</small></span>
                <span class="proj-row__stack">${(p.stack || []).slice(0, 4).join(" · ")}</span>
                ${statusBadge(STATUS_TO_STATE[p.status])}
              </button></li>`;
          })}</ul>`
        : raw(`<p class="muted">No projects match.</p>`)
    );
  }

  buildHelp() {
    const rows = [
      ["Drag", "Pan the city"],
      ["Scroll / + −", "Zoom"],
      ["Q / E", "Rotate the camera 90°"],
      ["R", "Reset the camera"],
      ["W A S D / arrows", "Pan"],
      ["M", "City map"],
      ["P", "Projects directory"],
      ["/", "Building directory"],
      ["Ctrl + K", "Command palette"],
      ["Esc", "Close panels"],
      ["Pinch / two fingers", "Zoom on touch screens"],
    ];
    setHTML(
      this.helpModal.body,
      html`<dl class="keys">${rows.map(([k, v]) => html`<div><dt><kbd>${k}</kbd></dt><dd>${v}</dd></div>`)}</dl>
        <p class="muted">Everything here is also reachable from the building directory and the text portfolio.</p>
        <p class="muted" data-secrets></p>`
    );
  }

  // ── keyboard ──────────────────────────────────────────────────
  bindKeys({ isBlocked, onEscape }) {
    const PAN = { arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0], arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1] };
    const updatePan = () => {
      let x = 0;
      let y = 0;
      for (const k of this.held) {
        x += PAN[k][0];
        y += PAN[k][1];
      }
      this.getCity()?.setKeyPan(Math.sign(x), Math.sign(y));
    };
    window.addEventListener("keydown", (e) => {
      const k = e.key.toLowerCase();
      if ((e.ctrlKey || e.metaKey) && k === "k") {
        e.preventDefault();
        this.actions.palette();
        return;
      }
      if (k === "escape") {
        onEscape();
        return;
      }
      const t = e.target;
      const typing = t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable);
      if (typing || e.ctrlKey || e.metaKey || e.altKey || isBlocked() || this.anyModalOpen()) return;
      if (PAN[k]) {
        // arrow keys inside the panel scroll it instead
        if (k.startsWith("arrow") && t && t.closest && t.closest("#panel")) return;
        e.preventDefault();
        this.held.add(k);
        updatePan();
        return;
      }
      const map = {
        q: () => this.actions.rotate(-1),
        e: () => this.actions.rotate(1),
        r: () => this.actions.reset(),
        m: () => this.actions.map(),
        p: () => this.actions.projects(),
        "/": () => this.actions.directory(),
        "?": () => this.actions.help(),
        "+": () => this.actions.zoomIn(),
        "=": () => this.actions.zoomIn(),
        "-": () => this.actions.zoomOut(),
        _: () => this.actions.zoomOut(),
      };
      if (map[k] && !e.repeat) {
        e.preventDefault();
        map[k]();
      }
    });
    window.addEventListener("keyup", (e) => {
      const k = e.key.toLowerCase();
      if (this.held.delete(k)) updatePan();
    });
    window.addEventListener("blur", () => {
      this.held.clear();
      updatePan();
    });
  }
}
