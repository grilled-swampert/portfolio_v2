// Building permits: every vacant plot in the city doubles as a contact form. Filing an
// application opens the visitor's own email app with it written out; nothing is sent
// from the page itself.
import { $, html, setHTML } from "./dom.js";
import { Modal } from "./navigation.js";

export class PermitOffice {
  constructor({ model, profile, track, toast }) {
    this.model = model;
    this.profile = profile;
    this.toast = toast;
    this.modal = track(new Modal("permit", "Building permit application"));
    this.modal.el.querySelector(".modal").classList.add("permit");
  }

  label(lot) {
    const d = this.model.districtById[lot.district];
    return `${d.name} · Plot ${lot.n}`;
  }

  open(lot = this.model.freeLots[0]) {
    if (!lot) {
      this.toast("Every plot in the city is taken. Ask about the next expansion!");
      return;
    }
    const lots = this.model.freeLots;
    const d = this.model.districtById[lot.district];
    setHTML(
      this.modal.body,
      html`<form class="permit__form" novalidate>
        <p class="permit__intro">
          This plot is zoned for new work. Have a project, role or idea that belongs here? File an application and it
          will reach ${this.profile.name.split(" ")[0]}.
        </p>
        <label class="field">
          <span>Plot</span>
          <select name="lot">
            ${lots.map((l, i) => html`<option value="${i}" ${l === lot ? "selected" : ""}>${this.label(l)} (${l.w}×${l.d})</option>`)}
          </select>
        </label>
        <p class="permit__zoning" data-zoning>Zoned for: ${d.topics.slice(0, 4).join(", ")}</p>
        <label class="field">
          <span>Proposed project</span>
          <input name="title" required maxlength="80" placeholder="e.g. A forecasting tool for our ops team" />
        </label>
        <label class="field">
          <span>What should be built here?</span>
          <textarea name="brief" rows="4" maxlength="1500" placeholder="The problem, the timeline, and how you'd like to work together."></textarea>
        </label>
        <label class="field">
          <span>Applicant</span>
          <input name="who" maxlength="80" placeholder="Your name and organisation" autocomplete="name" />
        </label>
        <p class="permit__note">Filing opens your email app with the application written out. Nothing is sent until you send it.</p>
        <div class="permit__actions">
          <button type="submit" class="btn btn--primary">File application</button>
          <button type="button" class="btn" data-copy>Copy email address</button>
        </div>
      </form>`
    );
    const form = $("form", this.modal.body);
    form.lot.addEventListener("change", () => {
      const l = lots[Number(form.lot.value)];
      $("[data-zoning]", form).textContent = `Zoned for: ${this.model.districtById[l.district].topics.slice(0, 4).join(", ")}`;
    });
    $("[data-copy]", form).addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(this.profile.email);
        this.toast(`Copied ${this.profile.email}`);
      } catch {
        this.toast(this.profile.email, 5000);
      }
    });
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const title = form.title.value.trim();
      if (!title) {
        form.title.focus();
        form.title.setAttribute("aria-invalid", "true");
        return;
      }
      const l = lots[Number(form.lot.value)];
      const subject = `Building permit: ${title} (${this.label(l)})`;
      const body = [
        `PLOT: ${this.label(l)}, ${l.w}×${l.d}`,
        `PROPOSED PROJECT: ${title}`,
        "",
        form.brief.value.trim() || "(no details yet)",
        "",
        `APPLICANT: ${form.who.value.trim() || "(not given)"}`,
        "",
        "Filed from crisplettuce, the city portfolio.",
      ].join("\n");
      this.send(`mailto:${this.profile.email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`);
      this.stamp(l);
    });
    this.modal.open();
    setTimeout(() => form.title.focus(), 0);
  }

  /** Hand the application to the visitor's email app. */
  send(url) {
    window.location.href = url;
  }

  // the filed state: a stamp, and the address in case no mail app opened
  stamp(lot) {
    setHTML(
      this.modal.body,
      html`<div class="permit__filed">
        <div class="permit__stamp" aria-hidden="true">FILED</div>
        <p>Your application for <strong>${this.label(lot)}</strong> is waiting in your email app. Send it and you'll hear back.</p>
        <p class="permit__note">No email app opened? Write to <a href="mailto:${this.profile.email}">${this.profile.email}</a>.</p>
        <div class="permit__actions"><button type="button" class="btn" data-close>Back to the city</button></div>
      </div>`
    );
  }
}
