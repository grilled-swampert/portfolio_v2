// The conventional portfolio: the same data as a readable, scrollable page. Used as the
// accessible fallback, for visitors who prefer it, and when WebGL/Canvas is unavailable.
import { STATUS_TO_STATE } from "../game/systems/evolution.js";
import { $, html, raw, setHTML } from "./dom.js";
import { icon, LOGO } from "./icons.js";
import { linkButtons, statusBadge } from "./panels.js";

export function renderClassic({ model, profile, cityAvailable = true }) {
  const el = $("#classic");
  const byDistrict = model.districts
    .map((d) => ({
      d,
      projects: model.projects.filter((p) => {
        const b = model.buildings.find((x) => x.id === p._building);
        return b && b.district === d.id;
      }),
    }))
    .filter((g) => g.projects.length);

  setHTML(
    el,
    html`
      <header class="classic__bar">
        <span class="classic__brand">${raw(LOGO)}<span class="pixel-label">crisplettuce</span></span>
        <nav aria-label="Sections">
          <a href="#c-about">About</a><a href="#c-work">Experience</a><a href="#c-projects">Projects</a><a href="#c-edu">Education</a><a href="#c-contact">Contact</a>
        </nav>
        ${cityAvailable ? html`<button class="btn btn--small" data-action="close-classic">${raw(icon("map"))} Explore the city</button>` : ""}
      </header>
      <article class="classic__page">
        <section id="c-about" class="classic__hero">
          <h1>${profile.name}</h1>
          <p class="classic__role">${profile.role} · ${profile.location}</p>
          <p class="lede">${profile.pitch}</p>
          ${profile.about.map((p) => html`<p>${p}</p>`)}
          <div class="links">
            <a class="btn btn--primary" href="${profile.resumeUrl}" target="_blank" rel="noopener">${raw(icon("file"))} Resume</a>
            ${profile.links.map((l) => html`<a class="btn" href="${l.url}" target="_blank" rel="noopener">${l.label} ${raw(icon("external"))}</a>`)}
          </div>
          <p class="muted small">${profile.resumeNote}</p>
        </section>

        <section id="c-work">
          <h2>Experience</h2>
          <ol class="timeline">
            ${profile.experience.map(
              (x) => html`<li><div class="timeline__when">${x.start} – ${x.end}</div><h3>${x.role}</h3>
                <div class="timeline__org">${x.org}</div>${x.highlight ? html`<div class="highlight">${x.highlight}</div>` : ""}
                <ul>${x.bullets.map((b) => html`<li>${b}</li>`)}</ul></li>`
            )}
          </ol>
        </section>

        <section id="c-projects">
          <h2>Projects</h2>
          ${byDistrict.map(
            (g) => html`<div class="classic__district" style="--district:${g.d.color}">
              <h3><i></i>${g.d.name}</h3>
              <div class="classic__grid">
                ${g.projects.map(
                  (p) => html`<article class="classic__card">
                    <header><h4>${p.title}</h4>${statusBadge(STATUS_TO_STATE[p.status])}</header>
                    ${p.context || p.year ? html`<p class="muted small">${[p.context, p.year].filter(Boolean).join(" · ")}</p>` : ""}
                    <p>${p.summary}</p>
                    <div class="chips">${(p.stack || []).map((s) => html`<span class="chip">${s}</span>`)}</div>
                    <div class="links">${linkButtons(p)}</div>
                  </article>`
                )}
              </div></div>`
          )}
        </section>

        <section id="c-edu">
          <h2>Education</h2>
          <h3>${profile.education.org}</h3>
          <p>${profile.education.degree}, ${profile.education.years} · CGPA ${profile.education.cgpa}</p>
          <ul>${[...profile.education.notes, ...profile.achievements].map((n) => html`<li>${n}</li>`)}</ul>
          <h3>Certifications</h3>
          <ul>${profile.certifications.map((n) => html`<li>${n}</li>`)}</ul>
        </section>

        <section id="c-leadership">
          <h2>Leadership</h2>
          <ul>${profile.leadership.map((n) => html`<li>${n}</li>`)}</ul>
          <h2>Skills</h2>
          ${Object.entries(profile.skills).map(([k, v]) => html`<p><strong>${k}:</strong> ${v.join(", ")}</p>`)}
        </section>

        <section id="c-skills">
          <h2>Areas</h2>
          <div class="classic__areas">
            ${model.districts.filter((d) => d.topics.length).map(
              (d) => html`<div style="--district:${d.color}"><h3><i></i>${d.short}</h3><p class="muted">${d.topics.join(" · ")}</p></div>`
            )}
          </div>
        </section>

        <section id="c-contact">
          <h2>Contact</h2>
          <p><a href="mailto:${profile.email}">${profile.email}</a></p>
          <p class="muted small">crisplettuce is built with vanilla JavaScript and Phaser 3. Every building is drawn in code.</p>
        </section>
      </article>`
  );
}

export function showClassic(show) {
  const el = $("#classic");
  const app = $("#app");
  el.hidden = !show;
  // keep the city's box sized (Phaser can't render into 0x0) but take it out of view and
  // out of the accessibility tree while the text portfolio is open
  app.style.visibility = show ? "hidden" : "";
  app.inert = show;
  document.body.classList.toggle("is-classic", show);
  if (show) {
    el.scrollTop = 0;
    const h = $("h1", el);
    if (h) {
      h.tabIndex = -1;
      h.focus({ preventScroll: true });
    }
  }
}
