// The building information panel (a side panel on desktop, a bottom sheet on phones).
import { bus } from "../events.js";
import { STATE_LABEL, STATUS_TO_STATE } from "../game/systems/evolution.js";
import { constellation, moonPhase, paintConstellation, paintMoon } from "../game/systems/astro.js";
import { isPh } from "../data/placeholder.js";
import { $, html, raw, setHTML, trapFocus } from "./dom.js";
import { icon } from "./icons.js";

export const statusBadge = (state) => html`<span class="status status--${state}">${STATE_LABEL[state] || state}</span>`;

const field = (label, v) => {
  if (v == null || (Array.isArray(v) && !v.length)) return "";
  const body = Array.isArray(v) ? html`<ul>${v.map((x) => html`<li>${x}</li>`)}</ul>` : html`<p>${v}</p>`;
  return html`<div class="pfield"><h4>${label}</h4>${body}</div>`;
};

export function linkButtons(p) {
  const links = [];
  if (p.github) links.push(html`<a class="btn btn--small" href="${p.github}" target="_blank" rel="noopener">GitHub ${raw(icon("external"))}</a>`);
  if (p.demo) links.push(html`<a class="btn btn--small" href="${p.demo}" target="_blank" rel="noopener">Live demo ${raw(icon("external"))}</a>`);
  if (!links.length) links.push(html`<span class="muted">${p.placeholder ? "Links will appear once the project ships." : "No public repository or demo."}</span>`);
  return links;
}

export function projectCard(p, open = false) {
  const state = STATUS_TO_STATE[p.status] || "planned";
  return html`
    <details class="project" id="project-${p.id}" ${open ? raw("open") : ""}>
      <summary>
        <span class="project__head">
          <span class="project__title">${p.title}</span>
          ${statusBadge(state)}
        </span>
        <span class="project__meta">${[p.context, p.year].filter(Boolean).join(" · ")}</span>
        <span class="project__summary">${p.summary}</span>
      </summary>
      <div class="project__body">
        ${field("Problem", p.problem)} ${field("Solution", p.solution)} ${field("Architecture", p.architecture)}
        ${field("My contribution", p.contribution)} ${field("Technical challenges", p.challenges)}
        ${field("Outcomes", isPh(p.outcomes) || typeof p.outcomes === "string" ? p.outcomes : p.outcomes)}
        <div class="chips">${(p.stack || []).map((s) => html`<span class="chip">${s}</span>`)}</div>
        <div class="links">${linkButtons(p)}</div>
      </div>
    </details>`;
}

// the Observatory's view of tonight's sky, worked out from today's date
function tonightSky() {
  const m = moonPhase();
  const c = constellation();
  return html`
    <h3 class="panel__h">Tonight's sky</h3>
    <div class="psection tonight">
      <figure><canvas class="tonight__moon" width="84" height="84"></canvas><figcaption><strong>${m.name}</strong><br />${Math.round(m.illum * 100)}% lit, ${Math.round(m.age)} days old</figcaption></figure>
      <figure><canvas class="tonight__stars" width="150" height="110"></canvas><figcaption><strong>${c.name}</strong><br />${c.note}</figcaption></figure>
    </div>
    <p class="muted">After dark on your clock the dome opens. Open this panel at night and the telescope swings round to the moon.</p>`;
}

function paintTonight(root) {
  const moon = root.querySelector(".tonight__moon");
  const stars = root.querySelector(".tonight__stars");
  if (moon) paintMoon(moon, moonPhase());
  if (stars) paintConstellation(stars, constellation());
}

function sectionContent(kind, profile) {
  switch (kind) {
    case "about":
      return html`
        <div class="psection">
          <p class="lede">${profile.pitch}</p>
          ${profile.about.map((p) => html`<p>${p}</p>`)}
          <dl class="facts">
            <div><dt>Role</dt><dd>${profile.role}</dd></div>
            <div><dt>Based in</dt><dd>${profile.location}</dd></div>
            <div><dt>Focus</dt><dd>${profile.interests.join(" · ")}</dd></div>
          </dl>
          <div class="links">
            <button class="btn btn--small" data-action="select" data-id="town-hall">Work experience</button>
            <button class="btn btn--small" data-action="select" data-id="records-office">Resume and contact</button>
          </div>
        </div>`;
    case "experience":
      return html`
        <ol class="timeline">
          ${profile.experience.map(
            (x) => html`
              <li>
                <div class="timeline__when">${x.start} – ${x.end}</div>
                <h3>${x.role}</h3>
                <div class="timeline__org">${x.org}</div>
                ${x.highlight ? html`<div class="highlight">${x.highlight}</div>` : ""}
                <ul>${x.bullets.map((b) => html`<li>${b}</li>`)}</ul>
              </li>`
          )}
        </ol>`;
    case "records":
      return html`
        <div class="psection">
          <a class="btn btn--primary btn--block" href="${profile.resumeUrl}" target="_blank" rel="noopener">${raw(icon("file"))} Open resume</a>
          <p class="muted small">${profile.resumeNote}</p>
          <h3>Contact</h3>
          <ul class="contact">
            <li><a href="mailto:${profile.email}">${raw(icon("mail"))} ${profile.email}</a></li>
            ${profile.links.map((l) => html`<li><a href="${l.url}" target="_blank" rel="noopener">${raw(icon("external"))} ${l.label}</a></li>`)}
          </ul>
          <h3>Education</h3>
          <p><strong>${profile.education.org}</strong><br />${profile.education.degree}, ${profile.education.years}<br />CGPA ${profile.education.cgpa}</p>
        </div>`;
    case "education":
      return html`
        <div class="psection">
          <h3>${profile.education.degree}</h3>
          <p class="muted">${profile.education.org} · ${profile.education.years}</p>
          <dl class="facts"><div><dt>CGPA</dt><dd>${profile.education.cgpa}</dd></div></dl>
          <ul>${profile.education.notes.map((n) => html`<li>${n}</li>`)}</ul>
          <h3>Achievements</h3>
          <ul>${profile.achievements.map((n) => html`<li>${n}</li>`)}</ul>
          <h3>Leadership</h3>
          <ul>${profile.leadership.map((n) => html`<li>${n}</li>`)}</ul>
          <h3>Skills</h3>
          <dl class="facts">${Object.entries(profile.skills).map(([k, v]) => html`<div><dt>${k}</dt><dd>${v.join(", ")}</dd></div>`)}</dl>
        </div>`;
    case "library":
      return html`
        <div class="psection">
          <h3>Certifications</h3>
          <ul>${profile.certifications.map((n) => html`<li>${n}</li>`)}</ul>
          <h3>Books</h3>
          <ul>${profile.books.map((n) => html`<li>${n}</li>`)}</ul>
          <h3>Currently learning</h3>
          <ul>${profile.learning.map((n) => html`<li>${n}</li>`)}</ul>
        </div>`;
    case "mathematics":
      return html`
        <div class="psection">
          <p>Coursework and self-study that the Research Quarter is built on. Honours in Data Science and Analytics (CGPA 9.00 / 10).</p>
        </div>`;
    default:
      return "";
  }
}

export class Panel {
  constructor({ model, profile, getCity }) {
    this.el = $("#panel");
    this.model = model;
    this.profile = profile;
    this.getCity = getCity;
    this.current = null;
    this.order = model.buildings.map((b) => b.id);
    this.el.addEventListener("keydown", (e) => trapFocus(this.el, e));
    bus.on("city:select", ({ id }) => this.open(id));
    bus.on("city:tap-empty", () => this.close());
  }

  isOpen() {
    return !this.el.hidden;
  }

  open(id, projectId) {
    const b = this.model.buildings.find((x) => x.id === id);
    if (!b) return;
    const d = this.model.districtById[b.district];
    this.current = id;
    const idx = this.order.indexOf(id);
    const prev = this.model.buildings[(idx - 1 + this.order.length) % this.order.length];
    const next = this.model.buildings[(idx + 1) % this.order.length];
    setHTML(
      this.el,
      html`
        <div class="panel__inner" style="--district:${d.color}">
          <header class="panel__header">
            <div class="panel__kicker">
              <button class="district-chip" data-action="district" data-id="${d.id}"><i></i>${d.name}</button>
              ${statusBadge(b.state)}
            </div>
            <h2 id="panel-title" tabindex="-1">${b.name}</h2>
            <button class="icon-btn panel__close" data-action="close-panel" aria-label="Close panel (Esc)">${raw(icon("close"))}</button>
          </header>
          <div class="panel__body">
            <p class="panel__desc">${b.description}</p>
            ${b.auto ? html`<p class="note">${raw(icon("layers"))} This building appeared because a project was added to the data with no existing home.</p>` : ""}
            ${sectionContent(b.section, this.profile)}
            ${b.id === "observatory" ? tonightSky() : ""}
            ${b.tech && b.tech.length ? html`<h3 class="panel__h">Technologies</h3><div class="chips">${b.tech.map((t) => html`<span class="chip">${t}</span>`)}</div>` : ""}
            ${b.projects.length
              ? html`<h3 class="panel__h">Projects <span class="count">${b.projects.length}</span></h3>
                  <div class="projects">${b.projects.map((p) => projectCard(p, p.id === projectId || b.projects.length === 1))}</div>`
              : ""}
            ${d.topics.length ? html`<h3 class="panel__h">${d.short} district covers</h3><p class="muted">${d.topics.join(" · ")}</p>` : ""}
          </div>
          <footer class="panel__footer">
            <button class="btn btn--ghost btn--small" data-action="select" data-id="${prev.id}" aria-label="Previous building: ${prev.name}">${raw(icon("arrowLeft"))} ${prev.name}</button>
            <button class="btn btn--ghost btn--small panel__next" data-action="select" data-id="${next.id}" aria-label="Next building: ${next.name}">${next.name} <span class="flip">${raw(icon("arrowLeft"))}</span></button>
          </footer>
        </div>`
    );
    const wasOpen = this.isOpen();
    this.el.hidden = false;
    document.body.classList.add("panel-open");
    requestAnimationFrame(() => this.el.classList.add("is-open"));
    this.syncInset();
    if (!wasOpen) {
      this.returnFocus = document.activeElement;
      // the panel now covers part of the screen: re-centre the building in what's left
      const city = this.getCity();
      if (city) city.focusBuilding(id);
    }
    if (b.id === "observatory") paintTonight(this.el);
    $("#panel-title").focus({ preventScroll: true });
    if (projectId) {
      const card = document.getElementById(`project-${projectId}`);
      if (card) card.scrollIntoView({ block: "start" });
    }
    bus.emit("panel:open", { id });
  }

  syncInset() {
    const city = this.getCity();
    if (!city) return;
    const mobile = window.innerWidth < 760;
    if (!this.isOpen()) city.setInset({ right: 0, bottom: 0 });
    else if (mobile) city.setInset({ right: 0, bottom: Math.round(window.innerHeight * 0.62) });
    else city.setInset({ right: this.el.offsetWidth || 420, bottom: 0 });
  }

  close() {
    if (!this.isOpen()) return;
    this.el.classList.remove("is-open");
    document.body.classList.remove("panel-open");
    const done = () => {
      if (!this.el.classList.contains("is-open")) this.el.hidden = true;
    };
    setTimeout(done, 220);
    this.current = null;
    const city = this.getCity();
    if (city) {
      city.deselect();
      city.setInset({ right: 0, bottom: 0 });
    }
    if (this.returnFocus && document.contains(this.returnFocus)) this.returnFocus.focus({ preventScroll: true });
    bus.emit("panel:close");
  }
}
