// Ctrl+K / Cmd+K: jump to any building, district or project, or run a camera action.
import { STATUS_TO_STATE, STATE_LABEL } from "../game/systems/evolution.js";
import { $, esc, html, raw, setHTML, trapFocus } from "./dom.js";
import { icon } from "./icons.js";

function score(q, text) {
  if (!q) return 1;
  const t = text.toLowerCase();
  const i = t.indexOf(q);
  if (i === 0) return 100;
  if (i > 0 && /\W/.test(t[i - 1])) return 80;
  if (i > 0) return 50;
  // all words present
  const words = q.split(/\s+/).filter(Boolean);
  if (words.length > 1 && words.every((w) => t.includes(w))) return 30;
  return 0;
}

export class CommandPalette {
  constructor({ model, actions }) {
    this.model = model;
    this.actions = actions;
    this.root = document.createElement("div");
    this.root.className = "palette-backdrop";
    this.root.hidden = true;
    this.root.innerHTML = `
      <div class="palette" role="dialog" aria-modal="true" aria-label="Command palette">
        <div class="palette__search">${icon("search")}
          <input type="text" placeholder="Search buildings, districts, projects, actions…" aria-label="Search" role="combobox" aria-expanded="true" aria-controls="palette-list" autocomplete="off" spellcheck="false" />
          <kbd>Esc</kbd>
        </div>
        <ul class="palette__list" id="palette-list" role="listbox"></ul>
      </div>`;
    document.body.appendChild(this.root);
    this.input = $("input", this.root);
    this.list = $("ul", this.root);
    this.items = this.buildItems();
    this.active = 0;
    this.input.addEventListener("input", () => this.render());
    this.input.addEventListener("keydown", (e) => this.key(e));
    this.root.addEventListener("keydown", (e) => trapFocus(this.root, e));
    this.root.addEventListener("click", (e) => {
      if (e.target === this.root) this.close();
      const li = e.target.closest("li[data-i]");
      if (li) this.run(this.filtered[+li.dataset.i]);
    });
  }

  buildItems() {
    const { model, actions } = this;
    const items = [];
    const act = (label, hint, run, kw = "") => items.push({ group: "Actions", label, hint, run, text: `${label} ${kw}` });
    act("Open city map", "M", () => actions.map());
    act("Projects directory", "P", () => actions.projects());
    act("Building directory", "/", () => actions.directory());
    act("Profile", "", () => actions.profile(), "about me who");
    act("Open resume", "", () => actions.resume(), "cv");
    act("Propose a project (building permit)", "", () => actions.permit(), "contact hire email work together lot plot");
    act("Rotate camera left", "Q", () => actions.rotate(-1));
    act("Rotate camera right", "E", () => actions.rotate(1));
    act("Reset camera", "R", () => actions.reset());
    act("Zoom in", "+", () => actions.zoomIn());
    act("Zoom out", "−", () => actions.zoomOut());
    act("Toggle fullscreen", "", () => actions.fullscreen());
    act("Switch to text portfolio", "", () => actions.classic(), "classic conventional accessible");
    act("Toggle ambient motion", "", () => actions.toggleMotion(), "animation traffic reduce");
    act("Toggle district labels", "", () => actions.toggleLabels());
    act("Time of day: follow my clock", "", () => actions.sky(null), "sky sun time day night auto");
    act("Preview dawn", "", () => actions.sky(6.5), "sky sunrise morning time");
    act("Preview daytime", "", () => actions.sky(12), "sky sun noon light time");
    act("Preview dusk", "", () => actions.sky(18.3), "sky sunset evening time");
    act("Preview night", "", () => actions.sky(23), "sky dark stars time");
    act("Preview the aurora", "", () => actions.aurora(), "sky northern lights night");
    act("Keyboard shortcuts", "?", () => actions.help());
    // answering the lighthouse: only listed when its word is typed exactly
    items.push({ group: "Actions", label: "Signal back to the lighthouse", hint: "", run: () => actions.ahoy(), text: "ahoy", secret: "ahoy" });
    for (const d of model.districts) {
      items.push({ group: "Districts", label: d.name, hint: "", color: d.color, run: () => actions.district(d.id), text: `${d.name} ${d.topics.join(" ")}` });
    }
    for (const b of model.buildings) {
      const d = model.districtById[b.district];
      items.push({
        group: "Buildings",
        label: b.name,
        hint: STATE_LABEL[b.state],
        color: d.color,
        run: () => actions.select(b.id),
        text: `${b.name} ${d.short} ${(b.tech || []).join(" ")}`,
      });
    }
    for (const p of model.projects) {
      const bid = p._building;
      if (!bid) continue;
      const st = STATUS_TO_STATE[p.status];
      items.push({
        group: "Projects",
        label: p.title,
        hint: STATE_LABEL[st],
        run: () => actions.select(bid, p.id),
        text: `${p.title} ${(p.stack || []).join(" ")} ${p.context || ""}`,
      });
    }
    return items;
  }

  isOpen() {
    return !this.root.hidden;
  }

  open() {
    this.returnFocus = document.activeElement;
    this.root.hidden = false;
    this.input.value = "";
    this.render();
    this.input.focus();
  }

  close() {
    if (this.root.hidden) return;
    this.root.hidden = true;
    if (this.returnFocus && document.contains(this.returnFocus)) this.returnFocus.focus({ preventScroll: true });
  }

  render() {
    const q = this.input.value.trim().toLowerCase();
    const scored = this.items.map((it) => ({ it, s: it.secret ? (q === it.secret ? 200 : 0) : score(q, it.text) })).filter((x) => x.s > 0);
    if (q) scored.sort((a, b) => b.s - a.s);
    this.filtered = scored.slice(0, q ? 30 : 60).map((x) => x.it);
    this.active = 0;
    let lastGroup = null;
    const out = this.filtered.map((it, i) => {
      const head = !q && it.group !== lastGroup ? html`<li class="palette__group" role="presentation">${it.group}</li>` : "";
      lastGroup = it.group;
      return html`${head}<li id="pal-${i}" data-i="${i}" role="option" aria-selected="${i === 0}" class="${i === 0 ? "is-active" : ""}">
          ${it.color ? html`<i class="dot" style="background:${it.color}"></i>` : raw('<i class="dot dot--none"></i>')}
          <span class="palette__label">${it.label}</span>
          ${q ? html`<span class="palette__grp">${it.group}</span>` : ""}
          ${it.hint ? html`<kbd>${it.hint}</kbd>` : ""}
        </li>`;
    });
    setHTML(this.list, out.length ? html`${out}` : raw(`<li class="palette__empty">Nothing matches “${esc(q)}”.</li>`));
    this.input.setAttribute("aria-activedescendant", this.filtered.length ? "pal-0" : "");
  }

  move(dir) {
    if (!this.filtered.length) return;
    this.active = (this.active + dir + this.filtered.length) % this.filtered.length;
    this.list.querySelectorAll("li[data-i]").forEach((li) => {
      const on = +li.dataset.i === this.active;
      li.classList.toggle("is-active", on);
      li.setAttribute("aria-selected", on);
      if (on) li.scrollIntoView({ block: "nearest" });
    });
    this.input.setAttribute("aria-activedescendant", `pal-${this.active}`);
  }

  key(e) {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      this.move(1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      this.move(-1);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (this.filtered[this.active]) this.run(this.filtered[this.active]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      e.stopPropagation();
      this.close();
    }
  }

  run(item) {
    this.close();
    item.run();
  }
}
